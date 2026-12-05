import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import { createTestHarness, parseToolResult } from '@chrischall/mcp-utils/test';
import { registerSpeechTools } from '../../src/tools/speech.js';
import { client } from '../../src/client.js';

const MP3 = 'SUQzBAAAAAAAI1RTU0UAAAAPAAAD';
const WAV = 'UklGRiQAAABXQVZFZm10IBAAAAABAAEAwF0AAIC7AAACABAAZGF0YQAAAAA=';

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'gemini-speech-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); vi.restoreAllMocks(); client.session.reset(); });

const ok = (mimeType = 'audio/mpeg', base64 = MP3) => ({
  id: 'sp1', audios: [{ base64, mimeType }],
  usage: { input_tokens: 8, output_tokens: 59, total_tokens: 67, audio_tokens: 59 },
});

describe('gemini_speech_generate', () => {
  it('speaks text with a voice and style, writes an MP3, and reports length and cost', async () => {
    const spy = vi.spyOn(client, 'generateSpeech').mockResolvedValue(ok());
    const h = await createTestHarness((srv) => registerSpeechTools(srv, client));
    const res = await h.callTool('gemini_speech_generate', { text: 'Hello there.', style: 'warm', voice: 'Puck', output_dir: dir });
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({
      turns: [{ text: 'Hello there.', style: 'warm' }], voice: 'Puck', format: 'mp3',
    }));
    const data = parseToolResult<{ audios: string[]; interaction_id: string; model: string; voice: string; format: string; duration_seconds: number; cost_estimate?: { usd: number } }>(res);
    expect(basename(data.audios[0])).toMatch(/^hello-there.*\.mp3$/);
    expect(existsSync(data.audios[0])).toBe(true);
    expect(data).toMatchObject({ interaction_id: 'sp1', model: 'gemini-3.8-flash-lite-tts', voice: 'Puck', format: 'mp3' });
    // 25 audio tokens = 1 second (verified live: 4,859 tokens -> 194.4s).
    expect(data.duration_seconds).toBeCloseTo(2.36, 2);
    expect(data.cost_estimate?.usd).toBeGreaterThan(0);
    await h.close();
  });

  it('defaults the voice to Kore and the format to mp3', async () => {
    const spy = vi.spyOn(client, 'generateSpeech').mockResolvedValue(ok());
    const h = await createTestHarness((srv) => registerSpeechTools(srv, client));
    await h.callTool('gemini_speech_generate', { text: 'x', output_dir: dir });
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ voice: 'Kore', format: 'mp3' }));
    await h.close();
  });

  it('writes a .wav when format: wav', async () => {
    vi.spyOn(client, 'generateSpeech').mockResolvedValue(ok('audio/wav', WAV));
    const h = await createTestHarness((srv) => registerSpeechTools(srv, client));
    const res = await h.callTool('gemini_speech_generate', { text: 'x', format: 'wav', output_dir: dir });
    expect(basename(parseToolResult<{ audios: string[] }>(res).audios[0])).toMatch(/\.wav$/);
    await h.close();
  });

  it('returns an inline audio block when inline: true', async () => {
    vi.spyOn(client, 'generateSpeech').mockResolvedValue(ok());
    const h = await createTestHarness((srv) => registerSpeechTools(srv, client));
    const res = await h.callTool('gemini_speech_generate', { text: 'x', inline: true });
    const block = res.content.find((c: { type: string }) => c.type === 'audio') as { mimeType: string } | undefined;
    expect(block?.mimeType).toBe('audio/mpeg');
    await h.close();
  });

  it('passes a two-speaker dialogue through and echoes the cast', async () => {
    const spy = vi.spyOn(client, 'generateSpeech').mockResolvedValue(ok());
    const h = await createTestHarness((srv) => registerSpeechTools(srv, client));
    const turns = [{ speaker: 'Joe', text: 'Ready?', style: 'excited' }, { speaker: 'Jane', text: 'Fine.' }];
    const speakers = [{ speaker: 'Joe', voice: 'Puck' }, { speaker: 'Jane', voice: 'Kore' }];
    const res = await h.callTool('gemini_speech_generate', { turns, speakers, output_dir: dir });
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ turns, speakers }));
    expect(spy.mock.calls[0][0].voice).toBeUndefined();
    expect(parseToolResult<{ speakers: unknown }>(res).speakers).toEqual(speakers);
    await h.close();
  });

  describe('refuses malformed requests before anything is billed', () => {
    const bad: Array<[string, Record<string, unknown>]> = [
      ['neither text nor turns', {}],
      ['both text and turns', { text: 'a', turns: [{ speaker: 'A', text: 'b' }], speakers: [{ speaker: 'A', voice: 'Kore' }] }],
      ['turns without speakers', { turns: [{ speaker: 'A', text: 'b' }] }],
      ['a turn whose speaker has no voice', { turns: [{ speaker: 'A', text: 'b' }, { speaker: 'B', text: 'c' }], speakers: [{ speaker: 'A', voice: 'Kore' }] }],
      ['a turn with no speaker', { turns: [{ text: 'b' }], speakers: [{ speaker: 'A', voice: 'Kore' }] }],
      ['more than two speakers', { turns: [{ speaker: 'A', text: 'b' }], speakers: [{ speaker: 'A', voice: 'Kore' }, { speaker: 'B', voice: 'Puck' }, { speaker: 'C', voice: 'Charon' }] }],
      ['a speaker listed twice', { turns: [{ speaker: 'A', text: 'b' }], speakers: [{ speaker: 'A', voice: 'Kore' }, { speaker: 'A', voice: 'Puck' }] }],
      ['voice alongside a dialogue', { voice: 'Kore', turns: [{ speaker: 'A', text: 'b' }], speakers: [{ speaker: 'A', voice: 'Kore' }] }],
      ['style alongside a dialogue', { style: 'calm', turns: [{ speaker: 'A', text: 'b' }], speakers: [{ speaker: 'A', voice: 'Kore' }] }],
      ['speakers alongside text', { text: 'a', speakers: [{ speaker: 'A', voice: 'Kore' }] }],
      ['a voice id that could escape its field', { text: 'a', voice: 'Kore/../x' }],
      ['a model outside the TTS pair', { text: 'a', model: 'gemini-2.5-flash-preview-tts' }],
    ];
    for (const [label, args] of bad) {
      it(label, async () => {
        const spy = vi.spyOn(client, 'generateSpeech');
        const h = await createTestHarness((srv) => registerSpeechTools(srv, client));
        const res = await h.callTool('gemini_speech_generate', { ...args, output_dir: dir });
        expect(res.isError).toBe(true);
        expect(spy).not.toHaveBeenCalled();
        await h.close();
      });
    }
  });

  it('does not merge in-flight calls that differ only in voice or format', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => { release = r; });
    const spy = vi.spyOn(client, 'generateSpeech').mockImplementation(async () => { await gate; return ok(); });
    const h = await createTestHarness((srv) => registerSpeechTools(srv, client));
    const calls = [
      h.callTool('gemini_speech_generate', { text: 'same', voice: 'Kore', output_dir: dir }),
      h.callTool('gemini_speech_generate', { text: 'same', voice: 'Puck', output_dir: dir }),
      h.callTool('gemini_speech_generate', { text: 'same', voice: 'Kore', format: 'wav', output_dir: dir }),
    ];
    await new Promise((r) => setTimeout(r, 20));
    release();
    await Promise.all(calls);
    expect(spy).toHaveBeenCalledTimes(3);
    await h.close();
  });
});

describe('gemini_list_voices', () => {
  it('maps the filters onto listVoices and returns the page', async () => {
    const page = { voices: [{ id: 'kore', display_name: 'Kore', language_code: 'en-US', gender: 'female' }], next_page_token: 'n' };
    const spy = vi.spyOn(client, 'listVoices').mockResolvedValue(page);
    const h = await createTestHarness((srv) => registerSpeechTools(srv, client));
    const res = await h.callTool('gemini_list_voices', { language_code: 'en-US', region_code: 'US', gender: 'female', type: 'prebuilt', page_token: 'p' });
    expect(spy).toHaveBeenCalledWith({ languageCode: 'en-US', regionCode: 'US', gender: 'female', type: 'prebuilt', pageSize: 50, pageToken: 'p' });
    expect(parseToolResult(res)).toEqual(page);
    await h.close();
  });

  it('caps page_size, since the full catalogue is ~880KB', async () => {
    const spy = vi.spyOn(client, 'listVoices');
    const h = await createTestHarness((srv) => registerSpeechTools(srv, client));
    const res = await h.callTool('gemini_list_voices', { page_size: 500 });
    expect(res.isError).toBe(true);
    expect(spy).not.toHaveBeenCalled();
    await h.close();
  });
});
