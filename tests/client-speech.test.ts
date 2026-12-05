import { describe, it, expect, afterEach } from 'vitest';
import { GeminiClient, resolveTimeoutMs } from '../src/client.js';
import { DEFAULT_SPEECH_MODEL, DEFAULT_SPEECH_VOICE } from '../src/models.js';

/**
 * Speech (TTS) request shapes, probed live against a funded key 2026-12-05
 * (docs/GEMINI-API.md "Speech"). The Interactions endpoint, like music —
 * the only surface with per-turn `style` / `speaker` annotations and a
 * format lever that actually moves (`mime_type: audio/mp3` was honoured by
 * both 3.8 TTS models, unlike Lyria's).
 */

const ORIG_KEY = process.env.GEMINI_API_KEY;
const ORIG_TIMEOUT = process.env.GEMINI_TIMEOUT_MS;
afterEach(() => {
  if (ORIG_KEY === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = ORIG_KEY;
  if (ORIG_TIMEOUT === undefined) delete process.env.GEMINI_TIMEOUT_MS;
  else process.env.GEMINI_TIMEOUT_MS = ORIG_TIMEOUT;
});

interface Body {
  model?: string;
  input?: Array<{ type: string; content: Array<{ type: string; text: string; annotations?: Array<Record<string, string>> }> }>;
  response_format?: Record<string, unknown>;
  generation_config?: { speech_config?: { speakers: Array<{ speaker?: string; voice: string }> } };
  background?: boolean;
}

const MP3_STEP = { type: 'model_output', content: [{ type: 'audio', mime_type: 'audio/mp3; rate=44100; channels=1', data: 'TVAz' }] };
const USAGE = { total_input_tokens: 8, total_output_tokens: 59, output_tokens_by_modality: [{ modality: 'audio', tokens: 59 }] };

function capture(steps: unknown[] = [MP3_STEP]): { fn: typeof fetch; bodies: Body[]; urls: string[] } {
  const bodies: Body[] = [];
  const urls: string[] = [];
  const fn = (async (url: string, init: RequestInit = {}) => {
    urls.push(url);
    if (init.body) bodies.push(JSON.parse(init.body as string) as Body);
    const body = { id: 'v1_s', status: 'completed', steps, usage: USAGE };
    return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
  }) as unknown as typeof fetch;
  return { fn, bodies, urls };
}

function client(fn: typeof fetch): GeminiClient {
  process.env.GEMINI_API_KEY = 'test-key';
  return new GeminiClient({ fetchImpl: fn });
}

describe('generateSpeech', () => {
  it('defaults to Flash-Lite TTS and the Kore voice', () => {
    expect(DEFAULT_SPEECH_MODEL).toBe('gemini-3.8-flash-lite-tts');
    expect(DEFAULT_SPEECH_VOICE).toBe('Kore');
  });

  it('POSTs a single-speaker user_input to /interactions with style as speech_metadata', async () => {
    const cap = capture();
    await client(cap.fn).generateSpeech({ turns: [{ text: 'Hello there.', style: 'cheerful' }], format: 'mp3' });
    expect(cap.urls[0]).toMatch(/\/v1beta\/interactions$/);
    const b = cap.bodies[0];
    expect(b.model).toBe('gemini-3.8-flash-lite-tts');
    expect(b.input).toEqual([{ type: 'user_input', content: [
      { type: 'text', text: 'Hello there.', annotations: [{ type: 'speech_metadata', style: 'cheerful' }] },
    ] }]);
    // The single-speaker array form is normalised to speakers[0] upstream;
    // emitting the object form directly is the one shape for both cases.
    expect(b.generation_config?.speech_config).toEqual({ speakers: [{ voice: 'Kore' }] });
    expect(b.response_format).toEqual({ type: 'audio', mime_type: 'audio/mp3' });
  });

  it('sends no annotations at all on a plain single-speaker turn', async () => {
    const cap = capture();
    await client(cap.fn).generateSpeech({ turns: [{ text: 'Plain.' }], voice: 'en-gb-advisor-1', format: 'wav' });
    expect(cap.bodies[0].input![0].content[0]).toEqual({ type: 'text', text: 'Plain.' });
    expect(cap.bodies[0].generation_config?.speech_config).toEqual({ speakers: [{ voice: 'en-gb-advisor-1' }] });
    expect(cap.bodies[0].response_format).toEqual({ type: 'audio', mime_type: 'audio/wav' });
  });

  it('maps a dialogue to one annotated part per turn plus the speaker→voice table', async () => {
    const cap = capture();
    await client(cap.fn).generateSpeech({
      turns: [{ speaker: 'Joe', text: 'Ready?', style: 'excited' }, { speaker: 'Jane', text: '<sigh> Fine.' }],
      speakers: [{ speaker: 'Joe', voice: 'Puck' }, { speaker: 'Jane', voice: 'Kore' }],
      format: 'mp3',
    });
    const b = cap.bodies[0];
    expect(b.input![0].content).toEqual([
      { type: 'text', text: 'Ready?', annotations: [{ type: 'speech_metadata', speaker: 'Joe', style: 'excited' }] },
      { type: 'text', text: '<sigh> Fine.', annotations: [{ type: 'speech_metadata', speaker: 'Jane' }] },
    ]);
    expect(b.generation_config?.speech_config).toEqual({ speakers: [{ speaker: 'Joe', voice: 'Puck' }, { speaker: 'Jane', voice: 'Kore' }] });
  });

  it('never backgrounds or chains: a call finishes in seconds and has no second turn', async () => {
    const cap = capture();
    await client(cap.fn).generateSpeech({ turns: [{ text: 'x' }], format: 'mp3' });
    expect(cap.bodies[0]).not.toHaveProperty('background');
    expect(cap.bodies[0]).not.toHaveProperty('previous_interaction_id');
  });

  it('normalises the parameterised MP3 mime to audio/mpeg, so files and inline blocks agree', async () => {
    const r = await client(capture().fn).generateSpeech({ turns: [{ text: 'x' }], format: 'mp3' });
    expect(r.audios).toEqual([{ base64: 'TVAz', mimeType: 'audio/mpeg' }]);
    expect(r.id).toBe('v1_s');
    expect(r.usage?.audio_tokens).toBe(59);
  });

  it('throws an actionable error when no audio comes back', async () => {
    const empty = capture([{ type: 'model_output', content: [] }]);
    await expect(client(empty.fn).generateSpeech({ turns: [{ text: 'x' }], format: 'mp3' })).rejects.toThrow(/no audio/i);
  });
});

describe('speech timeout', () => {
  it('defaults to 180s: the longest output (~655s of audio) measured ~8x realtime, past the 60s default', () => {
    delete process.env.GEMINI_TIMEOUT_MS;
    expect(resolveTimeoutMs(undefined, undefined, 180_000)).toBe(180_000);
    // Per-call and env still win, as everywhere else.
    expect(resolveTimeoutMs(5_000, undefined, 180_000)).toBe(5_000);
    process.env.GEMINI_TIMEOUT_MS = '7000';
    expect(resolveTimeoutMs(undefined, undefined, 180_000)).toBe(7_000);
  });
});

describe('listVoices', () => {
  it('GETs /voices with the filters in the API\'s query names and projects each voice', async () => {
    const urls: string[] = [];
    const fn = (async (url: string) => {
      urls.push(url);
      const body = {
        voices: [{
          id: 'en-gb-advisor-1', type: 'prebuilt', display_name: 'Advisor', language_code: 'en-GB', region_code: 'GB',
          accent: 'RP', persona: 'Lawyer', context: 'x', gender: 'female', pitch: 'medium', description: 'Professional yet approachable.',
        }],
        next_page_token: 'tok2',
      };
      return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
    }) as unknown as typeof fetch;
    const r = await client(fn).listVoices({ languageCode: 'en-GB', gender: 'female', pageSize: 20, pageToken: 'tok1' });
    const u = new URL(urls[0]);
    expect(u.pathname).toBe('/v1beta/voices');
    expect(Object.fromEntries(u.searchParams)).toEqual({ languageCode: 'en-GB', gender: 'female', pageSize: '20', pageToken: 'tok1' });
    expect(r).toEqual({
      voices: [{ id: 'en-gb-advisor-1', display_name: 'Advisor', language_code: 'en-GB', gender: 'female', pitch: 'medium', persona: 'Lawyer', accent: 'RP', description: 'Professional yet approachable.' }],
      next_page_token: 'tok2',
    });
  });

  it('omits unset filters and the page token when there is no next page', async () => {
    const urls: string[] = [];
    const fn = (async (url: string) => {
      urls.push(url);
      const body = { voices: [] };
      return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
    }) as unknown as typeof fetch;
    const r = await client(fn).listVoices({ pageSize: 50 });
    expect(Object.fromEntries(new URL(urls[0]).searchParams)).toEqual({ pageSize: '50' });
    expect(r).toEqual({ voices: [] });
  });
});
