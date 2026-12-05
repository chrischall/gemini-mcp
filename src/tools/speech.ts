import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { McpToolError, minifiedResult } from '@chrischall/mcp-utils';
import type { GeminiClient, SpeechTurn } from '../client.js';
import { slugify, baseName } from '../images.js';
import { DEFAULT_SPEECH_MODEL, DEFAULT_SPEECH_VOICE, SPEECH_MODELS } from '../models.js';
import { emitMedia, timeoutMsSchema, idempotencyKeySchema, asyncSchema, maxWaitMsSchema, withProgressHeartbeat, type NamedMedia } from './shared.js';
import { fingerprintRequest } from '../jobs.js';
import { attachCost } from '../pricing.js';

/**
 * Text to speech, and the voice catalogue that feeds it. Probed live
 * 2026-12-05 — see docs/GEMINI-API.md "Speech" for what each choice rests on.
 *
 * Deliberately absent, each for a reason rather than for lack of time:
 * - Creating voices (design / remix / replication, `POST /voices`). Each makes
 *   persistent project state against a 200-voice cap with a one-year sliding
 *   TTL and no published price, and replication needs a consent recording
 *   from the speaker that an MCP caller cannot credibly supply. An EXISTING
 *   `voice_…` id is still accepted by `voice`.
 * - `background` / chaining: a call returns in seconds, and speech has no
 *   meaningful second turn.
 * - Telephony formats and `sample_rate`: schema-valid, no MCP use, and every
 *   enum value is billed in `tools/list` on every request.
 * - More than two speakers. The docs cap dialogue at two; a three-speaker
 *   request was ACCEPTED live, but whether the third voice is honoured is
 *   unverified — a cap that refuses beats output that silently re-casts.
 */

const FORMATS = ['mp3', 'wav'] as const;
/** Same guard as `model`: a voice id is interpolated into nothing, but stays a bare token. */
const VOICE_ID = z.string().regex(/^[\w.-]+$/, 'must be a bare voice id (letters, digits, ".", "_", "-")');
/** 25 audio tokens per second of speech (docs; confirmed live 4,859 -> 194.4s). */
const AUDIO_TOKENS_PER_SECOND = 25;

const turnSchema = z.object({
  speaker: z.string().min(1).optional(),
  text: z.string().min(1),
  style: z.string().min(1).optional(),
});
const speakerSchema = z.object({ speaker: z.string().min(1), voice: VOICE_ID });

interface SpeechArgs {
  text?: string;
  style?: string;
  voice?: string;
  turns?: Array<z.infer<typeof turnSchema>>;
  speakers?: Array<z.infer<typeof speakerSchema>>;
}

/**
 * One request, two shapes: a monologue (`text` + `style` + `voice`) or a
 * dialogue (`turns` + `speakers`). Mixing them is refused rather than
 * resolved, because any resolution silently drops something the caller wrote.
 */
function resolveScript(args: SpeechArgs): { turns: SpeechTurn[]; voice?: string; speakers?: Array<{ speaker: string; voice: string }> } {
  const refuse = (msg: string): never => { throw new McpToolError(msg, { hint: 'Pass `text` (+ optional `style`, `voice`) for one voice, or `turns` + `speakers` for a dialogue.' }); };
  if (args.text !== undefined && args.turns !== undefined) refuse('Pass either `text` or `turns`, not both.');
  if (args.text === undefined && args.turns === undefined) refuse('Nothing to say: pass `text`, or `turns` for a dialogue.');
  if (args.text !== undefined) {
    if (args.speakers !== undefined) refuse('`speakers` casts a dialogue — use it with `turns`, or pass `voice` with `text`.');
    const turn: SpeechTurn = { text: args.text };
    if (args.style !== undefined) turn.style = args.style;
    return { turns: [turn], voice: args.voice ?? DEFAULT_SPEECH_VOICE };
  }
  if (args.voice !== undefined) refuse('A dialogue takes its voices from `speakers`, not `voice`.');
  if (args.style !== undefined) refuse('A dialogue takes `style` per turn, not at the top level.');
  const speakers = args.speakers ?? refuse('A dialogue needs `speakers`, mapping each turn\'s speaker to a voice.');
  if (speakers.length > 2) refuse(`Dialogue supports at most 2 speakers; got ${speakers.length}.`);
  const names = new Set(speakers.map((s) => s.speaker));
  if (names.size !== speakers.length) refuse('Each speaker may be listed in `speakers` only once.');
  for (const t of args.turns!) {
    if (t.speaker === undefined) refuse('Every dialogue turn needs a `speaker`.');
    if (!names.has(t.speaker!)) refuse(`Turn speaker "${t.speaker}" has no voice in \`speakers\`.`);
  }
  return { turns: args.turns as SpeechTurn[], speakers };
}

export function registerSpeechTools(server: McpServer, client: GeminiClient): void {
  server.registerTool(
    'gemini_speech_generate',
    {
      description:
        'Turn text into speech (Gemini TTS): one voice from `text`, or a two-voice dialogue from `turns` + `speakers`. ' +
        'Text is read verbatim — put delivery direction in `style`; inline tags like <sigh>, <laugh>, <long pause> are ' +
        'performed, and CAPS add emphasis. Language is detected from the text. Find voices with gemini_list_voices. ' +
        'MP3 by default, written to disk (or returned inline). About $0.01 per minute of audio; needs a funded account.',
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
      inputSchema: z.object({
        text: z.string().min(1).optional().describe('What to say, verbatim (single voice)'),
        style: z.string().min(1).optional().describe('Delivery direction for `text`, e.g. "calm, unhurried storyteller"'),
        voice: VOICE_ID.optional().describe(`Voice for \`text\` (default ${DEFAULT_SPEECH_VOICE}): a name like Puck, a library id like en-gb-advisor-1, or a voice_… id`),
        turns: z.array(turnSchema).min(1).optional().describe('Dialogue lines in order: {speaker, text, style?}'),
        speakers: z.array(speakerSchema).min(1).optional().describe('Dialogue cast, at most 2: {speaker, voice}'),
        model: z.enum(SPEECH_MODELS).optional().describe(`Default ${DEFAULT_SPEECH_MODEL}; gemini-3.8-flash-tts costs 1.5x and covers more languages`),
        format: z.enum(FORMATS).optional().describe('mp3 (default) or wav (3x larger)'),
        filename: z.string().optional().describe('Base filename for the output audio (extension stripped; default: slugified text)'),
        output_dir: z.string().optional().describe('Directory to write audio to (default: $GEMINI_OUTPUT_DIR or ~/Downloads/gemini-mcp)'),
        inline: z.boolean().optional().describe('Return base64 audio inline instead of writing to disk (~1MB per minute of MP3)'),
        timeout_ms: timeoutMsSchema,
        idempotency_key: idempotencyKeySchema,
        async: asyncSchema,
        max_wait_ms: maxWaitMsSchema,
      }),
    },
    async (args, extra) => {
      const script = resolveScript(args);
      const model = args.model ?? DEFAULT_SPEECH_MODEL;
      const format = args.format ?? 'mp3';
      const fingerprint = fingerprintRequest('gemini_speech_generate', {
        model, format, turns: script.turns, voice: script.voice, speakers: script.speakers,
      });
      return client.session.jobs.dispatch({ toolName: 'gemini_speech_generate', fingerprint, idempotencyKey: args.idempotency_key, async: args.async, waitMs: args.max_wait_ms }, async (ctx) => {
        const r = await withProgressHeartbeat(extra, `Generating speech (${model})`, () =>
          client.generateSpeech({
            turns: script.turns,
            voice: script.voice,
            speakers: script.speakers,
            model: args.model,
            format,
            timeoutMs: args.timeout_ms,
            onInteractionStarted: ctx.reportInteraction,
          }));
        const meta: Record<string, unknown> = { model, format, interaction_id: r.id };
        if (script.speakers) meta.speakers = script.speakers;
        else meta.voice = script.voice;
        if (r.usage?.audio_tokens) meta.duration_seconds = Math.round((r.usage.audio_tokens / AUDIO_TOKENS_PER_SECOND) * 100) / 100;
        if (r.usage) meta.usage = r.usage;
        attachCost(meta, model, r.usage);
        if (r.text) meta.text = r.text;

        const said = script.turns.map((t) => t.text).join(' ');
        const slug = args.filename ? baseName(args.filename) : slugify(said);
        const named: NamedMedia[] = r.audios.map((media, i) => ({
          media,
          base: r.audios.length > 1 ? `${slug}-${String(i + 1).padStart(2, '0')}` : slug,
        }));
        return emitMedia(named, 'audio', { inline: args.inline, output_dir: args.output_dir, sink: client.mediaSink, sidecar: { prompt: said } }, meta);
      });
    },
  );

  server.registerTool(
    'gemini_list_voices',
    {
      description:
        'Browse the TTS voice catalogue (~2,150 voices across 53 locales) for gemini_speech_generate, one page at a time. ' +
        'Filter by language to find a voice that fits; each entry has a persona and description.',
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: true },
      inputSchema: z.object({
        language_code: z.string().optional().describe('BCP-47 language, e.g. en-GB, ja-JP'),
        region_code: z.string().optional().describe('Region, e.g. US, IN'),
        gender: z.enum(['female', 'male', 'neutral']).optional(),
        type: z.enum(['prebuilt', 'replicated', 'prompted']).optional().describe('prebuilt (default catalogue) or this project\'s own voices'),
        page_size: z.number().int().min(1).max(200).optional().describe('Voices per page (default 50, max 200)'),
        page_token: z.string().optional().describe('next_page_token from the previous page'),
      }),
    },
    async (args) => {
      const page = await client.listVoices({
        languageCode: args.language_code,
        regionCode: args.region_code,
        gender: args.gender,
        type: args.type,
        pageSize: args.page_size ?? 50,
        pageToken: args.page_token,
      });
      return minifiedResult(page);
    },
  );
}
