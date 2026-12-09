import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import { readEnvVar, messageOf, McpToolError } from '@chrischall/mcp-utils';
import { resolveModel } from '../models.js';
import type { GeminiClient, GeneratedImage, GroundingResult } from '../client.js';
import { slugify, baseName } from '../images.js';
import { resolveImageInputs, requireImageInput } from '../inputs.js';
import { emit, resolveAspectRatio, ASPECT_RATIOS, sharedImageSchema, assertImageSizeFits, assertNanoBanana3, maskSchema, resolveMask, pickSeed, buildMeta, timeoutRiskHint, resolveVideoInput, videoPathSchema, withProgressHeartbeat, assertLocalInputsAvailable, imagesUrlSchema, imagesFileUrisSchema, imagesBase64Schema, imagesR2KeysSchema, charactersSchema, styleSchema, resolveCharacterRefs, composePrompt, type NamedImage} from './shared.js';
import { fingerprintRequest } from '../jobs.js';
import { sumUsage, type TokenUsage } from '../usage.js';
import { attachCost } from '../pricing.js';
import { confirmLocalInputs, confirmNote, confirmTokenParam } from './_confirm.js';

const GENERATE_ENDPOINT = '/v1beta/models/{model}:generateContent';
const SEND_LOCAL_ACTION = 'Send local file input(s) to the Gemini API';

// generateContent output can't seed an Interactions-API conversation, so
// results point follow-up edits at gemini_interact instead of an id.
const REFINE_HINT =
  'To iteratively refine this image, use gemini_interact (pass the output file via `images` on the first call, ' +
  'then chain `previous_interaction_id` on each subsequent call).';

/**
 * Name every image one call returned. Most calls return one, which keeps its
 * plain name. Nano Banana 3 can return several: a layer decomposition or a
 * multi-object segmentation is one image per layer or object, in order, and
 * those get -1, -2, … An SVG and its PNG preview share one name, since their
 * extensions already tell them apart. Keeping only `images[0]` silently
 * dropped every layer but the background.
 */
function nameAll(images: GeneratedImage[], base: string, svg?: boolean): NamedImage[] {
  if (images.length === 1 || svg) return images.map((image) => ({ image, base }));
  return images.map((image, j) => ({ image, base: `${base}-${j + 1}` }));
}

/** `svg: true` — the schema field and its guards, shared by generate and edit. */
const svgSchema = z
  .boolean()
  .optional()
  .describe('nano-banana-3: also return an editable layered SVG (+ PNG preview); not inline');

function assertSvgFits(model: string, args: { svg?: boolean; inline?: boolean }): void {
  if (!args.svg) return;
  assertNanoBanana3(model, 'svg');
  if (args.inline) throw new McpToolError('`svg: true` cannot be returned `inline`: an SVG is not an image block. Drop `inline` and open the written .svg.');
}

export function registerGenerateTools(server: McpServer, client: GeminiClient): void {
  server.registerTool(
    'gemini_image_generate',
    {
      description:
        'Generate image(s) from a text prompt with a Gemini image model (Nano Banana / Nano Banana Pro). ' +
        'If the result will likely be refined iteratively, prefer gemini_interact (multi-turn) as the entry point. ' +
        confirmNote('Local file inputs are confirmed first'),
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
      inputSchema: z.object({
        prompt: z.string().min(1).describe('Text prompt describing the image'),
        svg: svgSchema,
        count: z.number().int().positive().max(8).optional().describe('Number of independent images (default 1)'),
        filename: z.string().optional().describe('Base filename for the output image (extension stripped; default: slugified prompt)'),
        images: z.array(z.string().min(1)).optional().describe('Paths to reference input images (image-conditioned generation). Local paths must be inside GEMINI_REFERENCE_DIR (else GEMINI_UPLOAD_DIR) when set.'),
        images_url: imagesUrlSchema(),
        images_file_uris: imagesFileUrisSchema(),
        images_r2_keys: imagesR2KeysSchema(),
        images_base64: imagesBase64Schema(),
        characters: charactersSchema,
        style: styleSchema,
        video_url: z.string().url().optional().describe('Public YouTube URL (or a previously uploaded Files API uri) as a video reference (video→image; use a Flash model e.g. gemini-3.1-flash-image)'),
        video_path: videoPathSchema,
        confirmToken: confirmTokenParam,
        ...sharedImageSchema,
      }),
    },
    async (args, extra) => {
      // Local-path / clipboard / disk-upload inputs simply do not exist on the
      // hosted connector. Fail here — before the confirm gate previews files and
      // before any billable call — with the base64/URL alternative.
      assertLocalInputsAvailable(client.mediaSink, args);
      // Confirm-gate local file inputs: a prompt-injected `images`/`video_path`
      // could exfiltrate a local file. Pure text-to-image calls (no local input)
      // are unaffected. The preview makes NO API call.
      const { confirmToken, ...request } = args;
      const gate = await confirmLocalInputs(extra, {
        tool: 'gemini_image_generate', action: 'image.generate', description: SEND_LOCAL_ACTION, endpoint: GENERATE_ENDPOINT,
        imagePaths: args.images, videoPath: args.video_path, request, confirmToken,
      });
      if (gate) return gate;
      const count = args.count ?? 1;
      const model = resolveModel(args.model, readEnvVar('GEMINI_IMAGE_MODEL'));
      assertImageSizeFits(model, args.image_size);
      if (args.background) assertNanoBanana3(model, 'background');
      assertSvgFits(model, args);
      // Resolve shape BEFORE fingerprinting: `orientation: 'portrait'` and
      // `aspect_ratio: '9:16'` are the same upstream request, so they must
      // dedup to the same job rather than billing twice (hence the resolved
      // ratio in the fingerprint below, and no `orientation` alongside it).
      const aspectRatio = resolveAspectRatio(args, ASPECT_RATIOS);
      // Fingerprint the request identity (excl. server-picked seed / output path)
      // so a blind re-issue after a host timeout dedups instead of re-billing.
      const fingerprint = fingerprintRequest('gemini_image_generate', {
        model, prompt: args.prompt, aspect_ratio: aspectRatio, image_size: args.image_size,
        thinking_level: args.thinking_level, google_search: args.google_search, count,
        background: args.background, svg: args.svg,
        images: args.images, images_base64: args.images_base64, from_clipboard: args.from_clipboard,
        images_url: args.images_url, images_file_uris: args.images_file_uris, images_r2_keys: args.images_r2_keys,
        characters: args.characters, style: args.style,
        video_url: args.video_url, video_path: args.video_path,
      });
      return client.session.jobs.dispatch({ toolName: 'gemini_image_generate', fingerprint, idempotencyKey: args.idempotency_key, async: args.async, waitMs: args.max_wait_ms }, async () => {
        const seed = pickSeed(args.seed);
        const slug = args.filename ? baseName(args.filename) : slugify(args.prompt);
        // Saved characters/style resolve first (and fail fast on an unknown
        // name — before anything billable), so their reference images lead the
        // input order the prompt preamble describes.
        const charRefs = await resolveCharacterRefs(client, args.characters, args.style);
        const prompt = composePrompt(args.prompt, charRefs);
        // Resolved ONCE, before the count loop: a URL is fetched (and a large
        // one uploaded) a single time no matter how many images are generated.
        const { inputs: directInputs, report } = await withProgressHeartbeat(extra, 'Resolving reference images', () =>
          resolveImageInputs(args, client));
        const refInputs = [...charRefs.inputs, ...directInputs];
        // Upload ONCE (before the count loop) — every generate call references
        // the same files/… uri.
        const video = await withProgressHeartbeat(extra, 'Uploading video to the Gemini Files API', () => resolveVideoInput(args, client));
        const named: NamedImage[] = [];
        let capturedText: string | undefined;
        // For count>1, surface the FIRST call's grounding (each call grounds
        // independently; one representative set of sources beats concatenating N).
        let capturedGrounding: GroundingResult | undefined;
        // count>1 is N billed generations in one tools/call, and any one can
        // fail (a safety filter, a transient 5xx). Failures are collected per
        // image so one bad draw cannot lose the ones that succeeded — same
        // contract as gemini_image_set's failed_scenes. Zero successes still
        // throws: an empty success is worse than an error.
        const failed: Array<{ image: number; error: string }> = [];
        let firstError: unknown;
        // One entry per SUCCESSFUL upstream call. `count: N` is N billable
        // requests, so reporting the first would understate the tool by N-1.
        const usages: Array<TokenUsage | undefined> = [];
        await withProgressHeartbeat(extra, `Generating ${count > 1 ? `${count} images` : 'image'} (${model})`, async () => {
          for (let i = 0; i < count; i++) {
            try {
              // Distinct seed per image (seed+0 for the single-image case == echoed seed)
              // so count>1 yields N *different* images, not N duplicates.
              const result = await client.generate({
                prompt,
                images: refInputs.length > 0 ? refInputs : undefined,
                model: args.model,
                aspectRatio,
                imageSize: args.image_size,
                seed: seed + i,
                thinkingLevel: args.thinking_level,
                googleSearch: args.google_search,
                background: args.background,
                task: args.svg ? 'svg' : undefined,
                videoUrl: video.videoUrl,
                videoMimeType: video.videoMimeType,
                timeoutMs: args.timeout_ms,
              });
              const { text } = result;
              usages.push(result.usage);
              if (text && !capturedText) capturedText = text;
              if (result.grounding && !capturedGrounding) capturedGrounding = result.grounding;
              named.push(...nameAll(result.images, count === 1 ? slug : `${slug}-${String(i + 1).padStart(2, '0')}`, args.svg));
            } catch (err) {
              firstError ??= err;
              failed.push({ image: i + 1, error: messageOf(err) });
            }
          }
        });
        if (named.length === 0) throw firstError;
        const meta = buildMeta(model, seed, { ...args, aspect_ratio: aspectRatio });
        const usage = sumUsage(usages);
        if (usage) meta.usage = usage;
        attachCost(meta, model, usage);
        if (capturedText) meta.text = capturedText;
        if (capturedGrounding) meta.grounding = capturedGrounding;
        if (report) meta.image_inputs = report;
        if (charRefs.meta) Object.assign(meta, charRefs.meta);
        if (failed.length) {
          meta.failed_images = failed;
          meta.partial =
            `${failed.length} of ${count} image(s) failed; the ${named.length} that succeeded are returned above. ` +
            'Re-run with count set to the shortfall rather than the whole batch — each failure message is in failed_images.';
        }
        if (video.videoFileMeta) meta.video_file = video.videoFileMeta;
        meta.hint = REFINE_HINT;
        const risk = timeoutRiskHint({ model, imageSize: args.image_size, count, persistsFiles: client.mediaSink?.persistsFiles, task: args.svg ? 'svg' : undefined });
        if (risk) meta.timeout_risk = risk;
        return emit(named, { ...args, sink: client.mediaSink, sidecar: { prompt: args.prompt } }, meta);
      });
    },
  );

  server.registerTool(
    'gemini_image_edit',
    {
      description:
        'Edit or compose images: provide one or more input images (paths or base64), plus a text instruction. ' +
        'For a SERIES of successive edits to the same image, prefer gemini_interact (multi-turn) — it keeps edit context ' +
        'and avoids re-processing the full image each round; use gemini_image_edit for one-off edits or composing multiple distinct inputs. ' +
        'Gemini over-preserves the input; there is no edit-strength control — for large structural changes, reroll with a different `seed` or more forceful wording. ' +
        confirmNote('Local file inputs are confirmed first'),
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
      inputSchema: z.object({
        prompt: z.string().min(1).optional().describe('Instruction describing the edit or composition (required unless `upscale`)'),
        upscale: z.boolean().optional().describe('nano-banana-3: upscale input to image_size 2K (default)/4K/8K; no prompt'),
        svg: svgSchema,
        mask: maskSchema,
        images: z.array(z.string().min(1)).optional().describe('Paths to input image file(s) (1 = edit, 2+ = compose). Local paths must be inside GEMINI_REFERENCE_DIR (else GEMINI_UPLOAD_DIR) when set.'),
        images_url: imagesUrlSchema('Input images'),
        images_file_uris: imagesFileUrisSchema('Input images'),
        images_r2_keys: imagesR2KeysSchema('Input images'),
        images_base64: imagesBase64Schema('Input images'),
        characters: charactersSchema,
        style: styleSchema,
        filename: z.string().optional().describe('Base filename for the output image (extension stripped; default: slugified prompt)'),
        confirmToken: confirmTokenParam,
        ...sharedImageSchema,
      }),
    },
    async (args, extra) => {
      assertLocalInputsAvailable(client.mediaSink, args);
      // Saved characters count as input images for the required-input check —
      // the library attaches their references inside the handler.
      if (!args.characters?.length) requireImageInput(args);
      // Confirm-gate local file inputs (see gemini_image_generate). base64 /
      // clipboard inputs are not local-path reads and pass through ungated.
      const { confirmToken, ...request } = args;
      const gate = await confirmLocalInputs(extra, {
        tool: 'gemini_image_edit', action: 'image.edit', description: SEND_LOCAL_ACTION, endpoint: GENERATE_ENDPOINT,
        // A local mask is a local file read like any input image.
        imagePaths: args.mask?.path ? [...(args.images ?? []), args.mask.path] : args.images, request, confirmToken,
      });
      if (gate) return gate;
      const model = resolveModel(args.model, readEnvVar('GEMINI_IMAGE_MODEL'));
      assertImageSizeFits(model, args.image_size);
      if (args.background) assertNanoBanana3(model, 'background');
      if (args.mask) assertNanoBanana3(model, 'mask');
      assertSvgFits(model, args);
      // Upscale is its own task with its own limits, all of which the API
      // answers with a 400: no text part, no aspect ratio, 2K/4K/8K output.
      let imageSize = args.image_size;
      if (args.upscale) {
        assertNanoBanana3(model, 'upscale');
        if (args.prompt) throw new McpToolError('`upscale` takes no prompt (the API refuses one); drop `prompt`.');
        if (args.aspect_ratio || args.orientation) throw new McpToolError('`upscale` keeps the input\'s aspect ratio; drop `aspect_ratio` / `orientation`.');
        if (args.svg || args.mask) throw new McpToolError('`upscale` cannot be combined with `svg` or `mask`.');
        imageSize ??= '2K';
        if (!['2K', '4K', '8K'].includes(imageSize)) throw new McpToolError(`\`upscale\` outputs 2K, 4K or 8K, not "${imageSize}".`);
      } else if (!args.prompt) {
        throw new McpToolError('gemini_image_edit needs a `prompt` describing the edit (only `upscale: true` takes none).');
      }
      // Library references LEAD the attachment order (the prompt numbers them
      // "(1) …"), so with any attached the first input is a character sheet:
      // the mask would edit it, and an upscale would be sent the sheets too.
      if ((args.mask || args.upscale) && (args.characters?.length || args.style)) {
        throw new McpToolError(`\`${args.mask ? 'mask' : 'upscale'}\` cannot be combined with \`characters\` or \`style\`: they act on the first input image, which would be a library reference. Edit or upscale the image on its own call.`);
      }
      // Resolved here, before dispatch, so a bad mask is refused on the spot
      // rather than reported later through an async job.
      const mask = args.mask ? await resolveMask(args.mask, client.mediaSink?.persistsFiles) : undefined;
      // Resolve shape BEFORE fingerprinting: `orientation: 'portrait'` and
      // `aspect_ratio: '9:16'` are the same upstream request, so they must
      // dedup to the same job rather than billing twice (hence the resolved
      // ratio in the fingerprint below, and no `orientation` alongside it).
      const aspectRatio = resolveAspectRatio(args, ASPECT_RATIOS);
      const fingerprint = fingerprintRequest('gemini_image_edit', {
        upscale: args.upscale, svg: args.svg, background: args.background, mask: args.mask,
        model, prompt: args.prompt, aspect_ratio: aspectRatio, image_size: args.image_size,
        thinking_level: args.thinking_level, google_search: args.google_search,
        images: args.images, images_base64: args.images_base64, from_clipboard: args.from_clipboard,
        images_url: args.images_url, images_file_uris: args.images_file_uris, images_r2_keys: args.images_r2_keys,
        characters: args.characters, style: args.style,
      });
      return client.session.jobs.dispatch({ toolName: 'gemini_image_edit', fingerprint, idempotencyKey: args.idempotency_key, async: args.async, waitMs: args.max_wait_ms }, async () => {
        const seed = pickSeed(args.seed);
        const slug = args.filename ? baseName(args.filename) : slugify(args.prompt ?? 'upscaled');
        const charRefs = await resolveCharacterRefs(client, args.characters, args.style);
        const prompt = args.upscale ? '' : composePrompt(args.prompt ?? '', charRefs);
        const { inputs: directInputs, report } = await withProgressHeartbeat(extra, 'Resolving input images', () => resolveImageInputs(args, client));
        const inputs = [...charRefs.inputs, ...directInputs];
        const result = await withProgressHeartbeat(extra, `${args.upscale ? 'Upscaling' : 'Editing'} image (${model})`, () =>
          client.generate({
            prompt,
            images: inputs,
            model: args.model,
            aspectRatio,
            imageSize,
            seed,
            thinkingLevel: args.thinking_level,
            googleSearch: args.google_search,
            background: args.background,
            task: args.upscale ? 'upscale' : args.svg ? 'svg' : undefined,
            mask,
            timeoutMs: args.timeout_ms,
          }));
        const { text } = result;
        const meta = buildMeta(model, seed, { ...args, aspect_ratio: aspectRatio, image_size: imageSize });
        if (result.usage) meta.usage = result.usage;
        attachCost(meta, model, result.usage);
        if (text) meta.text = text;
        if (result.grounding) meta.grounding = result.grounding;
        if (report) meta.image_inputs = report;
        if (charRefs.meta) Object.assign(meta, charRefs.meta);
        meta.hint = REFINE_HINT;
        const risk = timeoutRiskHint({ model, imageSize, persistsFiles: client.mediaSink?.persistsFiles, task: args.upscale ? 'upscale' : args.svg ? 'svg' : undefined });
        if (risk) meta.timeout_risk = risk;
        return emit(nameAll(result.images, slug, args.svg), { ...args, sink: client.mediaSink, sidecar: { prompt: args.prompt ?? '' } }, meta);
      });
    },
  );
}
