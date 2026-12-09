import { describe, it, expect } from 'vitest';
import { createTestHarness } from '@chrischall/mcp-utils/test';
import { TOOL_REGISTRARS } from '../src/registrars.js';
import { GeminiClient } from '../src/client.js';

/**
 * The tool surface is a standing token cost.
 *
 * Every request a host makes carries the whole `tools/list` payload — 17 tools
 * of descriptions and JSON Schema — before the conversation has said anything.
 * At roughly four bytes to the token it was ~11.9k tokens before the trim that
 * introduced this test, which is real money on every single call and context
 * that the actual work does not get to use.
 *
 * So it gets a budget. This is not a style rule: a new parameter is welcome,
 * and raising the ceiling deliberately is a one-line change. What it stops is
 * the surface drifting upward a paragraph at a time, which is exactly how it
 * got there — nobody adds 12k tokens on purpose.
 *
 * When this fails, the question to ask is which of the two: has a param earned
 * its place (raise the number, in its own commit), or has a description grown
 * a rationale that belongs in a doc comment where it costs nothing?
 */

/**
 * Bytes of `tools/list` JSON, at roughly four bytes to the token.
 *
 * 47,542 before the trim (~11.9k tokens), 43,456 after (~10.9k). Raised
 * deliberately to 49,000 when the fleet moved from `confirm: true` to the
 * confirm-token flow: every gated tool now carries mcp-utils' `confirmToken`
 * description (it tells the model never to invent or reuse a token) and a
 * one-sentence note on the two-step flow — 47,882 bytes, ~4.4KB of it that.
 * Room for a parameter or two above that, still not a licence to drift.
 *
 * Raised deliberately to 54,000 for speech (2026-12-05): 48,997 bytes before,
 * 53,349 after — gemini_speech_generate (3.4KB, the leanest generation tool)
 * plus gemini_list_voices (1KB). A new output modality, not drift.
 *
 * Raised deliberately to 59,000 for custom voices (2026-12-05): 57,921 bytes —
 * gemini_create_voice (3.3KB, most of it the consent sentence a clone must
 * quote and the confirm note) plus gemini_delete_voice (1.1KB).
 *
 * Raised deliberately to 60,500 for Nano Banana 3's features (2026-12-08):
 * 60,041 bytes. `background` on four tools, `mask` on two, `svg` on two,
 * `upscale` on one and the custom-size pattern on three, after trimming each
 * description to a clause (the rationale lives in doc comments) and folding
 * the size enum + pattern into one regex instead of an anyOf.
 */
const BUDGET_BYTES = 60_500;

/** No single tool should dominate — the largest today is ~7.5KB. */
const PER_TOOL_BUDGET_BYTES = 9_000;

async function toolSurface(): Promise<{ name: string; bytes: number }[]> {
  // No blob store, so this is the stdio surface: the hosted-only registrars
  // self-gate off. It is the floor every install pays.
  const client = new GeminiClient({ apiKey: 'k' });
  const h = await createTestHarness((server) => {
    for (const register of TOOL_REGISTRARS) register(server, client);
  });
  const { tools } = await h.client.listTools();
  await h.close();
  return tools.map((t) => ({ name: t.name, bytes: JSON.stringify(t).length }));
}

describe('tool surface size', () => {
  it('fits the whole stdio tool list in the budget', async () => {
    const tools = await toolSurface();
    const total = tools.reduce((n, t) => n + t.bytes, 0);
    expect(total, `tools/list is ${total} bytes (~${Math.round(total / 4)} tokens)`).toBeLessThanOrEqual(BUDGET_BYTES);
  });

  it('keeps any one tool from dominating the surface', async () => {
    const tools = await toolSurface();
    const worst = tools.reduce((a, b) => (a.bytes > b.bytes ? a : b));
    expect(worst.bytes, `${worst.name} is ${worst.bytes} bytes`).toBeLessThanOrEqual(PER_TOOL_BUDGET_BYTES);
  });
});
