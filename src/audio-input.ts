import { fileBlob, McpToolError } from '@chrischall/mcp-utils';
import { base64ToBytes, bytesToBase64 } from './bytes.js';
import { explainOutsideUploadDir, resolveAudioPath, uploadRoots } from './images.js';
import type { InlineAudio } from './client.js';

/**
 * Recordings for a voice clone, read into inline `{ base64, mimeType }`.
 *
 * The replication API takes audio INLINE only — `source_audio.uri` is an
 * "Unknown parameter" (probed live 2026-12-05) — so unlike images there is no
 * Files API promotion. The docs ask for 10-30s of 24kHz mono WAV (~1.4MB);
 * the cap leaves room for stereo / 48kHz without letting a request body grow
 * past what one JSON POST should carry.
 */
export const AUDIO_MAX_BYTES = 15 * 1024 * 1024;

const EXT_MIME: Record<string, string> = {
  wav: 'audio/wav', mp3: 'audio/mp3', m4a: 'audio/mp4', flac: 'audio/flac', ogg: 'audio/ogg', aiff: 'audio/aiff', aif: 'audio/aiff', aac: 'audio/aac',
};

/** Identify audio from its first bytes; `undefined` when it is not audio we know. */
export function sniffAudioMime(b: Uint8Array): string | undefined {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') return 'audio/wav';
  if (b.length >= 3 && ascii(0, 3) === 'ID3') return 'audio/mp3';
  if (b.length >= 2 && b[0] === 0xff && (b[1]! & 0xe0) === 0xe0) return 'audio/mp3';
  if (b.length >= 4 && ascii(0, 4) === 'fLaC') return 'audio/flac';
  if (b.length >= 4 && ascii(0, 4) === 'OggS') return 'audio/ogg';
  if (b.length >= 12 && ascii(0, 4) === 'FORM' && /^AIF[FC]$/.test(ascii(8, 12))) return 'audio/aiff';
  // ISO-BMFF with an audio brand — what Voice Memos (Mac/iPhone) records.
  // Accepted by the clone endpoint as audio/mp4 (live 2026-12-05). Only the
  // M4A/M4B brands: `isom`/`mp42` are as likely to be video.
  if (b.length >= 12 && ascii(4, 8) === 'ftyp' && /^M4[AB] $/.test(ascii(8, 12))) return 'audio/mp4';
  return undefined;
}

function tooBig(bytes: number): never {
  throw new McpToolError(
    `Recording is ${(bytes / 1024 / 1024).toFixed(1)}MB; the limit is ${AUDIO_MAX_BYTES / 1024 / 1024}MB. ` +
      'A clone needs only 10-30s of speech — trim it (24kHz mono WAV is ~1.4MB for 30s).',
  );
}

/** A local recording, confined to GEMINI_UPLOAD_DIR when that is set. */
export async function readAudioPath(p: string): Promise<InlineAudio & { path: string; size: number }> {
  const path = resolveAudioPath(p);
  const roots = uploadRoots();
  const blob = await fileBlob(path, { label: 'Audio', maxBytes: AUDIO_MAX_BYTES, ...(roots ? { allowedRoots: roots } : {}) })
    .catch(explainOutsideUploadDir);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const ext = path.includes('.') ? path.slice(path.lastIndexOf('.') + 1).toLowerCase() : '';
  const mimeType = sniffAudioMime(bytes) ?? EXT_MIME[ext];
  if (!mimeType) throw new McpToolError(`${path} is not audio this server recognises (WAV, MP3, M4A, FLAC, OGG, AIFF, AAC).`);
  return { base64: bytesToBase64(bytes), mimeType, path, size: bytes.length };
}

/** Raw base64 or a `data:audio/…;base64,` URI. Raw input must be identifiable from its bytes. */
export function decodeAudioBase64(input: string): InlineAudio {
  const m = /^data:([^;,]+)(?:;[^,]*)?;base64,(.*)$/s.exec(input.trim());
  const base64 = (m ? m[2]! : input).replace(/\s+/g, '');
  let bytes: Uint8Array;
  try {
    bytes = base64ToBytes(base64);
  } catch {
    throw new McpToolError('data_base64 is not valid base64.');
  }
  if (bytes.length > AUDIO_MAX_BYTES) tooBig(bytes.length);
  const mimeType = (m?.[1]?.startsWith('audio/') ? m[1] : undefined) ?? sniffAudioMime(bytes);
  if (!mimeType) throw new McpToolError('Cannot tell what audio format data_base64 is — send it as a data:audio/wav;base64,… URI.');
  return { base64, mimeType };
}
