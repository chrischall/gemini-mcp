/**
 * The generalist workhorse (Nano Banana 2.1) — overridable per-call and via
 * GEMINI_IMAGE_MODEL. Replaced gemini-3.1-flash-image (Nano Banana 2), which
 * Google deprecated 2026-10-06 with no shutdown date yet; 2.1 is also half the
 * per-image price ($0.0336 vs $0.067 at 1K). The premium gemini-3-pro-image
 * is a deliberate opt-in: it costs more and needs a funded account, so callers
 * reach for it via the `model` param when the task warrants it (see
 * MODEL_CHOICE_GUIDE).
 */
export const DEFAULT_IMAGE_MODEL = 'gemini-nano-banana-2.1';

/**
 * Default video model (omni, Interactions API) — overridable per-call.
 *
 * omni 1.2, GA 2026-11-05: clips up to 15s (1.1 stopped at 10s) and video
 * output at $12/1M instead of $17.50. Not a preference but a migration: since
 * 2026-12-03 Google serves every `gemini-omni-1.1-flash` request with 1.2 and
 * bills it at 1.2 rates, so naming 1.1 only mislabels the result.
 */
export const DEFAULT_VIDEO_MODEL = 'gemini-omni-1.2-flash';
/**
 * Default music model (Lyria clips, Interactions API) — 30s, MP3, the cheapest
 * of the three at $0.04 a song. `lyria-3.5` (minutes-long, vocals) and
 * `lyria-3-pro-preview` are the opt-ins at twice the price, so neither is the
 * default. All need a funded account.
 */
export const DEFAULT_MUSIC_MODEL = 'lyria-3-clip-preview';
/**
 * Text-to-speech models (Interactions API). Only the two GA 3.8 models: the
 * 3.1 preview and both 2.5 TTS models are scheduled to shut down 2026-12-18.
 * Flash-Lite is the default at $6/1M audio tokens (~$0.009 a minute); Flash
 * ($9/1M) covers more languages (130+ vs 100+). Both price-double 2027-01-01.
 */
export const SPEECH_MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'] as const;
export const DEFAULT_SPEECH_MODEL = 'gemini-3.8-flash-lite-tts';
/** The voice the speech docs lead with. Matching is case-insensitive upstream. */
export const DEFAULT_SPEECH_VOICE = 'Kore';

/** A trimmed image-model entry surfaced by `gemini_list_models`. */
export interface GeminiModel {
  /** Bare id without the `models/` prefix, e.g. `gemini-3-pro-image`. */
  id: string;
  displayName: string;
  description: string;
}

/** Raw model object shape from `GET /v1/models`. */
export interface RawModel {
  name?: string;
  displayName?: string;
  description?: string;
}

/** Per-call → env override → hardcoded default. Blank/whitespace counts as unset. */
export function resolveModel(perCall: string | undefined, envOverride: string | undefined): string {
  return perCall?.trim() || envOverride?.trim() || DEFAULT_IMAGE_MODEL;
}

/**
 * Keep only Gemini image-generation models (the Nano Banana family) and strip
 * the `models/` prefix. Excludes `imagen-*` — those contain the substring
 * "image" but use a different `:predict` API this server doesn't implement.
 * `nano-banana` is matched too: `gemini-nano-banana-2.1`, the default, has no
 * "image" in its id and would otherwise be invisible to gemini_list_models.
 */
export function filterImageModels(raw: RawModel[]): GeminiModel[] {
  return raw
    .filter((m) => /image|nano-banana/i.test(m.name ?? '') && !/imagen/i.test(m.name ?? ''))
    .map((m) => ({
      id: (m.name ?? '').replace(/^models\//, ''),
      displayName: m.displayName ?? '',
      description: m.description ?? '',
    }));
}
