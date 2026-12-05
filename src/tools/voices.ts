import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { McpToolError, minifiedResult } from '@chrischall/mcp-utils';
import type { GeminiClient, InlineAudio, CreateVoiceOpts } from '../client.js';
import { slugify } from '../images.js';
import { decodeAudioBase64, readAudioPath } from '../audio-input.js';
import { bytesToBase64 } from '../bytes.js';
import { emitMedia, timeoutMsSchema, idempotencyKeySchema, type NamedMedia } from './shared.js';
import { fingerprintRequest } from '../jobs.js';
import { attachCost } from '../pricing.js';
import { confirmNote, confirmTokenParam, confirmWrite } from './_confirm.js';

/**
 * Custom voices: design (from a description), remix (edit an existing voice)
 * and clone (replicate a real speaker). Probed live 2026-12-05 — see
 * docs/GEMINI-API.md "Custom voices".
 *
 * One create tool rather than three: the three share every output field and
 * most inputs, and each extra tool is `tools/list` bytes on every request.
 * `kind` is explicit rather than inferred from which fields are present, so a
 * misplaced field is refused instead of silently changing what gets made.
 *
 * Every create is confirm-gated: it writes persistent state to the project
 * (a 200-voice cap shared by all three kinds, a one-year sliding TTL), it is
 * billed (~$0.007 for the preview a prompted voice renders), and a clone
 * sends recordings of a person's voice to Google. The consent itself is
 * Google's to verify — the API checks the consent recording against the
 * source speaker and rejects synthetic audio (observed live:
 * "The recorded phrase didn't match the text on screen").
 */

const KINDS = ['design', 'remix', 'clone'] as const;
const VOICE_REF = z.string().regex(/^[\w.-]+$/, 'must be a bare voice id (letters, digits, ".", "_", "-")');
const STORED_VOICE = z.string().regex(/^voice_[A-Za-z0-9_-]+$/, 'must be a stored voice id (voice_…)');
/** The exact sentence the consent recording must say (en-*). 30 locales have their own wording. */
const CONSENT_EN = 'I am the owner of this voice and I consent to Google using this voice to create a synthetic voice model.';

type AudioArg = { path?: string; data_base64?: string; r2_key?: string };

export function registerVoiceTools(server: McpServer, client: GeminiClient): void {
  const onDisk = client.mediaSink?.persistsFiles ?? true;
  // One recording, one way in. `path` exists only where the server can read
  // the caller's disk; `r2_key` only where there is a store to resolve it.
  const audioSource = z.object({
    ...(onDisk
      ? { path: z.string().min(1).optional().describe('Local file') }
      : { r2_key: z.string().min(1).optional().describe('From gemini_get_upload_url') }),
    data_base64: z.string().min(1).optional().describe('Base64 or data:audio/…;base64,… URI'),
  });

  async function readAudio(label: string, a: AudioArg): Promise<InlineAudio & { path?: string; size: number }> {
    const ways = [a.path && 'path', a.data_base64 && 'data_base64', a.r2_key && 'r2_key'].filter(Boolean);
    if (ways.length !== 1) throw new McpToolError(`Give \`${label}\` exactly one source (${onDisk ? 'path' : 'r2_key'} or data_base64), not ${ways.length}.`);
    if (a.path) return readAudioPath(a.path);
    if (a.r2_key) {
      const stored = await client.readStoredMedia(a.r2_key);
      const audio = decodeAudioBase64(`data:${stored.mimeType};base64,${bytesToBase64(stored.bytes)}`);
      return { ...audio, size: stored.bytes.length };
    }
    const audio = decodeAudioBase64(a.data_base64!);
    return { ...audio, size: Math.floor((audio.base64.length * 3) / 4) };
  }

  server.registerTool(
    'gemini_create_voice',
    {
      description:
        'Create a reusable custom voice for gemini_speech_generate. kind "design": from a `description` of the persona. ' +
        'kind "remix": `base_voice` (any voice) changed by a `description` of the edit. kind "clone": a real adult speaker from ' +
        `\`source_audio\` (10-30s of clean speech, WAV preferred) plus \`consent_audio\` of the same person saying exactly: "${CONSENT_EN}" ` +
        'Google verifies the consent and rejects synthetic audio. Returns a voice_… id (1-year expiry, renewed on use; 200 per project) ' +
        'and, for design/remix, a preview sample. About $0.007 each. ' + confirmNote(),
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
      inputSchema: z.object({
        kind: z.enum(KINDS),
        description: z.string().min(1).optional().describe('design: who the voice is; remix: what to change'),
        base_voice: VOICE_REF.optional().describe('remix: the voice to start from'),
        display_name: z.string().min(1).optional(),
        gender: z.enum(['female', 'male', 'neutral']).optional().describe('design only'),
        language_code: z.string().optional().describe('design only, e.g. en-GB'),
        source_audio: audioSource.optional().describe('clone: the speaker'),
        consent_audio: audioSource.optional().describe('clone: the same speaker reading the consent sentence'),
        store: z.boolean().optional().describe('clone only. false returns a 7-day voicekey_… that stores nothing'),
        output_dir: z.string().optional().describe('Where to write the preview sample'),
        inline: z.boolean().optional().describe('Return the preview inline instead of writing it'),
        timeout_ms: timeoutMsSchema,
        idempotency_key: idempotencyKeySchema,
        confirmToken: confirmTokenParam,
      }),
    },
    async (args, extra) => {
      const refuse = (msg: string): never => { throw new McpToolError(msg, { hint: 'design: description; remix: base_voice + description; clone: source_audio + consent_audio.' }); };
      const has = (k: keyof typeof args) => args[k] !== undefined;
      const forbid = (keys: Array<keyof typeof args>) => {
        for (const k of keys) if (has(k)) refuse(`\`${String(k)}\` does not apply to kind "${args.kind}".`);
      };
      if (args.kind === 'design') {
        if (!args.description) refuse('kind "design" needs a `description` of the voice.');
        forbid(['base_voice', 'source_audio', 'consent_audio', 'store']);
      } else if (args.kind === 'remix') {
        if (!args.base_voice || !args.description) refuse('kind "remix" needs `base_voice` and a `description` of the change.');
        forbid(['gender', 'language_code', 'source_audio', 'consent_audio', 'store']);
      } else {
        if (!args.source_audio || !args.consent_audio) refuse('kind "clone" needs both `source_audio` and `consent_audio`.');
        forbid(['description', 'base_voice', 'gender', 'language_code']);
      }

      const source = args.source_audio ? await readAudio('source_audio', args.source_audio as AudioArg) : undefined;
      const consent = args.consent_audio ? await readAudio('consent_audio', args.consent_audio as AudioArg) : undefined;
      const recordings = [
        source && { role: 'source_audio', ...(source.path ? { path: source.path } : {}), mimeType: source.mimeType, size: source.size },
        consent && { role: 'consent_audio', ...(consent.path ? { path: consent.path } : {}), mimeType: consent.mimeType, size: consent.size },
      ].filter(Boolean);

      const { confirmToken, ...request } = args;
      const gate = await confirmWrite(extra, {
        tool: 'gemini_create_voice',
        action: 'voice.create',
        message: args.kind === 'clone'
          ? 'Review and confirm sending these voice recordings to Google to create a cloned voice:'
          : 'Review and confirm creating this custom voice:',
        summary: `Create a ${args.kind === 'clone' ? 'cloned' : args.kind === 'remix' ? 'remixed' : 'designed'} voice`,
        account: undefined,
        target: args.display_name ?? args.base_voice ?? args.kind,
        request: { method: 'POST', path: '/v1beta/voices' },
        payload: { ...request, source_audio: undefined, consent_audio: undefined, recordings },
        ...(recordings.length ? { willSend: { inputs: recordings } } : {}),
        args,
        confirmToken,
      });
      if (gate) return gate;

      const opts: CreateVoiceOpts = {
        kind: args.kind,
        description: args.description,
        baseVoice: args.base_voice,
        displayName: args.display_name,
        gender: args.gender,
        languageCode: args.language_code,
        source: source && { base64: source.base64, mimeType: source.mimeType },
        consent: consent && { base64: consent.base64, mimeType: consent.mimeType },
        store: args.store,
        timeoutMs: args.timeout_ms,
      };
      const fingerprint = fingerprintRequest('gemini_create_voice', { ...opts, timeoutMs: undefined });
      return client.session.jobs.dispatch({ toolName: 'gemini_create_voice', fingerprint, idempotencyKey: args.idempotency_key }, async () => {
        const v = await client.createVoice(opts);
        const meta: Record<string, unknown> = { voice_id: v.voiceId, kind: args.kind };
        if (v.type) meta.type = v.type;
        if (v.displayName) meta.display_name = v.displayName;
        if (v.expireTime) meta.expire_time = v.expireTime;
        if (v.usage) meta.usage = v.usage;
        if (v.model) attachCost(meta, v.model, v.usage);
        meta.hint = v.voiceId.startsWith('voicekey_')
          ? `Pass voice: "${v.voiceId}" to gemini_speech_generate. Unstored: it expires in 7 days and is renewed only by cloning again.`
          : `Pass voice: "${v.voiceId}" to gemini_speech_generate (single voice). Each use renews its 1-year expiry; delete it with gemini_delete_voice.`;
        if (!v.sample) return minifiedResult(meta);
        const named: NamedMedia[] = [{ media: v.sample, base: `voice-${slugify(v.displayName ?? v.voiceId)}-sample` }];
        return emitMedia(named, 'audio', { inline: args.inline, output_dir: args.output_dir, sink: client.mediaSink, sidecar: { prompt: args.description ?? '' } }, meta);
      });
    },
  );

  server.registerTool(
    'gemini_delete_voice',
    {
      description:
        'Delete a custom voice (voice_…) from this project, freeing one of its 200 slots. Immediate and final: anything still ' +
        'using the id fails afterwards. ' + confirmNote(),
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
      inputSchema: z.object({
        voice_id: STORED_VOICE,
        confirmToken: confirmTokenParam,
      }),
    },
    async (args, extra) => {
      const gate = await confirmWrite(extra, {
        tool: 'gemini_delete_voice',
        action: 'voice.delete',
        message: 'Review and confirm deleting this voice:',
        summary: 'Delete a custom voice',
        account: undefined,
        target: args.voice_id,
        request: { method: 'DELETE', path: `/v1beta/voices/${args.voice_id}` },
        payload: { voice_id: args.voice_id },
        args,
        confirmToken: args.confirmToken,
      });
      if (gate) return gate;
      await client.deleteVoice(args.voice_id);
      return minifiedResult({ deleted: args.voice_id });
    },
  );
}
