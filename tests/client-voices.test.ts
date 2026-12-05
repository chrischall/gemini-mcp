import { describe, it, expect, afterEach } from 'vitest';
import { GeminiClient } from '../src/client.js';

/**
 * Custom voices — `POST/DELETE /v1beta/voices`. Probed live 2026-12-05
 * (docs/GEMINI-API.md "Custom voices"): design and remix verified end to end
 * (create → synthesize → delete); replication verified up to the consent
 * check, which rejected synthetic audio as designed.
 */

const ORIG_KEY = process.env.GEMINI_API_KEY;
afterEach(() => {
  if (ORIG_KEY === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = ORIG_KEY;
});

interface Call { url: string; method: string; body?: Record<string, any> }

function fake(respond: (c: Call) => { status?: number; body: unknown }): { fn: typeof fetch; calls: Call[] } {
  const calls: Call[] = [];
  const fn = (async (url: string, init: RequestInit = {}) => {
    const call: Call = { url, method: init.method ?? 'GET', body: init.body ? JSON.parse(init.body as string) : undefined };
    calls.push(call);
    const { status = 200, body } = respond(call);
    return {
      ok: status < 400, status, statusText: String(status),
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => body, text: async () => JSON.stringify(body),
    };
  }) as unknown as typeof fetch;
  return { fn, calls };
}

const client = (fn: typeof fetch) => { process.env.GEMINI_API_KEY = 'test-key'; return new GeminiClient({ fetchImpl: fn }); };

const PROMPTED = {
  id: 'voice_abc', model: 'models/gemini-3.8-flash-tts', type: 'prompted', display_name: 'Presenter',
  expire_time: '2027-12-05T13:40:57Z', prompted: { input: 'A brisk presenter.' },
  sample_audio: { mime_type: 'audio/wav', data: 'UklGRg==' },
  usage: { total_input_tokens: 217, total_output_tokens: 625, output_tokens_by_modality: [{ modality: 'audio', tokens: 625 }] },
};

describe('createVoice', () => {
  it('designs: POST /voices with store, type prompted, the description as prompted.input, and NO model', async () => {
    // Naming gemini-3.8-flash-lite-tts is refused ("does not support Prompted
    // Voice Design. Omit 'model'…"); the voice it makes still works on Lite.
    const f = fake(() => ({ body: PROMPTED }));
    await client(f.fn).createVoice({ kind: 'design', description: 'A brisk presenter.', displayName: 'Presenter', gender: 'female', languageCode: 'en-GB' });
    expect(f.calls[0].method).toBe('POST');
    expect(new URL(f.calls[0].url).pathname).toBe('/v1beta/voices');
    expect(f.calls[0].body).toEqual({
      store: true,
      voice: { type: 'prompted', display_name: 'Presenter', gender: 'female', language_code: 'en-GB', prompted: { input: 'A brisk presenter.' } },
    });
  });

  it('remixes: prompted.base_voice plus the edit as prompted.input', async () => {
    const f = fake(() => ({ body: { ...PROMPTED, prompted: { input: 'Softer.', base_voice: 'Puck' } } }));
    await client(f.fn).createVoice({ kind: 'remix', baseVoice: 'Puck', description: 'Softer.' });
    expect(f.calls[0].body).toEqual({ store: true, voice: { type: 'prompted', prompted: { base_voice: 'Puck', input: 'Softer.' } } });
  });

  it('clones: both recordings inline, store defaulting to true', async () => {
    const f = fake(() => ({ body: { id: 'voice_c', type: 'replicated', display_name: 'Me', expire_time: 'e' } }));
    await client(f.fn).createVoice({
      kind: 'clone', displayName: 'Me',
      source: { base64: 'U1JD', mimeType: 'audio/wav' }, consent: { base64: 'Q09O', mimeType: 'audio/wav' },
    });
    expect(f.calls[0].body).toEqual({
      store: true,
      voice: {
        type: 'replicated', display_name: 'Me',
        replicated: { source_audio: { mime_type: 'audio/wav', data: 'U1JD' }, consent_audio: { mime_type: 'audio/wav', data: 'Q09O' } },
      },
    });
  });

  it('normalises a stored voice: id, preview sample, expiry, and usage priced as Flash TTS', async () => {
    const r = await client(fake(() => ({ body: PROMPTED })).fn).createVoice({ kind: 'design', description: 'x' });
    expect(r).toMatchObject({
      voiceId: 'voice_abc', type: 'prompted', displayName: 'Presenter', expireTime: '2027-12-05T13:40:57Z',
      sample: { base64: 'UklGRg==', mimeType: 'audio/wav' }, model: 'gemini-3.8-flash-tts',
    });
    expect(r.usage?.audio_tokens).toBe(625);
  });

  it('always stores a clone: the unstored voicekey is ~328KB, unusable through MCP', async () => {
    // Live 2026-12-05: store:false answered {key: "voicekey_…" (328,577 chars),
    // type, expire_time +7d}. That key is ~80k tokens of tool result, must be
    // pasted back into every speech call, and is base64 (/+=) — so the client
    // never asks for one; a stored clone is a short voice_… id.
    const f = fake(() => ({ body: { id: 'voice_c', type: 'replicated', expire_time: 'e' } }));
    const r = await client(f.fn).createVoice({
      kind: 'clone', source: { base64: 'A', mimeType: 'audio/wav' }, consent: { base64: 'B', mimeType: 'audio/wav' },
    });
    expect(f.calls[0].body?.store).toBe(true);
    expect(r).toMatchObject({ voiceId: 'voice_c', type: 'replicated' });
  });

  it('refuses to hand back a voicekey if one ever arrives instead of an id', async () => {
    const f = fake(() => ({ body: { type: 'replicated', key: 'voicekey_' + 'x'.repeat(1000) } }));
    await expect(client(f.fn).createVoice({
      kind: 'clone', source: { base64: 'A', mimeType: 'audio/wav' }, consent: { base64: 'B', mimeType: 'audio/wav' },
    })).rejects.toThrow(/no voice id/i);
  });

  it('explains the bare 500 a remix gets from a base_voice that does not exist', async () => {
    // Live 2026-12-05: base_voice "zzz-not-a-voice" -> 500 INTERNAL "Voice
    // synthesis service failed to process the request." — nothing names the
    // field, so the message must, without claiming more than was observed.
    const f = fake(() => ({ status: 500, body: { error: { code: 500, message: 'Voice synthesis service failed to process the request.', status: 'INTERNAL' } } }));
    const err = await client(f.fn).createVoice({ kind: 'remix', baseVoice: 'zzz', description: 'x' }).catch((e: Error) => e);
    expect(String((err as Error).message)).toMatch(/base_voice "zzz"/);
    expect(String((err as Error).message)).toMatch(/gemini_list_voices/);
  });
});

describe('deleteVoice', () => {
  it('DELETEs /voices/{id}', async () => {
    const f = fake(() => ({ body: {} }));
    await client(f.fn).deleteVoice('voice_abc');
    expect(f.calls[0].method).toBe('DELETE');
    expect(new URL(f.calls[0].url).pathname).toBe('/v1beta/voices/voice_abc');
  });

  it('refuses an id that is not a stored voice before any request', async () => {
    const f = fake(() => ({ body: {} }));
    await expect(client(f.fn).deleteVoice('../files/x')).rejects.toThrow(/voice_/);
    expect(f.calls).toHaveLength(0);
  });
});

describe('listVoices — custom voices and search', () => {
  it('passes search through and keeps type and expiry, which only custom voices carry', async () => {
    const f = fake(() => ({ body: { voices: [{ id: 'voice_abc', type: 'prompted', display_name: 'P', expire_time: '2027' }] } }));
    const r = await client(f.fn).listVoices({ search: 'lawyer', type: 'prompted', pageSize: 10 });
    expect(Object.fromEntries(new URL(f.calls[0].url).searchParams)).toEqual({ search: 'lawyer', type: 'prompted', pageSize: '10' });
    expect(r.voices[0]).toEqual({ id: 'voice_abc', type: 'prompted', display_name: 'P', expire_time: '2027' });
  });
});
