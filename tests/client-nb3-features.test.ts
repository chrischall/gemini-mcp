import { describe, it, expect, afterEach } from 'vitest';
import { GeminiClient } from '../src/client.js';

/**
 * Nano Banana 3's request-shape features, each probed live 2026-12-08
 * (docs/GEMINI-API.md "Nano Banana 3 features"):
 *
 * - generateContent: `imageConfig.background` (TRANSPARENT / OPAQUE),
 *   `imageConfig.task` (UPSCALE / SVG_LAYERING), and per-part
 *   `image_metadata.reference_type` (BASE_IMAGE / MASK). A bogus value for
 *   each answered "Invalid value at …" (a known field), and the real values
 *   produced an RGBA PNG, a 2K upscale and a mask-confined edit.
 * - Interactions: `response_format.background` (which needs `image/png`, or
 *   400 "Transparent image generation requires output MIME type 'image/png'")
 *   and `annotations: [{type: image_metadata, reference_type}]` on an input.
 */

const ORIG_KEY = process.env.GEMINI_API_KEY;
afterEach(() => {
  if (ORIG_KEY === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = ORIG_KEY;
});

type Body = Record<string, any>;

function fake(response: unknown): { fn: typeof fetch; bodies: Body[] } {
  const bodies: Body[] = [];
  const fn = (async (_url: string, init: RequestInit = {}) => {
    if (init.body) bodies.push(JSON.parse(init.body as string));
    return { ok: true, status: 200, json: async () => response, text: async () => JSON.stringify(response) };
  }) as unknown as typeof fetch;
  return { fn, bodies };
}

const client = (fn: typeof fetch) => { process.env.GEMINI_API_KEY = 'test-key'; return new GeminiClient({ fetchImpl: fn }); };

const PNG = { inlineData: { mimeType: 'image/png', data: 'UE5H' } };
const GC_ONE = { candidates: [{ content: { parts: [PNG] } }] };
const BASE = { base64: 'QkFTRQ==', mimeType: 'image/png' };
const MASK = { base64: 'TUFTSw==', mimeType: 'image/png' };

describe('generate: Nano Banana 3 request fields', () => {
  it('sends background as the API enum', async () => {
    const f = fake(GC_ONE);
    await client(f.fn).generate({ prompt: 'a sticker', model: 'gemini-nano-banana-3', background: 'transparent' });
    expect(f.bodies[0].generationConfig.imageConfig).toEqual({ background: 'TRANSPARENT' });
    const g = fake(GC_ONE);
    await client(g.fn).generate({ prompt: 'a sticker', model: 'gemini-nano-banana-3', background: 'opaque' });
    expect(g.bodies[0].generationConfig.imageConfig).toEqual({ background: 'OPAQUE' });
  });

  it('svg: task SVG_LAYERING, and keeps every part (the SVG and its PNG preview)', async () => {
    const f = fake({ candidates: [{ content: { parts: [
      { inlineData: { mimeType: 'image/svg+xml', data: 'PHN2Zz4=' } }, PNG,
    ] } }] });
    const r = await client(f.fn).generate({ prompt: 'a poster', model: 'gemini-nano-banana-3', task: 'svg', imageSize: '1K' });
    expect(f.bodies[0].generationConfig.imageConfig).toEqual({ task: 'SVG_LAYERING', imageSize: '1K' });
    expect(r.images.map((i) => i.mimeType)).toEqual(['image/svg+xml', 'image/png']);
  });

  it('upscale: task UPSCALE and NO text part — a prompt is a 400 on this task', async () => {
    const f = fake(GC_ONE);
    await client(f.fn).generate({ prompt: '', images: [BASE], model: 'gemini-nano-banana-3', task: 'upscale', imageSize: '4K' });
    const body = f.bodies[0];
    expect(body.contents[0].parts).toEqual([{ inline_data: { mime_type: 'image/png', data: 'QkFTRQ==' } }]);
    expect(body.generationConfig.imageConfig).toEqual({ task: 'UPSCALE', imageSize: '4K' });
  });

  it('mask: tags the first input BASE_IMAGE and appends the mask tagged MASK', async () => {
    const f = fake(GC_ONE);
    await client(f.fn).generate({ prompt: 'replace the sign', images: [BASE], mask: MASK, model: 'gemini-nano-banana-3' });
    expect(f.bodies[0].contents[0].parts).toEqual([
      { text: 'replace the sign' },
      { inline_data: { mime_type: 'image/png', data: 'QkFTRQ==' }, image_metadata: { reference_type: 'BASE_IMAGE' } },
      { inline_data: { mime_type: 'image/png', data: 'TUFTSw==' }, image_metadata: { reference_type: 'MASK' } },
    ]);
  });

  it('passes a custom <W>x<H> size through untouched', async () => {
    const f = fake(GC_ONE);
    await client(f.fn).generate({ prompt: 'x', model: 'gemini-nano-banana-3', imageSize: '1024x512' });
    expect(f.bodies[0].generationConfig.imageConfig).toEqual({ imageSize: '1024x512' });
  });

  it('sends none of it when unset, so every other model\'s request is byte-identical', async () => {
    const f = fake(GC_ONE);
    await client(f.fn).generate({ prompt: 'x', images: [BASE] });
    expect(f.bodies[0].generationConfig).not.toHaveProperty('imageConfig');
    expect(f.bodies[0].contents[0].parts[1]).not.toHaveProperty('image_metadata');
  });
});

describe('interact: Nano Banana 3 request fields', () => {
  const STEPS = { id: 'v1_x', status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'image', mime_type: 'image/png', data: 'UE5H' }] }] };

  it('background transparent switches the response to PNG, which the API requires', async () => {
    const f = fake(STEPS);
    await client(f.fn).interact({ input: 'a sticker', model: 'gemini-nano-banana-3', background: 'transparent' });
    expect(f.bodies[0].response_format).toEqual({ type: 'image', mime_type: 'image/png', background: 'transparent' });
  });

  it('background opaque keeps JPEG', async () => {
    const f = fake(STEPS);
    await client(f.fn).interact({ input: 'x', model: 'gemini-nano-banana-3', background: 'opaque' });
    expect(f.bodies[0].response_format).toEqual({ type: 'image', mime_type: 'image/jpeg', background: 'opaque' });
  });

  it('mask: image_metadata annotations on the base image and the mask', async () => {
    const f = fake(STEPS);
    await client(f.fn).interact({ input: 'replace the sign', images: [BASE], mask: MASK, model: 'gemini-nano-banana-3' });
    expect(f.bodies[0].input).toEqual([
      { type: 'text', text: 'replace the sign' },
      { type: 'image', mime_type: 'image/png', data: 'QkFTRQ==', annotations: [{ type: 'image_metadata', reference_type: 'base_image' }] },
      { type: 'image', mime_type: 'image/png', data: 'TUFTSw==', annotations: [{ type: 'image_metadata', reference_type: 'mask' }] },
    ]);
  });
});
