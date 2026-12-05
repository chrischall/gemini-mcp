import { join } from 'node:path';
import { defineServerBootSuite } from '@chrischall/mcp-utils/test';

// End-to-end boot guard. Spawns the REAL built artifacts — the .mcpb bundle
// from a directory with no node_modules, and the npm bin — and confirms they
// answer tools/list with no credentials (the deferred-config contract), exactly
// what an MCP host does at install time.
defineServerBootSuite({
  root: join(import.meta.dirname, '..'),
  // A floor, never the exact count: the PR is CI-tested merged with main.
  minTools: 4,
  mustInclude: ['gemini_list_models', 'gemini_get_result', 'gemini_video_generate', 'gemini_music_generate'],
  blankEnv: ['GEMINI_API_KEY'],
});
