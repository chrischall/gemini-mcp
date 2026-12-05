import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { McpToolError } from '@chrischall/mcp-utils';
import type { GeminiClient } from '../client.js';
import { slugify, baseName } from '../images.js';
import { resolveImageInputs } from '../inputs.js';
import { DEFAULT_VIDEO_MODEL } from '../models.js';
import { emitMedia, reportShape, resolveAspectRatio, orientationSchema, timeoutMsSchema, idempotencyKeySchema, asyncSchema, maxWaitMsSchema, withProgressHeartbeat, assertLocalInputsAvailable, imagesUrlSchema, imagesFileUrisSchema, imagesBase64Schema, hostedR2KeysParam, hostedUploadNote, type NamedMedia} from './shared.js';
import { fingerprintRequest } from '../jobs.js';
import { attachCost } from '../pricing.js';
import { confirmLocalInputs, confirmNote, confirmTokenParam } from './_confirm.js';

/** omni's own aspect-ratio enum — NOT the image tools' ASPECT_RATIOS. */
const VIDEO_ASPECT_RATIOS = ['16:9', '9:16'] as const;
const VIDEO_TASKS = ['text_to_video', 'image_to_video', 'reference_to_video', 'edit', 'extend'] as const;
/**
 * omni's output resolutions (GA, verified live 2026-09-09). Unlike `delivery`
 * this is content and not transport: it is the cost lever on the whole video
 * path, since omni bills video output per token and a 10s clip came back at
 * ~$0.34 in 360p against roughly triple that in 720p.
 */
const VIDEO_RESOLUTIONS = ['360p', '720p', '1080p', '4k'] as const;
// `delivery` is transport, not content: uri hands back a Files API link the
// client downloads with the api key, inline returns base64 capped at ~4MB.
// Left unset here so the client's verified default (uri) applies; this is an
// escape hatch for a video model that rejects delivery outright.
const VIDEO_DELIVERY = ['inline', 'uri'] as const;

// The most-recent video interaction id (for continue_last) lives on
// `client.session`, NOT at module scope — on any host serving several users
// from one process, a module-level id would let one user's continue_last
// resume another user's interaction (see the invariant in src/session.ts). It stays separate from the image interact memory: a
// "last video" and a "last image" are distinct chains. See src/session.ts.

export function registerVideoTools(server: McpServer, client: GeminiClient): void {
  server.registerTool(
    'gemini_video_generate',
    {
      description:
        'Generate a short video (3-15s, default 10s) via the Gemini omni model: text→video, image→video / reference→video ' +
        '(supply reference image[s]), interpolate between two stills (pass first frame then last frame as images), ' +
        'or continue a prior video (task: "edit" or "extend" + previous_interaction_id / continue_last; extensions ' +
        'add ~3-10s each, to ~30s total). Cost scales with `resolution` and `duration_seconds` — draft short at 360p. ' +
        'Output is written to disk as MP4 (video has no inline MCP block). Video runs long — give it a `max_wait_ms` budget ' +
        '(or `async: true` + gemini_get_result on a local install), or raise `timeout_ms`. Needs a funded account. ' +
        hostedUploadNote(client.mediaSink) +
        confirmNote('Local file inputs are confirmed first'),
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
      inputSchema: z.object({
        prompt: z.string().min(1).describe('Description of the video to generate (or the edit instruction when task=edit)'),
        aspect_ratio: z.enum(VIDEO_ASPECT_RATIOS).optional().describe('Exact output aspect ratio (omni: 16:9 or 9:16). `orientation` is the plain-language shorthand; this wins if both are given.'),
        orientation: orientationSchema,
        task: z.enum(VIDEO_TASKS).optional().describe('text_to_video (default), image_to_video / reference_to_video (need image input), or edit / extend (need previous_interaction_id)'),
        resolution: z.enum(VIDEO_RESOLUTIONS).optional().describe('Output resolution (default 720p). Video is billed per output token, so 360p costs roughly a third of 720p — use it for drafts'),
        duration_seconds: z.number().int().min(3).max(15).optional().describe('Clip length in seconds, 3-15 (default 10). Billed per second of output'),
        images: z.array(z.string().min(1)).optional().describe('Reference image path(s) for image_to_video / reference_to_video. Local paths must be inside GEMINI_REFERENCE_DIR (else GEMINI_UPLOAD_DIR) when set.'),
        images_url: imagesUrlSchema('Reference stills'),
        images_file_uris: imagesFileUrisSchema('Reference stills'),
        ...hostedR2KeysParam(client.mediaSink, 'Reference stills'),
        images_base64: imagesBase64Schema(),
        from_clipboard: z.boolean().optional().describe('Use the image currently on the macOS clipboard as a reference'),
        filename: z.string().optional().describe('Base filename for the output video (extension stripped; default: slugified prompt)'),
        output_dir: z.string().optional().describe('Directory to write the video to (default: $GEMINI_OUTPUT_DIR or ~/Downloads/gemini-mcp)'),
        model: z
          .string()
          .regex(/^[\w.-]+$/, 'must be a bare model id (letters, digits, ".", "_", "-")')
          .optional()
          .describe(`Model id override (default: ${DEFAULT_VIDEO_MODEL})`),
        delivery: z.enum(VIDEO_DELIVERY).optional().describe('How the clip comes back: "uri" (default — a Files API link the server downloads, no size ceiling) or "inline" (base64, capped ~4MB)'),
        background: z.boolean().optional().describe('Run the generation on Google\'s side and poll it, so a killed job can be recovered by gemini_get_result. Trade-off: retrieving a backgrounded interaction is unreliable today (some become permanently unreadable), so the default is off'),
        previous_interaction_id: z.string().optional().describe('Interaction id to edit/continue (with task: "edit")'),
        continue_last: z.boolean().optional().describe('Continue from the most recent video interaction this server created (explicit previous_interaction_id wins)'),
        timeout_ms: timeoutMsSchema,
        idempotency_key: idempotencyKeySchema,
        async: asyncSchema,
        max_wait_ms: maxWaitMsSchema,
        confirmToken: confirmTokenParam,
      }),
    },
    async (args, extra) => {
      assertLocalInputsAvailable(client.mediaSink, args);
      let previousInteractionId = args.previous_interaction_id;
      if (!previousInteractionId && args.continue_last) {
        if (!client.session.lastVideoInteractionId) {
          throw new McpToolError('No previous video interaction to continue in this session.', {
            hint: 'Generate a video first, or pass an explicit previous_interaction_id.',
          });
        }
        previousInteractionId = client.session.lastVideoInteractionId;
      }
      // Confirm-gate local file inputs (a prompt-injected `images` path could
      // exfiltrate a local file); base64 / clipboard pass through ungated.
      const { confirmToken, ...request } = args;
      const gate = await confirmLocalInputs(extra, {
        tool: 'gemini_video_generate', action: 'video.generate', description: 'Send local image input(s) to the Gemini omni API', endpoint: '/v1beta/interactions',
        imagePaths: args.images, request: { ...request, previous_interaction_id: previousInteractionId }, confirmToken,
      });
      if (gate) return gate;
      const model = args.model?.trim() || DEFAULT_VIDEO_MODEL;
      // omni has no square, so `orientation: 'square'` is refused here rather
      // than rounded to 16:9 — see resolveAspectRatio. Resolved before the
      // fingerprint so "portrait" and "9:16" dedup to one billable job.
      const aspectRatio = resolveAspectRatio(args, VIDEO_ASPECT_RATIOS);
      const fingerprint = fingerprintRequest('gemini_video_generate', {
        // `resolution` is IN the fingerprint (a 4k render is not the 360p one)
        // where `delivery` is not (same bytes, different transport).
        model, prompt: args.prompt, aspect_ratio: aspectRatio, resolution: args.resolution, duration_seconds: args.duration_seconds, task: args.task,
        images: args.images, images_base64: args.images_base64, from_clipboard: args.from_clipboard,
        images_url: args.images_url, images_file_uris: args.images_file_uris, images_r2_keys: args.images_r2_keys,
        previous_interaction_id: previousInteractionId,
      });
      return client.session.jobs.dispatch({ toolName: 'gemini_video_generate', fingerprint, idempotencyKey: args.idempotency_key, async: args.async, waitMs: args.max_wait_ms }, async (ctx) => {
        const { inputs, report } = await resolveImageInputs(args, client);
        const r = await withProgressHeartbeat(extra, `Generating video (${model})`, () =>
          client.generateVideo({
            input: args.prompt,
            images: inputs.length ? inputs : undefined,
            model: args.model,
            aspectRatio,
            resolution: args.resolution,
            durationSeconds: args.duration_seconds,
            task: args.task,
            previousInteractionId,
            timeoutMs: args.timeout_ms,
            delivery: args.delivery,
            background: args.background,
            // Hand the id to the job record the moment it exists: if this
            // machine stops mid-generation, that id is the only route back to
            // an output that finishes upstream anyway.
            onInteractionStarted: ctx.reportInteraction,
          }));
        client.session.lastVideoInteractionId = r.id;

        // The RESOLVED ratio: omni takes only 16:9/9:16, so a caller who asked
        // in words can see which of the two their request became.
        const meta = reportShape({ model, interaction_id: r.id }, { ...args, aspect_ratio: aspectRatio });
        // Echoed for the same reason the resolved ratio is: it changed what
        // the caller was billed, so it has to be visible in the result.
        if (args.resolution) meta.resolution = args.resolution;
        if (args.duration_seconds !== undefined) meta.duration_seconds = args.duration_seconds;
        if (previousInteractionId) meta.previous_interaction_id = previousInteractionId;
        if (r.usage) meta.usage = r.usage;
        attachCost(meta, model, r.usage);
        if (r.text) meta.text = r.text;
        if (report) meta.image_inputs = report;
        meta.hint = `To edit this video, call gemini_video_generate again with task: "edit" and previous_interaction_id: "${r.id}" (or continue_last: true).`;

        const slug = args.filename ? baseName(args.filename) : slugify(args.prompt);
        const named: NamedMedia[] = r.videos.map((media, i) => ({
          media,
          base: r.videos.length > 1 ? `${slug}-${String(i + 1).padStart(2, '0')}` : slug,
        }));
        return emitMedia(named, 'video', { output_dir: args.output_dir, sink: client.mediaSink, sidecar: { prompt: args.prompt } }, meta);
      });
    },
  );
}
