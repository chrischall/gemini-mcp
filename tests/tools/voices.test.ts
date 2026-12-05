import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import { createTestHarness, parseToolResult } from '@chrischall/mcp-utils/test';
import { registerVoiceTools } from '../../src/tools/voices.js';
import { client } from '../../src/client.js';
import { phaseOne, callConfirmed } from '../confirm-helpers.js';

const WAV_B64 = 'UklGRiQAAABXQVZFZm10IBAAAAABAAEAwF0AAIC7AAACABAAZGF0YQAAAAA=';

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'gemini-voices-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); vi.restoreAllMocks(); client.session.reset(); });

const designed = {
  voiceId: 'voice_abc', type: 'prompted', displayName: 'Presenter', expireTime: '2027-12-05T00:00:00Z',
  model: 'gemini-3.8-flash-tts', sample: { base64: WAV_B64, mimeType: 'audio/wav' },
  usage: { input_tokens: 217, output_tokens: 625, total_tokens: 842, audio_tokens: 625 },
};

async function harness() { return createTestHarness((srv) => registerVoiceTools(srv, client)); }

describe('gemini_create_voice', () => {
  it('previews first and creates nothing until confirmed', async () => {
    const spy = vi.spyOn(client, 'createVoice').mockResolvedValue(designed);
    const h = await harness();
    const first = await phaseOne(h, 'gemini_create_voice', { kind: 'design', description: 'A brisk presenter.', output_dir: dir });
    expect(first.preview).toMatchObject({ method: 'POST', path: '/v1beta/voices' });
    expect(spy).not.toHaveBeenCalled();
    await h.close();
  });

  it('designs a voice, writes its preview sample, and says how to use it', async () => {
    const spy = vi.spyOn(client, 'createVoice').mockResolvedValue(designed);
    const h = await harness();
    const res = await callConfirmed(h, 'gemini_create_voice', {
      kind: 'design', description: 'A brisk presenter.', display_name: 'Presenter', gender: 'female', language_code: 'en-GB', output_dir: dir,
    });
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'design', description: 'A brisk presenter.', displayName: 'Presenter', gender: 'female', languageCode: 'en-GB',
    }));
    const data = parseToolResult<{ voice_id: string; expire_time: string; audios: string[]; hint: string; cost_estimate?: { usd: number } }>(res);
    expect(data.voice_id).toBe('voice_abc');
    expect(data.expire_time).toBe('2027-12-05T00:00:00Z');
    expect(basename(data.audios[0])).toMatch(/^voice-presenter-sample.*\.wav$/);
    expect(existsSync(data.audios[0])).toBe(true);
    expect(data.hint).toMatch(/voice: "voice_abc"/);
    expect(data.cost_estimate?.usd).toBeGreaterThan(0);
    await h.close();
  });

  it('remixes from a base voice', async () => {
    const spy = vi.spyOn(client, 'createVoice').mockResolvedValue({ ...designed, voiceId: 'voice_r' });
    const h = await harness();
    await callConfirmed(h, 'gemini_create_voice', { kind: 'remix', base_voice: 'Puck', description: 'Softer.', output_dir: dir });
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ kind: 'remix', baseVoice: 'Puck', description: 'Softer.' }));
    await h.close();
  });

  it('clones from two local recordings, listing both files in the confirmation preview', async () => {
    const src = join(dir, 'me.wav');
    const consent = join(dir, 'consent.wav');
    writeFileSync(src, Buffer.from(WAV_B64, 'base64'));
    writeFileSync(consent, Buffer.from(WAV_B64, 'base64'));
    const spy = vi.spyOn(client, 'createVoice').mockResolvedValue({ voiceId: 'voice_c', type: 'replicated', displayName: 'Me', expireTime: 'e' });
    const h = await harness();
    const args = { kind: 'clone', display_name: 'Me', source_audio: { path: src }, consent_audio: { path: consent }, output_dir: dir };
    const first = await phaseOne(h, 'gemini_create_voice', args);
    expect(JSON.stringify(first.preview)).toContain('me.wav');
    expect(JSON.stringify(first.preview)).toContain('consent.wav');
    const res = await h.callTool('gemini_create_voice', { ...args, confirmToken: first.confirmToken });
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'clone', displayName: 'Me',
      source: { base64: WAV_B64, mimeType: 'audio/wav' }, consent: { base64: WAV_B64, mimeType: 'audio/wav' },
    }));
    const data = parseToolResult<{ voice_id: string; audios?: string[] }>(res);
    expect(data.voice_id).toBe('voice_c');
    expect(data.audios).toBeUndefined(); // replicated voices carry no sample
    await h.close();
  });

  it('accepts base64 recordings, and offers no unstored clone', async () => {
    const spy = vi.spyOn(client, 'createVoice').mockResolvedValue({ voiceId: 'voice_c', type: 'replicated', expireTime: 'e' });
    const h = await harness();
    await callConfirmed(h, 'gemini_create_voice', {
      kind: 'clone', source_audio: { data_base64: WAV_B64 }, consent_audio: { data_base64: `data:audio/wav;base64,${WAV_B64}` },
    });
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({
      source: { base64: WAV_B64, mimeType: 'audio/wav' }, consent: { base64: WAV_B64, mimeType: 'audio/wav' },
    }));
    expect(spy.mock.calls[0][0]).not.toHaveProperty('store');
    const { tools } = await h.client.listTools();
    const props = (tools.find((t) => t.name === 'gemini_create_voice')!.inputSchema as { properties: Record<string, unknown> }).properties;
    expect(props).not.toHaveProperty('store');
    await h.close();
  });

  describe('refuses a request that does not fit its kind, before anything is sent', () => {
    const audio = { data_base64: WAV_B64 };
    const bad: Array<[string, Record<string, unknown>]> = [
      ['design without a description', { kind: 'design' }],
      ['design with a base_voice', { kind: 'design', description: 'x', base_voice: 'Puck' }],
      ['design with recordings', { kind: 'design', description: 'x', source_audio: audio }],
      ['remix without a base_voice', { kind: 'remix', description: 'x' }],
      ['remix without a description', { kind: 'remix', base_voice: 'Puck' }],
      ['remix with gender', { kind: 'remix', base_voice: 'Puck', description: 'x', gender: 'male' }],
      ['clone without consent', { kind: 'clone', source_audio: audio }],
      ['clone with a description', { kind: 'clone', source_audio: audio, consent_audio: audio, description: 'x' }],
      ['a recording given two ways', { kind: 'clone', source_audio: { data_base64: WAV_B64, path: '/x.wav' }, consent_audio: audio }],
      ['a recording given no way', { kind: 'clone', source_audio: {}, consent_audio: audio }],
    ];
    for (const [label, args] of bad) {
      it(label, async () => {
        const spy = vi.spyOn(client, 'createVoice');
        const h = await harness();
        const res = await h.callTool('gemini_create_voice', args);
        expect(res.isError).toBe(true);
        expect(spy).not.toHaveBeenCalled();
        await h.close();
      });
    }
  });
});

describe('gemini_delete_voice', () => {
  it('previews first, then deletes exactly once', async () => {
    const spy = vi.spyOn(client, 'deleteVoice').mockResolvedValue(undefined);
    const h = await harness();
    const first = await phaseOne(h, 'gemini_delete_voice', { voice_id: 'voice_abc' });
    expect(first.preview).toMatchObject({ method: 'DELETE', path: '/v1beta/voices/voice_abc' });
    expect(spy).not.toHaveBeenCalled();
    const res = await h.callTool('gemini_delete_voice', { voice_id: 'voice_abc', confirmToken: first.confirmToken });
    expect(spy).toHaveBeenCalledOnce();
    expect(parseToolResult<{ deleted: string }>(res).deleted).toBe('voice_abc');
    await h.close();
  });

  it('only takes a stored voice id', async () => {
    const spy = vi.spyOn(client, 'deleteVoice');
    const h = await harness();
    for (const voice_id of ['Puck', 'voicekey_1', 'voice_../x']) {
      expect((await h.callTool('gemini_delete_voice', { voice_id })).isError).toBe(true);
    }
    expect(spy).not.toHaveBeenCalled();
    await h.close();
  });
});
