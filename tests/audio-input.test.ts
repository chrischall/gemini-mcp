import { describe, it, expect } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sniffAudioMime, decodeAudioBase64, readAudioPath } from '../src/audio-input.js';

const bytes = (s: string, pad = 16) => new Uint8Array([...Buffer.from(s, 'latin1'), ...new Array(pad).fill(0)]);

describe('sniffAudioMime', () => {
  it('identifies the formats a recording arrives in', () => {
    expect(sniffAudioMime(bytes('RIFF\0\0\0\0WAVE'))).toBe('audio/wav');
    expect(sniffAudioMime(bytes('ID3'))).toBe('audio/mp3');
    expect(sniffAudioMime(bytes('fLaC'))).toBe('audio/flac');
    expect(sniffAudioMime(bytes('OggS'))).toBe('audio/ogg');
    expect(sniffAudioMime(bytes('FORM\0\0\0\0AIFF'))).toBe('audio/aiff');
  });

  it('identifies an M4A — what Voice Memos records — as audio/mp4', () => {
    // A real Voice Memos header: size, "ftyp", brand "M4A ". Accepted by the
    // clone endpoint as audio/mp4 (live 2026-12-05).
    expect(sniffAudioMime(new Uint8Array([0, 0, 0, 0x1c, ...Buffer.from('ftypM4A ', 'latin1'), 0, 0, 0, 0]))).toBe('audio/mp4');
  });

  it('does not mistake a video MP4 for audio', () => {
    expect(sniffAudioMime(new Uint8Array([0, 0, 0, 0x20, ...Buffer.from('ftypisom', 'latin1'), 0, 0, 0, 0]))).toBeUndefined();
  });

  it('returns undefined for bytes it does not know', () => {
    expect(sniffAudioMime(bytes('\x89PNG'))).toBeUndefined();
  });
});

describe('readAudioPath / decodeAudioBase64', () => {
  it('reads a local .m4a', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gemini-audio-'));
    try {
      const p = join(dir, 'memo.m4a');
      writeFileSync(p, new Uint8Array([0, 0, 0, 0x1c, ...Buffer.from('ftypM4A ', 'latin1'), 0, 0, 0, 0]));
      const a = await readAudioPath(p);
      expect(a).toMatchObject({ mimeType: 'audio/mp4', path: p, size: 16 });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('takes the MIME from a data URI and sniffs raw base64', () => {
    expect(decodeAudioBase64('data:audio/wav;base64,AAAA').mimeType).toBe('audio/wav');
    expect(decodeAudioBase64(Buffer.from('ID3\0\0\0').toString('base64')).mimeType).toBe('audio/mp3');
    expect(() => decodeAudioBase64(Buffer.from('nope!!').toString('base64'))).toThrow(/data:audio/);
  });
});
