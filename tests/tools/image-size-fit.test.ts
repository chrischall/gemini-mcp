import { describe, it, expect, vi, afterEach } from 'vitest';
import { createTestHarness } from '@chrischall/mcp-utils/test';
import type { McpServer } from '@modelcontextprotocol/server';
import { registerGenerateTools } from '../../src/tools/generate.js';
import { registerSetTools } from '../../src/tools/set.js';
import { registerInteractTools } from '../../src/tools/interact.js';
import { client, type GeminiClient } from '../../src/client.js';

/**
 * Sizes a model does not offer are refused before anything is sent: Nano
 * Banana 3 answers `512` with a 400 (live 2026-12-08: "Supported values are:
 * 1K, 2K, 4K, 8K, or '<width>x<height>'"), and 8K is Nano Banana 3's alone.
 * Every image tool shares the check, so each is exercised here.
 */
afterEach(() => { vi.restoreAllMocks(); client.session.reset(); });

const cases: Array<[string, (s: McpServer, c: GeminiClient) => void, Record<string, unknown>]> = [
  ['gemini_image_generate', registerGenerateTools, { prompt: 'x' }],
  ['gemini_image_edit', registerGenerateTools, { prompt: 'x', images_base64: ['iVBORw0KGgo='] }],
  ['gemini_image_set', registerSetTools, { master_prompt: 'x', scenes: ['y'] }],
  ['gemini_interact', registerInteractTools, { input: 'x' }],
];

describe('image tools refuse a size the model does not offer, before any upstream call', () => {
  for (const [tool, register, base] of cases) {
    it(`${tool}: 512 on gemini-nano-banana-3, 8K on gemini-nano-banana-2.1`, async () => {
      const gen = vi.spyOn(client, 'generate').mockRejectedValue(new Error('must not be called'));
      const inter = vi.spyOn(client, 'interact').mockRejectedValue(new Error('must not be called'));
      const h = await createTestHarness((srv) => register(srv, client));
      for (const [model, image_size, msg] of [
        ['gemini-nano-banana-3', '512', /512/],
        ['gemini-nano-banana-2.1', '8K', /8K/],
      ] as const) {
        const res = await h.callTool(tool, { ...base, model, image_size });
        expect(res.isError).toBe(true);
        expect(JSON.stringify(res.content)).toMatch(msg);
      }
      expect(gen).not.toHaveBeenCalled();
      expect(inter).not.toHaveBeenCalled();
      await h.close();
    });
  }
});
