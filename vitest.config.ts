import { defineFleetConfig } from '@chrischall/mcp-utils/test/vitest';

// The fleet preset supplies the excludes: vitest's own defaults plus
// `**/.claude/**` (agent worktrees are full checkouts of this repo, so without
// it every worktree's copy of the suite is collected alongside the real one).
// tests/vitest-config.test.ts pins both.
export default defineFleetConfig({
  test: {
    // Hermetic against a developer's shell: a GEMINI_OUTPUT_DIR / _UPLOAD_DIR /
    // _REFERENCE_DIR (or an MCP_DATA_DIR, which confines reference images)
    // exported for real use would confine every test's tmp output_dir / upload
    // path and fail ~100 unrelated tests. Blank reads as unset (readEnvVar);
    // tests that need one set it themselves.
    // GEMINI_API_KEY is blanked for the same reason, and a costlier one: with a
    // real key in the shell, tests that never mocked the base64 first-sighting
    // upload reached the REAL Files API (tests/vitest-config.test.ts).
    env: { GEMINI_API_KEY: '', GEMINI_OUTPUT_DIR: '', GEMINI_UPLOAD_DIR: '', GEMINI_REFERENCE_DIR: '', MCP_DATA_DIR: '' },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
    },
  },
});
