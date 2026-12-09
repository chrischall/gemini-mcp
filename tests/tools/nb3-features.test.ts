import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { mkdtempSync, rmSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createTestHarness, parseToolResult, callConfirmed } from '@chrischall/mcp-utils/test';
import { registerGenerateTools } from '../../src/tools/generate.js';
import { registerSetTools } from '../../src/tools/set.js';
import { registerInteractTools } from '../../src/tools/interact.js';
import { client } from '../../src/client.js';

/**
 * Nano Banana 3's features at the tool layer: who may ask for what, what
 * reaches the client, and that a response carrying several images (layers,
 * an SVG plus its preview) keeps all of them. Live behaviour of each request
 * shape: docs/GEMINI-API.md "Nano Banana 3 features"; the client's half:
 * tests/client-nb3-features.test.ts.
 */

const PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const JPEG_B64 = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHR8eHR0cHCAkLiknICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==';
const NB3 = 'gemini-nano-banana-3';
const img = (mimeType = 'image/png', base64 = PNG_B64) => ({ base64, mimeType });

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'gemini-nb3-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); vi.restoreAllMocks(); client.session.reset(); });

const gen = () => createTestHarness((srv) => registerGenerateTools(srv, client));
const errText = (res: { content?: unknown }) => JSON.stringify(res.content);

describe('refused on every model but Nano Banana 3, before anything is sent', () => {
  const cases: Array<[string, Record<string, unknown>, RegExp]> = [
    ['gemini_image_generate', { prompt: 'x', background: 'transparent' }, /background/],
    ['gemini_image_generate', { prompt: 'x', svg: true }, /svg/],
    ['gemini_image_generate', { prompt: 'x', image_size: '1024x512' }, /1024x512/],
    ['gemini_image_edit', { images_base64: [PNG_B64], upscale: true }, /upscale/],
    ['gemini_image_edit', { prompt: 'x', images_base64: [PNG_B64], mask: { data_base64: PNG_B64 } }, /mask/],
  ];
  for (const [tool, args, msg] of cases) {
    it(`${tool} ${Object.keys(args).filter((k) => !['prompt', 'images_base64'].includes(k)).join('+')}`, async () => {
      const spy = vi.spyOn(client, 'generate').mockRejectedValue(new Error('must not be called'));
      const h = await gen();
      const res = await h.callTool(tool, { ...args, model: 'gemini-nano-banana-2.1' });
      expect(res.isError).toBe(true);
      expect(errText(res)).toMatch(msg);
      expect(errText(res)).toMatch(/gemini-nano-banana-3/);
      expect(spy).not.toHaveBeenCalled();
      await h.close();
    });
  }
});

describe('gemini_image_generate', () => {
  it('passes background and a custom size through on Nano Banana 3', async () => {
    const spy = vi.spyOn(client, 'generate').mockResolvedValue({ images: [img()] });
    const h = await gen();
    const res = await h.callTool('gemini_image_generate', { prompt: 'a sticker', model: NB3, background: 'transparent', image_size: '1024x512', output_dir: dir });
    expect(res.isError).toBeFalsy();
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ background: 'transparent', imageSize: '1024x512' }));
    await h.close();
  });

  it('svg: asks for the svg task and writes BOTH the .svg and its .png preview', async () => {
    const spy = vi.spyOn(client, 'generate').mockResolvedValue({
      images: [img('image/svg+xml', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>').toString('base64')), img()],
    });
    const h = await gen();
    const res = await h.callTool('gemini_image_generate', { prompt: 'a poster', model: NB3, svg: true, output_dir: dir, filename: 'poster' });
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ task: 'svg' }));
    const data = parseToolResult<{ images: string[] }>(res);
    expect(data.images).toHaveLength(2);
    expect(readdirSync(dir).sort()).toEqual(expect.arrayContaining(['poster.svg', 'poster.png']));
    await h.close();
  });

  it('svg cannot be returned inline: an SVG is not an image block', async () => {
    const spy = vi.spyOn(client, 'generate').mockRejectedValue(new Error('must not be called'));
    const h = await gen();
    const res = await h.callTool('gemini_image_generate', { prompt: 'x', model: NB3, svg: true, inline: true });
    expect(res.isError).toBe(true);
    expect(errText(res)).toMatch(/inline/);
    expect(spy).not.toHaveBeenCalled();
    await h.close();
  });
});

describe('gemini_image_edit', () => {
  it('keeps every image a response carries — a layer decomposition is several', async () => {
    vi.spyOn(client, 'generate').mockResolvedValue({ images: [img('image/jpeg', JPEG_B64), img(), img()] });
    const h = await gen();
    const res = await h.callTool('gemini_image_edit', { prompt: 'Decompose into 3 layers', images_base64: [PNG_B64], model: NB3, output_dir: dir, filename: 'scene' });
    const data = parseToolResult<{ images: string[] }>(res);
    expect(data.images).toHaveLength(3);
    expect(readdirSync(dir).filter((f) => !f.endsWith('.json')).sort()).toEqual(['scene-1.jpg', 'scene-2.png', 'scene-3.png']);
    await h.close();
  });

  it('upscale: no prompt, the upscale task, 2K unless a bigger size is asked for', async () => {
    const spy = vi.spyOn(client, 'generate').mockResolvedValue({ images: [img()] });
    const h = await gen();
    const res = await h.callTool('gemini_image_edit', { images_base64: [PNG_B64], model: NB3, upscale: true, output_dir: dir });
    expect(res.isError).toBeFalsy();
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ task: 'upscale', prompt: '', imageSize: '2K' }));
    expect(parseToolResult<{ image_size?: string }>(res).image_size).toBe('2K');
    await h.close();
  });

  describe('upscale refuses what the API refuses', () => {
    const bad: Array<[string, Record<string, unknown>, RegExp]> = [
      ['a prompt', { prompt: 'sharper' }, /prompt/],
      ['an aspect ratio', { aspect_ratio: '16:9' }, /aspect/],
      ['a 1K size', { image_size: '1K' }, /2K, 4K or 8K/],
      ['svg as well', { svg: true }, /svg/],
    ];
    for (const [label, extra, msg] of bad) {
      it(label, async () => {
        const spy = vi.spyOn(client, 'generate').mockRejectedValue(new Error('must not be called'));
        const h = await gen();
        const res = await h.callTool('gemini_image_edit', { images_base64: [PNG_B64], model: NB3, upscale: true, ...extra });
        expect(res.isError).toBe(true);
        expect(errText(res)).toMatch(msg);
        expect(spy).not.toHaveBeenCalled();
        await h.close();
      });
    }
  });

  it('still needs a prompt when it is not upscaling', async () => {
    const spy = vi.spyOn(client, 'generate').mockRejectedValue(new Error('must not be called'));
    const h = await gen();
    const res = await h.callTool('gemini_image_edit', { images_base64: [PNG_B64], model: NB3 });
    expect(res.isError).toBe(true);
    expect(errText(res)).toMatch(/prompt/);
    expect(spy).not.toHaveBeenCalled();
    await h.close();
  });

  it('mask: a PNG, from base64 or a path, sent as the mask', async () => {
    const spy = vi.spyOn(client, 'generate').mockResolvedValue({ images: [img()] });
    const h = await gen();
    await h.callTool('gemini_image_edit', { prompt: 'replace the sign', images_base64: [PNG_B64], model: NB3, mask: { data_base64: PNG_B64 }, output_dir: dir });
    expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ mask: { base64: PNG_B64, mimeType: 'image/png' } }));
    const path = join(dir, 'mask.png');
    writeFileSync(path, Buffer.from(PNG_B64, 'base64'));
    // A local mask is a local file read, so it is confirm-gated like `images`.
    await callConfirmed(h, 'gemini_image_edit', { prompt: 'replace the sign', images_base64: [PNG_B64], model: NB3, mask: { path }, output_dir: dir });
    expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ mask: { base64: PNG_B64, mimeType: 'image/png' } }));
    await h.close();
  });

  it('a bad mask is refused up front, even with async: true', async () => {
    const spy = vi.spyOn(client, 'generate').mockRejectedValue(new Error('must not be called'));
    const h = await gen();
    const res = await h.callTool('gemini_image_edit', { prompt: 'x', images_base64: [PNG_B64], model: NB3, mask: { data_base64: JPEG_B64 }, async: true });
    expect(res.isError).toBe(true);
    expect(errText(res)).toMatch(/PNG/);
    expect(spy).not.toHaveBeenCalled();
    await h.close();
  });

  it('mask must be a PNG — the API refuses a JPEG mask', async () => {
    const spy = vi.spyOn(client, 'generate').mockRejectedValue(new Error('must not be called'));
    const h = await gen();
    const res = await h.callTool('gemini_image_edit', { prompt: 'x', images_base64: [PNG_B64], model: NB3, mask: { data_base64: JPEG_B64 } });
    expect(res.isError).toBe(true);
    expect(errText(res)).toMatch(/PNG/);
    expect(spy).not.toHaveBeenCalled();
    await h.close();
  });
});

describe('gemini_image_set', () => {
  it('passes background to the master and every scene', async () => {
    const spy = vi.spyOn(client, 'generate').mockResolvedValue({ images: [img()] });
    const h = await createTestHarness((srv) => registerSetTools(srv, client));
    await h.callTool('gemini_image_set', { master_prompt: 'a mascot', scenes: ['waving'], model: NB3, background: 'transparent', output_dir: dir });
    expect(spy).toHaveBeenCalledTimes(2);
    for (const call of spy.mock.calls) expect(call[0]).toMatchObject({ background: 'transparent' });
    await h.close();
  });
});

describe('gemini_interact', () => {
  const ok = { id: 'v1_x', images: [img()] };

  it('passes background and a PNG mask through on Nano Banana 3', async () => {
    const spy = vi.spyOn(client, 'interact').mockResolvedValue(ok);
    const h = await createTestHarness((srv) => registerInteractTools(srv, client));
    const res = await h.callTool('gemini_interact', { input: 'replace the sign', images_base64: [PNG_B64], model: NB3, background: 'opaque', mask: { data_base64: PNG_B64 }, output_dir: dir });
    expect(res.isError).toBeFalsy();
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ background: 'opaque', mask: { base64: PNG_B64, mimeType: 'image/png' } }));
    await h.close();
  });

  it('a bad mask is refused up front, even with async: true', async () => {
    const spy = vi.spyOn(client, 'interact').mockRejectedValue(new Error('must not be called'));
    const h = await createTestHarness((srv) => registerInteractTools(srv, client));
    const res = await h.callTool('gemini_interact', { input: 'x', images_base64: [PNG_B64], model: NB3, mask: { data_base64: JPEG_B64 }, async: true });
    expect(res.isError).toBe(true);
    expect(errText(res)).toMatch(/PNG/);
    expect(spy).not.toHaveBeenCalled();
    await h.close();
  });

  it('refuses them on other models, and a custom size everywhere (Interactions has none)', async () => {
    const spy = vi.spyOn(client, 'interact').mockRejectedValue(new Error('must not be called'));
    const h = await createTestHarness((srv) => registerInteractTools(srv, client));
    for (const args of [
      { input: 'x', model: 'gemini-nano-banana-2.1', background: 'transparent' },
      { input: 'x', images_base64: [PNG_B64], model: 'gemini-nano-banana-2.1', mask: { data_base64: PNG_B64 } },
      { input: 'x', model: NB3, image_size: '1024x512' },
    ]) expect((await h.callTool('gemini_interact', args)).isError).toBe(true);
    expect(spy).not.toHaveBeenCalled();
    await h.close();
  });
});
