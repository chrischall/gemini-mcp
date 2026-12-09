import { describe, it, expect } from 'vitest';
import { configDefaults } from 'vitest/config';
import config from '../vitest.config.js';

/**
 * Guards the worktree exclusion. Agent worktrees live at
 * `.claude/worktrees/<name>/` — a complete checkout of this repo — so without an
 * explicit exclude, vitest collects each copy's tests as if they were ours. That
 * failure is silent and actively misleading: the suite still passes, the count
 * just quietly multiplies, and any failure in a half-finished branch shows up as
 * a failure "here".
 */
describe('vitest config', () => {
  const exclude = (config as { test?: { exclude?: string[] } }).test?.exclude ?? [];

  it('excludes agent worktrees from test collection', () => {
    expect(exclude).toContain('**/.claude/**');
  });

  it('keeps vitest\'s default excludes rather than replacing them', () => {
    // `exclude` overrides the defaults wholesale — dropping them would pull
    // node_modules and dist back into collection.
    for (const def of configDefaults.exclude) expect(exclude).toContain(def);
  });

  it('blanks GEMINI_API_KEY so no test can reach the real API with a developer\'s key', () => {
    // With a real key exported (e.g. via ~/.claude/settings.json env), the
    // base64 first-sighting upload in generate/set/interact tests went to the
    // REAL Files API through the singleton client: 11 stray "pasted-1" files
    // per run, found 2026-12-08. Blank reads as unset (readEnvVar), so the
    // client refuses before any request; tests that need a key set their own,
    // and the opt-in live tests read GEMINI_LIVE_API_KEY instead.
    const env = (config as { test?: { env?: Record<string, string> } }).test?.env ?? {};
    expect(env.GEMINI_API_KEY).toBe('');
  });
});
