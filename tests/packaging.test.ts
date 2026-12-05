import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { checkPackaging, checkReleaseFiles } from '@chrischall/mcp-utils/test';

const root = join(import.meta.dirname, '..');

describe('packaging', () => {
  // manifest.json schema/keys/node floor, package.json#files, the plugin's
  // `mcpServers` (the key Claude Code reads — `mcp` is ignored) pointing at a
  // file that exists, .mcp.json, and server.json's schema + 100-char
  // description cap.
  it('passes the fleet packaging checks', () => {
    expect(checkPackaging({ root })).toEqual([]);
  });

  it('registers every version-bearing file with release-please', () => {
    expect(checkReleaseFiles({ root, versionFiles: ['src/version.ts'] })).toEqual([]);
  });
});
