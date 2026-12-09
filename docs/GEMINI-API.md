# Gemini image API — verified request/response shapes

Captured 2026-06-07 against a **paid-tier** key via real `curl` calls. No secrets
in this file or the fixtures (a models list and a redacted 1×1 image).

## Endpoint & auth

- **Base URL:** `https://generativelanguage.googleapis.com/v1beta`
  (⚠️ `/v1` does NOT expose `gemini-3-pro-image` — must use `v1beta`.)
- **Generate:** `POST /v1beta/models/{model}:generateContent`
- **List:** `GET /v1beta/models?pageSize=200`
- **Auth header:** `x-goog-api-key: $GEMINI_API_KEY` (not `Authorization: Bearer`).
- **Content-Type:** `application/json`.

## Models (generateContent image models on v1beta)

| id | notes |
|---|---|
| `gemini-3-pro-image` | Nano Banana Pro. Paid tier only. Returns JPEG. Deliberate opt-in — NOT the default (see `src/models.ts`). |
| `gemini-3-pro-image-preview` | preview alias of the above |
| `gemini-nano-banana-2.1` | Nano Banana 2.1 (GA 2026-10-06). **The server's default** (`DEFAULT_IMAGE_MODEL`). No `image` in the id — `filterImageModels` matches `nano-banana` too. Docs list 1K/2K/4K only (no `512`). ✅ Verified live through this server 2026-12-08: edit with `images_file_uris`, and interact. Returns JPEG. |
| `gemini-nano-banana-3` | Nano Banana 3 (GA 2026-12-08, paid tier only). Opt-in per call — NOT the default. Same rates as 2.1 and the **only model with 8K**; **refuses `512`**. Returns JPEG. ✅ Verified live 2026-12-08 — see "Nano Banana 3" below. |
| `gemini-3.1-flash-image` | Nano Banana 2. ⚠️ Deprecated 2026-10-06, no shutdown date; replacement `gemini-nano-banana-2.1`. Was the default until then. |
| `gemini-2.5-flash-image` | fast/cheap. ⚠️ Shutdown 2027-03-15 per the deprecations page (read 2026-10-14; replacement: `gemini-3.1-flash-lite-image`). |
| `nano-banana-pro-preview` | alias of gemini-3-pro-image |

**Model currency check (2026-12-08, `GET /v1beta/models` against a funded key,
cross-read with the changelog and the model card).** New: **`gemini-nano-banana-3`**
(Nano Banana 3, GA 2026-12-08). Every other media model is unchanged; the other
ids this server does not mention are text, live, embedding or transcription
models.

### Nano Banana 3 (verified live 2026-12-08)

- **Sizes:** an invalid `imageSize` answers, at no cost, `Supported values are: 1K,
  2K, 4K, 8K, or '<width>x<height>' with positive integer dimensions.` So `512` is
  a 400 here — `assertImageSizeFits` refuses it before sending — and 8K is new.
  Custom `<width>x<height>` is not exposed yet.
- **Aspect ratios:** the same 14 as 2.1 (`1:1 1:4 1:8 2:3 3:2 3:4 4:1 4:3 4:5 5:4 8:1
  9:16 16:9 21:9`), from the same free enum probe.
- **Output:** JPEG. 1K 16:9 = 1344x756 in ~7s. **8K 1:1 = 8192x8192, a 38 MB JPEG
  (57 MB of base64 in the response), in 37s** — hence 8K shares the 4K 120s
  timeout, and `inline: true` at 8K is a very large tool result.
- **Tokens:** 1K = 1,120 image tokens, 8K = 11,340 — exactly the model card's
  figures, so 8K is $0.3402.
- **Thinking is always on and billed:** `thinking_level` minimal / medium (the
  default) / high. At 1K: minimal 231, medium 543-773 thought tokens; 8K 1,586.
  At $7.50/1M that is $0.002-0.012 per image on top of the image price.
- **Thinking sits outside the output count in BOTH APIs:** generateContent's
  `thoughtsTokenCount` is not in `candidatesTokenCount` (29 + 1120 + 543 = 1692
  total), and the Interactions `total_thought_tokens` is not in
  `total_output_tokens` (11 + 1120 + 749 = 1880). Until this pass `readUsage`
  never read `thoughtsTokenCount` and `estimateCost` priced neither, so every
  thinking model's estimate left the thinking out. It is now priced at the
  text-output rate (Google bills output "including thinking tokens").
- **Interactions:** works with `response_format: {type: image, image_size}`; the
  steps are `thought` then `model_output`.

### Nano Banana 3 features — request shapes (verified live 2026-12-08)

Google documents these for the Interactions API. Each one below was run once at
1K or 2K. **What the tools send** (each run live through the tools 2026-12-08):

| Option | Tools | Sent as |
|---|---|---|
| `background: transparent \| opaque` | generate, edit, set, interact | generateContent `imageConfig.background: TRANSPARENT/OPAQUE`; Interactions `response_format.background`, switching `mime_type` to `image/png` for transparent |
| `image_size: "<W>x<H>"` | generate, edit, set | generateContent `imageConfig.imageSize`. **Interactions refuses any custom size** (`Supported values: '512', '1K', '2K', '4K', '8K'`), so `gemini_interact` keeps the enum |
| `svg: true` | generate, edit | `imageConfig.task: SVG_LAYERING`. The response is two image parts, `image/svg+xml` and a PNG preview; both are written under one name. Refused with `inline` (an SVG is not an image block). Took 29-59s live, so it carries `timeout_risk` and a 300s upstream default |
| `upscale: true` | edit | `imageConfig.task: UPSCALE` with NO text part. 2K by default, else 4K/8K; refuses a prompt, an aspect ratio, `svg` or `mask`. Through generateContent the result came back JPEG (2688x1512 from a 1344x756 input) and `usageMetadata` reported no input tokens at all |
| `mask: {path \| data_base64}` | edit, interact | generateContent part `image_metadata.reference_type: BASE_IMAGE` on the first input plus `MASK` on the mask; Interactions `annotations: [{type: image_metadata, reference_type: base_image \| mask}]`. PNG only, refused otherwise; a local path is confirm-gated like `images` |
| Layers / segmentation | edit, interact (prompt only) | No field: ask for them in the prompt. generateContent returned all 3 layers in ONE response (layer 0 JPEG, the cut-outs RGBA PNG), so generate/edit now keep EVERY image a call returns (`-1`, `-2`, …). They used to keep only `images[0]` |

Every option is **refused on other models** before anything is sent. Nano
Banana 2.1 answered transparency with a free 400 ("Transparent image generation
is not supported by this model"), and its size list is `1K, 2K, 4K, 512, 512P,
512PX`: no 8K, no custom sizes, and, contrary to Google's model docs, it does
accept `512`.

The raw probes:

| Feature | Request | Result |
|---|---|---|
| Transparent background | `response_format: {type:"image", background:"transparent", mime_type:"image/png"}` (`auto` default, `opaque`) | RGBA PNG, 1024x1024, 7s. **generateContent works too:** `imageConfig.background: "TRANSPARENT"` gave the same RGBA PNG. `transparent` + `image/jpeg` → free 400 `Transparent image generation requires output MIME type 'image/png'.` |
| Object segmentation | input image + "Segment the banana…", `background:"transparent"`, PNG | One RGBA PNG at the input's size (1344x756), the object cut out, 9s |
| Layer decomposition | input image + a prompt naming each layer ("Decompose this image into 3 … layers: 0) … 1) … 2) …"), `generation_config.thinking_level:"high"`, PNG. No count field: the prompt sets it | 3 `model_output` image parts in z-order, 27s. Layer 0 is the background with the objects removed and inpainted (opaque); layers 1-2 are full-canvas RGBA. 3,360 image + 3,130 thought tokens |
| Upscale | `generation_config.image_config.task:"upscale"`, input image ONLY (no text), `response_format.image_size:"2K"` (no `aspect_ratio`) | 1344x756 → **2688x1512 PNG**, 14s, 1,680 image tokens, **0 thought**. `usage` reported **1 input token**, though the docs say each input bills 1,120 |
| Layered SVG | `generation_config: {image_config:{task:"svg_layering"}, thinking_level:"medium"}`, `response_modalities:["text","image"]`, `response_format` with `aspect_ratio` + `image_size` | Two image parts: `image/svg+xml` (2.9 MB: real `<text>` for the title and date, `<g>` groups, 2 embedded rasters, and **`@import`s of Google Fonts**, so it is not self-contained) plus a 900x1200 PNG preview. 45s. Steps included `processing_call`/`processing_result` (internal code execution). 4,030 output (2,240 image) + 3,752 thought tokens, ≈ $0.10 |
| Hard-mask edit | base image + mask as two image parts, each with `annotations:[{type:"image_metadata", reference_type:"base_image" \| "mask"}]`, then the text. Mask: PNG, same size, white = editable | Only the masked third changed (the sign → a surfboard); everything else was pixel-stable. 12.8s; input 2,260 tokens (two images) |
| Custom size | generateContent `imageConfig.imageSize: "1024x512"` | A 1024x512 JPEG, still billed as 1,120 image tokens (the 1K tier), plus 1,390 thought tokens |

Docs-only constraints: upscale to 8K needs a 2K input; layers, SVG and
4K/8K upscales want a 300s timeout; SVG is single-turn.

**Model currency check (2026-10-14, docs only — changelog/deprecations/pricing pages, NO live call).**
`gemini-3.1-flash-image` was deprecated 2026-10-06 (no shutdown date) in favour of
`gemini-nano-banana-2.1`, now the default. Omni and Lyria defaults unchanged;
`lyria-3-pro-preview` lists `lyria-3.5` as its replacement (no shutdown date).

**Model currency check (2026-12-05, `GET /v1beta/models` against a funded key,
cross-read with the changelog).** `gemini-omni-1.2-flash` went GA 2026-11-05
(3-15s clips, video output $12/1M vs $17.50) and **since 2026-12-03 every
`gemini-omni-1.1-flash` request is served by 1.2 and billed at 1.2 rates** — so
`DEFAULT_VIDEO_MODEL` moved to 1.2 and 1.1 now prices at the 1.2 rate. See
"omni 1.2 and `duration`" below. Images and Lyria unchanged: `gemini-nano-banana-2.1`
is still the newest image model, and no Lyria entry has a GA or shutdown date
beyond `lyria-3.5`. Gemini 4 (Argon/Carbon/Hydrogen/Neon) is text-out — Carbon's
model page lists image generation as unsupported. New and not yet used:
`gemini-3.8-flash-tts` / `gemini-3.8-flash-lite-tts` (GA 2026-09-22) and the
`/v1beta/voices` endpoint.

**Model currency check (2026-09-09, `GET /v1beta/models` against a funded key,
cross-read with the changelog/deprecations pages).** ⚠️ **`gemini-omni-flash-preview`
shuts down 2026-09-30** — it was this server's `DEFAULT_VIDEO_MODEL` until this
pass, and is now `gemini-omni-1.1-flash` (GA 2026-08-27, same rates). Everything
else the server defaults to or recommends is alive with no announced shutdown
(`gemini-3.1-flash-image`, `gemini-3-pro-image`, `lyria-3-clip-preview`,
`lyria-3-pro-preview`). New and now reachable: `lyria-3.5` (2026-09-03).
The earlier 2026-08-22 check said the same of everything then listed.
`imagen-4.0-*` shut down 2026-08-17 — already excluded by `filterImageModels`.
`gemini-3.1-flash-lite-image` (Nano Banana 2 Lite) went GA 2026-06-30 and shows
up in the filtered list automatically. `gemini-3.7-flash` went GA 2026-08-13 —
a text model, not our surface. Sampling params (`temperature`, `top_p`,
`top_k`) were deprecated across the latest models on 2026-07-21; this server
sends none of them.

⚠️ **Correction to the 2026-07-30 entry:** it claimed "the Files API gained
pre-signed-URL sources and a 100MB per-file limit on 2026-07-08". Both halves
are wrong. The current docs show no pre-signed-URL source at all, and the
limits are unchanged at **2 GB per file / 20 GB per project / 48h TTL** — the
100 MB figure is the *total request size* above which you must use the Files
API rather than inline bytes (50 MB for PDFs). Nothing about our upload caps
changes; the note itself was the error.

`imagen-4.0-*` also appear in the list but use a **different `:predict` API** — NOT
generateContent — so `filterImageModels` excludes anything matching `/imagen/i`.

**Billing:** image generation is **paid-only**. A free-tier key returns
`429 … generate_content_free_tier_requests, limit: 0` for every image model.

## Generate request (CONFIRMED — `imageConfig`, returns 200)

```jsonc
{
  "contents": [
    {
      "parts": [
        { "text": "<prompt>" },
        // 0..M input images (edit/compose/set). snake_case ACCEPTED on request:
        { "inline_data": { "mime_type": "image/jpeg", "data": "<BASE64>" } }
      ]
    }
  ],
  "generationConfig": {
    "responseModalities": ["IMAGE"],
    "imageConfig": { "aspectRatio": "1:1", "imageSize": "1K" }  // both optional
  }
}
```

- The aspect/size container is **`generationConfig.imageConfig`** (the
  `responseFormat.image` variant from the docs scrape was NOT needed; `imageConfig`
  returns 200).
- `aspectRatio` values: `1:1 2:3 3:2 3:4 4:3 4:5 5:4 9:16 16:9 21:9 1:4 4:1 1:8 8:1`.
- `imageSize` values: `1K 2K 4K` (`512` Flash-only).
- Request field casing: snake_case (`inline_data`/`mime_type`) is accepted; camelCase also works.

## Generate response (CONFIRMED — camelCase)

```jsonc
{
  "candidates": [
    {
      "content": {
        "role": "model",
        "parts": [
          {
            "inlineData": { "mimeType": "image/jpeg", "data": "<BASE64 IMAGE>" },
            "thoughtSignature": "<opaque, ignore>"   // Gemini-3 thinking; sibling key, ignore
          }
        ]
      },
      "finishReason": "STOP"
    }
  ],
  "modelVersion": "gemini-3-pro-image"
}
```

- Image bytes live at `candidates[*].content.parts[*].inlineData.data`
  (response is **camelCase**: `inlineData` / `mimeType` — no snake_case).
- `gemini-3-pro-image` returns **`image/jpeg`**.
- A part may carry `thoughtSignature` alongside `inlineData`; ignore it. The
  client reads both `inlineData`/`inline_data` and `mimeType`/`mime_type` defensively.

Both text→image and image+text→image (edit) were verified end-to-end (200, real
decodable JPEG written to disk).

## Additional generateContent knobs (verified 2026-06-08)

- **`imageConfig.imageSize: "512"`** (0.5K) — accepted on `gemini-3.1-flash-image`
  (Flash only; not Pro). 200 + image. Add to the size enum.
- **`generationConfig.thinkingConfig.thinkingLevel`** = `"minimal"` | `"high"`
  (plus `includeThoughts: bool`) — accepted on Flash (200 + image). Pro's headline
  "Thinking" feature uses the same field. Real quality/cost lever.
- **`responseModalities: ["TEXT","IMAGE"]`** — accepted; the model MAY return a
  `{text}` part alongside the `inlineData` part (common on Pro for captions/
  explanations; Flash often returns image only — verified: flash returned image,
  no text). Collect text parts and surface them; still require ≥1 image.
- SynthID watermark on ALL outputs.
- Composition cap: up to ~14 reference images (model-dependent: Pro 6 objects +
  5 characters; 3.1 Flash 10 objects + 4 characters).

### Google Search grounding (verified 2026-06-08)
Top-level `tools` array (sibling of `contents`/`generationConfig`):
```jsonc
{ "contents":[...], "generationConfig":{"responseModalities":["IMAGE"]},
  "tools":[{ "google_search": {} }] }   // 200 + image; grounds on live web data
```
Response adds `candidates[0].groundingMetadata`:
`{ webSearchQueries: string[], groundingChunks: [{ web: { uri, title } }], searchEntryPoint }`.
Surface `webSearchQueries` (queries) + `groundingChunks[].web` (sources: `{uri,title}`).

### Video-to-image (verified 2026-06-08)
A `contents[].parts` entry referencing a public YouTube URL (Flash models; verified
on `gemini-3.1-flash-image`):
```jsonc
{ "parts":[ {"text":"<prompt>"},
            {"file_data":{"file_uri":"https://www.youtube.com/watch?v=…","mime_type":"video/mp4"}} ] }
```
For **local (non-YouTube) video**, upload the bytes to the Files API first and use
the returned `files/…` URI — see the next section.

### Files API — local video upload (verified 2026-06-12)

Resumable upload protocol, captured live with `curl` against a real key (2s/5KB
test mp4). Three steps:

**1. Start** — `POST https://generativelanguage.googleapis.com/upload/v1beta/files`
(note the `/upload/v1beta` prefix — NOT under the normal `/v1beta` base):

```
x-goog-api-key: $GEMINI_API_KEY
X-Goog-Upload-Protocol: resumable
X-Goog-Upload-Command: start
X-Goog-Upload-Header-Content-Length: <total bytes>
X-Goog-Upload-Header-Content-Type: video/mp4
Content-Type: application/json

{"file": {"display_name": "<name>"}}
```

Response: `200` with an **empty body**; the upload session URL is in the
**`x-goog-upload-url` response header** (same host, `?upload_id=…&upload_protocol=resumable`).
Also returned: `x-goog-upload-status: active` and
`x-goog-upload-chunk-granularity: 8388608` (8 MiB — only matters for chunked
multi-request uploads; a single-shot `upload, finalize` of any size is fine).

**2. Upload + finalize** — `POST <x-goog-upload-url>` with the raw video bytes
as the body (no api-key header needed — the session URL is self-authorizing;
verified: finalize succeeded without it):

```
Content-Length: <total bytes>
X-Goog-Upload-Offset: 0
X-Goog-Upload-Command: upload, finalize
```

Response: `200`, `x-goog-upload-status: final`, body **wraps the File in `{file:}`**:

```jsonc
{
  "file": {
    "name": "files/3c04ao1lzudw",          // resource name: files/<id>
    "displayName": "gemini-8-test",
    "mimeType": "video/mp4",
    "sizeBytes": "5101",                    // string, not number
    "createTime": "2026-06-12T15:26:39Z",
    "expirationTime": "2026-06-14T15:26:39Z", // createTime + 48h TTL (verified)
    "sha256Hash": "<base64>",
    "uri": "https://generativelanguage.googleapis.com/v1beta/files/3c04ao1lzudw",
    "state": "PROCESSING",                  // videos start PROCESSING
    "source": "UPLOADED"
  }
}
```

**3. Poll until ACTIVE** — `GET /v1beta/files/<id>` (normal base URL,
`x-goog-api-key` header). ⚠️ The poll response is the File object **unwrapped**
(no `{file:}` wrapper — unlike finalize). For the tiny test clip, the first poll
~1s later was already `ACTIVE`, with `videoMetadata: { videoDuration: "2s" }`
added. Documented states: `PROCESSING` → `ACTIVE` | `FAILED` (a `FAILED` file
carries an `error` field).

**Using the file** (both verified live, 200 + image, `gemini-3.1-flash-image`):
- `generateContent`: `{"file_data":{"file_uri":"<file.uri>","mime_type":"video/mp4"}}`
  — same part shape as the YouTube path, with the `files/…` URI.
- Interactions: `{"type":"video","uri":"<file.uri>","mime_type":"video/mp4"}`.

**Limits (documented, not load-tested):** 2 GB max per file, 20 GB per project,
48h TTL (the TTL is verified above — `expirationTime` = `createTime` + 48h).
Supported video MIME types: `video/mp4`, `video/mpeg`, `video/mov`, `video/avi`,
`video/x-flv`, `video/mpg`, `video/webm`, `video/wmv`, `video/3gpp`.

## Interactions API — GA (verified 2026-06-08; re-verified GA 2026-07-06)

The multi-turn API. **Now generally available** (docs: "The Interactions API is
now generally available"); the beta-era "breaking changes (May 2026)" warning is
gone and Google's docs recommend it over `generateContent` for image work.

- **Endpoint:** `POST https://generativelanguage.googleapis.com/v1beta/interactions`
- **Headers:** `x-goog-api-key`, `content-type: application/json`.
  ⚠️ The beta-required **`Api-Revision: 2026-05-20`** header is **no longer
  needed** (verified live 2026-07-06: requests succeed both with and without it;
  the current docs no longer mention it). The client no longer sends it — don't
  re-add a pinned revision.
- **Request** (snake_case — NOT the generateContent shape):
  ```jsonc
  {
    "model": "gemini-3.1-flash-image",
    "input": [
      { "type": "text", "text": "<prompt>" },
      { "type": "image", "mime_type": "image/png", "data": "<BASE64>" } // 0..N inputs
    ],
    "response_format": {
      "type": "image",
      "mime_type": "image/jpeg",   // ⚠️ ONLY image/jpeg accepted (png 400s)
      "aspect_ratio": "1:1",
      "image_size": "1K"
    },
    "generation_config": { "thinking_level": "minimal" },   // optional
    "previous_interaction_id": "<prior .id>"                 // optional — multi-turn
  }
  ```
- **Response:** `{ id, status, model, object, created, updated, usage, steps: [...] }`.
  `usage` (verified live 2026-08-27) is snake_case and does NOT mirror
  `generateContent`'s field names:
  `{ total_tokens, total_input_tokens, total_output_tokens,
  input_tokens_by_modality: [{modality:"text", tokens}],
  output_tokens_by_modality: [{modality:"image", tokens}],
  total_cached_tokens, total_thought_tokens, raw_prompt_token }`.
  `generateContent` returns `usageMetadata` instead:
  `{ promptTokenCount, candidatesTokenCount, totalTokenCount,
  promptTokensDetails: [{modality:"TEXT", tokenCount}],
  candidatesTokensDetails: [{modality:"IMAGE", tokenCount}], serviceTier }`.
  Note the modality strings differ in case between the two ("image" vs
  "IMAGE"). `src/usage.ts` normalizes both.
  `steps[]` entries are `{type:"thought"|"model_output", content?:[parts], summary?:[parts]}`.
  Image parts are `{ type:"image", mime_type:"image/jpeg", data:"<BASE64>" }`; text
  parts are `{type:"text", text}`. The **output image** is the image part in the
  `model_output` step. Collect image+text parts across `content`/`summary`.
- **Multi-turn:** pass the prior response's `id` as `previous_interaction_id`;
  returns a NEW `id` + the edited image (verified: turn 2 edited turn 1's leaf).
  Server is NOT auto-stateful — the caller threads the id.
- **Errors:** `{ "error": { "message": "...", "code": "invalid_request" } }`
  (string `code`, unlike generateContent's numeric status).
- **Grounding** (verified): top-level `"tools":[{"type":"google_search"}]` — note the
  `type` field (vs generateContent's `{"google_search":{}}`). 200 + image. The response
  adds two steps: `google_search_call` (`{arguments:{queries:[…]}, search_type}`) and
  `google_search_result` (`result[].search_suggestions` = HTML chips, NOT clean source
  URIs). So surface the **queries** (`google_search_call.arguments.queries`) only — no
  `{uri,title}` source list like generateContent's `groundingChunks`.
- **Video input** (verified): an `input` entry `{"type":"video","uri":"https://www.youtube.com/watch?v=…","mime_type":"video/mp4"}` (alongside the text part). 200 + image on `gemini-3.1-flash-image`.
- MCP mapping: a `gemini_interact` tool returns the `id` so a follow-up call can
  pass `previous_interaction_id` — stateless MCP, stateful conversation.

### GA re-verification (2026-07-06, live against a paid key)

- **Multi-turn works without `Api-Revision`**: turn 1 (red circle) → turn 2
  chained via `previous_interaction_id` ("make the circle blue") returned a new
  `id` and a correct 512×512 blue-circle JPEG. Response shape unchanged
  (`{id, status, steps:[{type:"thought"|…|"model_output", content, summary}]}`).
- **The interactions store is eventually consistent** (observed 2026-07-06): a
  chained call referencing a *freshly created* id intermittently 404s
  (`{"error":{"message":"Requested entity was not found.","code":"not_found"}}`)
  while the same id + key resolves fine minutes later (GET and chained POST both
  succeed; verified against a real failing id from a live session — same key
  fingerprint, id created moments before the failure). An immediate 3-turn
  rapid-chain repro went 3/3 OK, so the lag is intermittent/load-dependent.
  The client retries a chained 404 with exponential backoff (2s, 4s, 8s, 16s,
  then 30s steps) until a **120s** budget is spent (`$GEMINI_CHAIN_RETRY_MS`)
  before surfacing an actionable error. A 404'd call generated nothing, so the
  retry is free. **The budget must stay minutes-scale**: it was 2 fixed retries
  (~6s) against the minutes-long lag measured right here, so every rapid
  iteration surfaced as an "expired chain" while the id was merely not yet
  visible. Don't shrink it back to something that feels responsive.
- **Retention** (per the Interactions API docs): interactions are stored 55
  days on the paid tier, 1 day on the free tier (`store=true` default), and are
  scoped to the creating API key's project. `store=false` disables
  `previous_interaction_id` chaining entirely.
- **Enums re-confirmed from live 400 errors** (the API enumerates supported
  values when given a bogus one — a free way to re-check):
  - `response_format.image_size`: `'512', '1K', '2K', '4K'` — literal `512`,
    NOT `512px` (the docs page's "512px (0.5K)" is prose, not the literal).
  - `response_format.aspect_ratio`: all 14 — `1:1 2:3 3:2 3:4 4:3 4:5 5:4 9:16
    16:9 21:9 1:8 8:1 1:4 4:1` (the docs page lists only 10; the banner shapes
    are still accepted).
- **Model lineup** now also includes `gemini-3.1-flash-lite-image` (Nano Banana
  2 Lite — fastest/cheapest, 1K only, no search grounding) and
  `gemini-3.1-flash-image-preview`.
- Docs also show an optional `search_types: ["web_search", "image_search"]`
  field on the `google_search` tool — implemented; see next section.

### `search_types` grounding (verified live 2026-07-06)

Request: `"tools": [{"type": "google_search", "search_types": ["web_search", "image_search"]}]`
(`image_search` is documented for `gemini-3.1-flash-image` only; it uses Google
Image Search results as visual references for the generation. Docs show
`search_types` only for the Interactions API — do NOT assume generateContent's
`{"google_search":{}}` accepts an equivalent without verifying.)

Verified response behavior (butterfly prompt, both types):

- One `google_search_call` + `google_search_result` **pair per search type**;
  the call step carries `search_type: "web_search" | "image_search"`.
- ⚠️ A call step's `arguments` can be **`null`** (the web_search call had no
  `arguments`; the image_search call had `arguments.queries`). Parse defensively.
- `google_search_result`: `{ call_id, type, result: [{search_suggestions:
  "<style>…"}], is_error }` — each `result[]` entry's `search_suggestions` is a
  self-contained HTML chip (they repeat; dedup). **ToS: when image_search is
  used, these chips MUST be displayed to the user** — the client surfaces them
  as `grounding.search_suggestions` only when `image_search` was requested.
- `model_output` can appear **more than once** (e.g. image first, then an empty
  text step) — aggregate across all of them.
- The docs also mention `url_citation` annotations on text content blocks for
  grounded responses — not parsed yet (no text-annotation surface in our meta).

### Delivery modes — `inline` vs `uri` (verified live 2026-08-22)

`response_format.delivery` is **schema-valid for image, audio and video** and
**implemented for video only**. Sending a bogus value makes the API enumerate
the schema enum for any of the three:

```
"The value 'bogus' is not supported for 'response_format.delivery'.
 Supported values: 'inline', 'uri'."
```

…but a *valid* value on the wrong media type is rejected by the model layer:

| `response_format.type` | `delivery: "inline"` | `delivery: "uri"` |
|---|---|---|
| `image` | 400 `Image delivery mode is not supported.` | 400 (same) |
| `audio` | 400 `Audio delivery mode is not supported.` | 400 (same) |
| `video` | ✅ accepted (what `generateVideo` sends) | ✅ accepted, verified end-to-end |

Two consequences worth keeping straight:

1. **`delivery: 'inline'` in `client.ts` is correct.** It is a real enum value,
   not a guess that happens to be tolerated. Do not "fix" it to `base64` — the
   prose docs describe the default as base64 bytes but never name that as a
   value, and `base64` is not in the enum.
2. **Do not add a `delivery` param to the image or music tools.** The SDK's
   type definitions declare `delivery` on `ImageResponseFormat` and
   `AudioResponseFormat`, so the types promise a capability the API refuses.
   The types are a superset of the Gemini API (they also serve Vertex) — see
   the `.d.ts` section below.

**Video `uri` delivery, verified end-to-end** (`gemini-omni-flash-preview`,
default aspect/resolution, 31s wall clock):

```jsonc
// request
{ "model": "gemini-omni-flash-preview",
  "input": [{ "type": "text", "text": "…" }],
  "response_format": { "type": "video", "delivery": "uri" } }

// model_output step content — note NO `data` key at all
{ "type": "video", "mime_type": "video/mp4",
  "uri": "https://generativelanguage.googleapis.com/v1beta/files/<id>:download?alt=media" }
```

The uri is a **Files API object**, and everything that implies is load-bearing:

- `GET /v1beta/files/<id>` showed `state: "ACTIVE"` on the first poll (no
  `PROCESSING` wait was needed for a 10s/2.6MB clip), `source: "GENERATED"` (a
  new value — uploads report `UPLOADED`), `videoMetadata.videoDuration: "10s"`,
  and the usual **48h** `expirationTime`.
- **The download requires `x-goog-api-key`.** Fetching the uri without the
  header returns **403**. So a uri-delivered video is *not* a link that can be
  handed to a user or embedded — the server must download the bytes and
  re-host them (disk sink / R2) exactly as it does for inline delivery. `uri`
  buys us the >4MB ceiling, not a shareable link.

### Video `response_format` — fields we don't send (verified live 2026-08-22)

Confirmed against `gemini-omni-flash-preview` by the bogus-enum trick, paired
with a model-invalid `thinking_level` so the request fails validation *before*
billing a generation:

- **`resolution`** — `'360p'`, `'720p'`, `'1080p'`, `'4k'` (enumerated by the
  API; defaults to 720p). Schema-accepted by omni. **1080p is honoured (live
  2026-12-08, through `gemini_video_generate`):** a 3s request returned a
  1920x1080, 24fps, 3.03s H.264 MP4 with AAC audio. That was 26,064 video tokens,
  about 4.5x the 5,793 of a 3s 360p clip, so ~$0.10 a second at $12/1M (the
  estimate read $0.316). **4k is honoured too (live
  2026-12-08, via `client.generateVideo`):** a 3s request returned a 3840x2160,
  24fps, 3.03s H.264 MP4 (27 MB). That was 52,128 video tokens (2x 1080p, 9x
  360p), about $0.21 a second, and it took **241s** — four times the 60s
  default, so 4k now defaults to a 600s upstream timeout (`videoTimeoutMs`).
- **`duration`** — a duration string (`"6s"`, `"12s"` accepted; `"bogus"` →
  `Invalid input at 'response_format'`). Schema-accepted; output length not
  verified.
- **`aspect_ratio`** — `'16:9'`, `'9:16'` only, which is what
  `VIDEO_ASPECT_RATIOS` already enforces. `1:1` is rejected.
- **`gcs_uri`** — Vertex-only (required there when delivery is uri). Not ours.
- **omni's `thinking_level` has two layers.** The schema enum is
  `'minimal' | 'low' | 'medium' | 'high'`, but the model rejects two of them:
  `'minimal' is not a supported thinking level for this model. Allowed values
  are: low, high.` A schema-valid value is not a supported value.

### Background execution + the interaction lifecycle (verified live 2026-08-22)

`background: true` returns immediately with `status: "in_progress"` and an id
the caller polls — the work continues server-side. **Support is per-model, and
the split is the opposite of what our tools need most:**

| model | `background: true` |
|---|---|
| `gemini-3.1-flash-image` | ❌ 400 `Model 'gemini-3.1-flash-image' does not support background interactions.` |
| `gemini-omni-flash-preview` (video) | ✅ `200 { status: "in_progress" }` |
| `lyria-3-clip-preview` (music) | ✅ `200 { status: "in_progress" }` |

So the *image* path — the one this server spends most of its wall clock on —
cannot be handed off upstream, and `jobs.ts` / `job-store.ts` remain the only
answer there. Video and music, the two slowest tools, *can* be: a background
video interaction polled to `completed` in ~24s and its `model_output` step
carried the same uri content as a synchronous call.

⚠️ **But accepting `background: true` is not the same as being able to collect
the result, and this is where it falls down.** Polling a backgrounded omni
interaction, on a paid key, in the same session that created it:

```
poll 1: HTTP 403  permission_denied  "There was a problem processing your
                                      request. You will not be charged."
poll 2: HTTP 400  invalid_request    "Request contains an invalid argument."
poll 3-9: HTTP 400 …                 (unchanged minutes later)
```

The 403 is transient and precisely meaningful: it is what a poll of *in-flight*
work returns. Measured on one interaction — `t+20s` 403, `t+40s` `completed`
with its clip. The 400 is not transient: across **five** backgrounded video
interactions, **three completed and served their media** (one of them recovered
after the caller abandoned it) and **two settled into a permanent `400` and
were never retrievable at all** — billed, and unreachable. Nothing in the
request distinguished them.

So background execution is not dependable enough to be the default, while the
synchronous path returns the same clip in ~31s. **This repo treats `background`
as opt-in** (`VideoOpts.background`, and a `background` param on
`gemini_video_generate` / `gemini_music_generate`). What it buys when you do opt
in is real: the interaction id lands in the durable job record immediately, so a
generation whose executor is reclaimed can be recovered rather than re-paid for
(see below).

Lifecycle verbs, as observed:

- **Poll** — `GET /v1beta/interactions/{id}`. Returns the full interaction
  including a `user_input` step (a `create` response omits it). A poll of work
  still in flight answers `403` (above), so a poll loop must treat 403 — and
  404, the same store lag the chained POST waits out — as "keep waiting", and
  let the caller's timeout bound it.

  *(An earlier draft of this file reported that in-flight polls return a body
  with no `status` field. That was wrong: those were 403 error bodies read
  through `jq '.status'`, which yields `null`. The client still treats a
  status-less body with no output as unfinished, but as a defensive rule, not
  as an observed shape.)*
- **Delete** — `DELETE /v1beta/interactions/{id}` → `200 {}`. A subsequent GET
  returns **404 `Requested entity was not found.`** — byte-identical to the
  expired-chain and unknown-model 404s. More evidence for the
  `ChainedRequest404Error` rule: a 404 body never names the entity.
- **A malformed id is a 400, not a 404** — `GET …/interactions/v1_bogus` →
  `400 Invalid interaction name: interactions/v1_bogus`. Useful signal: 400
  means the id was never well-formed (a truncation/typo bug on our side), 404
  means a well-formed id is gone (expired, deleted, or another project's).
- **Cancel** — `POST /v1beta/interactions/{id}/cancel` is documented, but on
  this paid key it returned **403** with the generic
  `There was a problem processing your request. You will not be charged.`
  Not available to us today; don't build on it without re-probing.

### What this repo does with the above (implemented 2026-08-22)

- **`generateVideo` requests `delivery: 'uri'` by default** and downloads the
  bytes itself (host-checked, api-key attached) before handing them to the
  sink, so the ~4MB inline ceiling stops being a failure mode. `delivery:
  'inline'` remains available per call. If a model answers "…delivery mode is
  not supported", the client re-issues once WITHOUT the field — that 400
  generated nothing, so the recovery is free.
- **`generateVideo` / `generateMusic` accept `background: true` as an opt-in**
  (never the default — see the coin-flip above) and then poll
  `GET /interactions/{id}` in band, bounded by the caller's own `timeout_ms`,
  treating 403/404 polls as "keep waiting" and reporting the last poll error if
  the wait runs out. `interact` and `generate` never send `background` — the
  image models reject it outright.
- **A chained 404 is now diagnosed, not guessed.** After the store-lag budget
  is spent, `diagnoseChain()` GETs the id: gone → re-anchor (while still saying
  the 404 may have had another cause); alive → the chain is NOT the cause, so
  check the model id / `files/…` uri; malformed → say so. If the probe itself
  fails, `chainExists` stays `undefined` — "unknown" must not read as "gone".
- **A timed-out background generation names its interaction id**, because the
  work continues upstream and an error that drops the id throws it away.
- **A killed background job is recovered from that id.** `JobRecord` carries an
  `interactionId`, written the moment the API returns it rather than when the
  job settles — the whole point is that the settle may never happen. When
  `gemini_get_result` finds a job whose executor was lost, it fetches that
  interaction and re-hosts the media instead of reporting the work destroyed.
  Verified live: a 2.67 MB MP4 was pulled back from nothing but an interaction
  id, ~40 minutes after the request that created it. Durability buys the RECORD
  and, where an id exists, the OUTPUT — still never the EXECUTION, and an
  interaction that cannot be read keeps the honest "was lost" error rather than
  being papered over.

### Speech — 3.8 TTS + `/voices` (verified live 2026-12-05)

Nine paid generations in total (≈$0.035), the rest free probes. The raw
record is long; what the code rests on:

- **Models:** `gemini-3.8-flash-tts` ($0.50 in / $9 audio out per 1M) and
  `gemini-3.8-flash-lite-tts` ($0.50 / $6), GA 2026-09-22. **Both double
  2027-01-01.** `gemini-3.1-flash-tts-preview` and both 2.5 TTS models shut
  down 2026-12-18 — not offered. 8,192 input / 16,384 output tokens.
- **25 audio tokens = 1 second**, confirmed live (4,859 tokens → 194.4s).
- **Request (Interactions):**
  `input: [{type:"user_input", content:[{type:"text", text, annotations:[{type:"speech_metadata", style?, speaker?}]}]}]`,
  `response_format: {type:"audio", mime_type}`,
  `generation_config.speech_config: {speakers:[{speaker?, voice}]}`. The
  single-speaker array form `[{voice}]` is normalised to `speakers[0]`
  upstream (errors name that path), so the object form is the one we send.
  There is **no `language_code`** (unknown parameter) — language is detected.
- **Response:** the usual `steps[].content[] {type:"audio", mime_type, data}`
  with snake_case `usage`; `extractInteraction` handles it unchanged.
- **Format is a real lever here, unlike Lyria.** Default is `audio/wav` — a
  complete RIFF file, 24kHz mono s16 (no header to add; raw `audio/l16` only
  comes back when streaming). `audio/mp3` was honoured by BOTH models; it
  arrives as `audio/mp3; rate=44100; channels=1`, which `generateSpeech`
  normalises to `audio/mpeg`.
- **Inline tags are performed, not read:** `One. <long pause> Two.` stretched
  each gap from ~0.7s to ~1.6s of measured silence (ffmpeg silencedetect).
- **Three speakers were ACCEPTED** (completed, 3.4s) although the docs cap
  dialogue at two. Whether the third voice was honoured is unverified, so the
  tool keeps the documented cap of 2.
- **Latency ~8x realtime:** 265 words → 194s of MP3 in 23.7s. The maximum
  output (~655s) is therefore ~80s of work, past the 60s default — speech
  defaults to a 180s timeout (`SPEECH_TIMEOUT_MS`).
- **`GET /v1beta/voices`:** `{voices, next_page_token}`, snake_case, default
  page 50. 2,150 prebuilt voices, 53 locales; filters `languageCode`,
  `regionCode`, `gender`, `type` (`prebuilt|replicated|prompted`); unknown
  query params are refused. `GET /voices/{id}` 404s for prebuilt ids — it is
  a getter for custom voices only. Library ids (`en-gb-advisor-1`) work as a
  `voice`; names are case-insensitive. An unknown name is a free 400.
- **Creating voices** shipped separately — see "Custom voices" below.

### Custom voices — `POST/GET/DELETE /v1beta/voices` (verified live 2026-12-05)

Design and remix verified end to end (create → synthesize → list → delete);
replication verified up to the consent check. Every test voice was deleted
afterwards (`type=prompted` lists 0).

- **Create is synchronous**, ~20s, and returns the voice directly — no
  operation to poll. It is **billed** as audio output for the preview it
  renders (`usage` on the response: 625-777 audio tokens ≈ $0.006-0.007,
  priced as `gemini-3.8-flash-tts`, which is the `model` the response names).
  One creation also reported `total_thought_tokens: 811` beside 578 audio;
  no thinking rate is published for TTS, so the estimate prices them at 0.
- **Design:** `{store:true, voice:{type:"prompted", display_name?, gender?,
  language_code?, prompted:{input}}}`. Response: `id` (`voice_…`), `model`,
  `type`, `display_name`, `gender`, `language_code`, `expire_time` (+1 year),
  `prompted`, `sample_audio {mime_type:"audio/wav", data}` (~25-30s), `usage`.
- **Naming a model breaks design:** `model:"gemini-3.8-flash-lite-tts"` →
  `400 … does not support Prompted Voice Design. Omit 'model'…`. The voice the
  default model makes synthesizes fine on Flash-Lite (verified), so the client
  never sends `model`.
- **`gender` is free text upstream.** `"banana"` was accepted and CREATED a
  voice — the tool's enum is the only check, and a schema probe that relies
  on an invalid `gender` is not free. (That probe made one voice, deleted.)
- **`store:false` on a prompted voice** → `400 Prompted voice creation
  requires store=true.`
- **Remix:** `prompted:{base_voice, input}`, base = a stored `voice_…` or a
  library id (`en-gb-advisor-1`) — both verified; a new `voice_…` each time.
  **A non-existent `base_voice` returns a bare `500 INTERNAL` "Voice synthesis
  service failed to process the request."**, which names nothing; `createVoice`
  rewrites that into a message pointing at `base_voice`. On a POST, mcp-utils
  surfaces a 5xx as `WriteOutcomeUnknownError` wrapping the `ApiError`.
- **Replication:** `{type:"replicated", replicated:{source_audio:{mime_type,
  data}, consent_audio:{…}}}`. **Inline only** — `source_audio.uri` is an
  "Unknown parameter", so no Files-API promotion. Missing consent →
  `400 Missing consent_audio.` A TTS-generated WAV as both clips →
  `FINISH_REASON_INPUT_VR_TAKEDOWN` "Consent flow failed … The recorded phrase
  didn't match the text on screen."
- **A real clone, unstored (2026-12-05, the user's own Voice Memos recording
  of the consent sentence, sent as both clips):** accepted. Response:
  `{model, key: "voicekey_…", type: "replicated", expire_time: +7 days}` —
  top-level `key`, no `id`, **no `usage`**. The voicekey worked as a `voice`
  in `speech_config` (a 2.9s test clip). Two things fell out of it:
  - **The voicekey is 328,577 characters** of base64 (`/+=` included). As a
    tool result that is ~80k tokens, and it would have to be pasted into every
    speech call — so the server never asks for one: clones are always
    `store: true` and come back as a short `voice_…`.
  - **The 10-30s source length is not enforced**: 6.2s of speech was accepted.
  - **M4A is accepted as-is** — `audio/mp4`, `audio/m4a` and `audio/aac` all
    worked for the same Voice Memos file — so `audio-input.ts` recognises the
    `ftyp` + `M4A ` header rather than demanding a WAV conversion.
- **A stored clone, end to end (2026-12-05, the user's own recordings: 30s
  of natural speech as 24kHz mono WAV + the consent memo):** response
  `{id: "voice_…", model, type: "replicated", expire_time: +1 year,
  display_name}` — top-level `id`, **no `usage`, no `sample_audio`** (so no
  preview file and no cost estimate; whether replication is billed at all is
  unknown). Listed under `type=replicated`; synthesized fine. `createVoice`
  reads `id ?? replicated_voice.id` and refuses a response carrying only a
  `key`.
- **List:** `type=prompted|replicated` returns only your voices (newest
  first; no `sample_audio`). `search=` matches name and description
  (verified). `GET /voices/{id}` works for custom ids and returns the sample.
- **Delete:** `DELETE /voices/{id}` → `200 {}`; a later GET is the generic
  "not found or no permission" 404.

### omni 1.2 and `duration` (verified live 2026-12-05)

- **`response_format.duration` exists now**, as a `"<n>s"` string. Placement
  settled for free: `{"duration":"banana"}` in `response_format` answers
  `Invalid input at 'response_format'` (a known field, bad value), while the
  same key in `generation_config.video_config` is `Unknown parameter`.
- **The format check and the range check are separate layers.** With a bogus
  `resolution` alongside, `"99s"`, `"2s"`, `"3.5s"` and even a bare number all
  pass format and only the resolution is reported — so the range cannot be
  probed for free.
- **Range, paid for once:** `"16s"` →
  `400 Requested video duration 16s 0ns exceeds the maximum allowed 15s 0ns`
  before anything generated; `"3s"` at 360p → a 640×360, 3.03s MP4 that
  reported 5,793 video output tokens (≈$0.0695 at $12/1M — Google's ~$0.07/s).
  The response's `model` field read `gemini-omni-1.2-flash`.
- The tool exposes it as `duration_seconds`, an integer 3-15 checked by the
  schema, so an out-of-range ask never reaches the API. The 1.2 docs also say
  two-frame interpolation is capped at 10s; that is left to the API to refuse
  (DOCS-ONLY, unprobed).

### omni GA and the Lyria request shape (verified live 2026-09-09)

A funded-key pass over `GET /v1beta/models` plus schema probes. Most of it cost
nothing: **an invalid enum value is rejected before any generation runs**, so
`{"resolution":"banana-p"}` buys you the real enum for free. Two live
generations were paid for (a 360p clip, a `lyria-3.5` song) to confirm the
shapes end to end.

**`gemini-omni-1.1-flash` (GA 2026-08-27) replaces `gemini-omni-flash-preview`,
which shuts down 2026-09-30.** Same rates. `DEFAULT_VIDEO_MODEL` moved, and
`src/pricing.ts` gained a key of its own — `normalizeModel` strips a `-preview`
suffix and nothing else, so the GA id does not inherit the preview's entry and
would otherwise have priced the server's *default* video model as undefined.

- **`response_format.resolution`** — `360p | 720p (default) | 1080p | 4k`.
  Now sent by `generateVideo` when the caller asks. This is the cost lever on
  the video path, not a cosmetic one: video output is token-billed, and a 10s
  clip at 360p reported 19,310 video output tokens (≈$0.34) against roughly
  triple that at 720p. Verified end to end — the file came back 640×360, 24fps,
  10.0s, 578 KB.
- **`generation_config.video_config.task`** gained **`extend`**:
  `text_to_video | image_to_video | reference_to_video | edit | extend`.
  Extensions add ~3-10s each to about 40s total.
- **Frame interpolation needs no new field** — two image inputs, first frame
  then last frame, plus a transition prompt.
- **`duration_seconds` / `fps` do not exist**, on `response_format` or on
  `video_config`. Length is whatever the model decides from the prompt.
  *(Superseded 2026-12-05: omni 1.2 takes `response_format.duration` — see
  above. `fps` is still absent.)*
- **`delivery` is still `inline | uri`.** The docs now say `base64`; the API
  does not accept it. Unchanged behaviour, but don't "fix" the enum to match
  the prose.

**The music path had never been run against a real key, and it showed.**

- **`response_format.audio_format` is not a field.** Every Lyria model answers
  `400 Unknown parameter 'audio_format' at 'response_format'`, so every call
  this server made carrying `audio_format` failed — the parameter had been
  broken since it shipped. The real field is **`mime_type`**:
  `audio/mp3 | audio/ogg_opus | audio/l16 | audio/wav | audio/alaw | audio/mulaw`.
- **…and no Lyria model accepts anything but MP3 today.** `audio/wav` is
  refused per-model on both `lyria-3-clip-preview` and `lyria-3.5`
  (`Audio MIME type AUDIO_WAV is not supported for models/lyria-3.5`),
  contradicting the docs' "MP3 (default) or WAV" for 3.5. So the server sends
  **no format field at all** and the tool exposes none. When one becomes real
  it goes back as `mime_type`.
- **`delivery` on audio is schema-valid and runtime-rejected** —
  `Audio delivery mode is not supported.` — re-confirming the 2026-08-22
  finding. Lyria audio always returns inline base64 (a 30s track is ~1.9M
  base64 chars), so the sink is what keeps those bytes out of the transcript.
- **Lyria is single-turn.** A chained call is not refused at the edge; it
  reaches the model and dies on the track it is handed back:
  `400 Unsupported input mime type for this model: audio/s16le`. The
  `previous_interaction_id` / `continue_last` parameters were removed from
  `gemini_music_generate` rather than left advertising a turn that cannot
  happen.
- **`lyria-3.5`** (2026-09-03, $0.08/song): minutes-long, vocals, 44.1kHz
  stereo, image input. Verified live — 32.7s, `audio/mpeg`, two `model_output`
  steps (a text step of section markers `[[A0]] [[B1]] …`, then the audio).

**A malformed `previous_interaction_id` answers
`400 Invalid JSON payload: syntax error in request body`**, not a 404 — the id
is a structured token the server decodes. Worth knowing before reading that
message as a malformed request body: `ChainedRequest404Error` handles the 404
case, and this is a different one.

**Image config is unchanged.** The live `imageConfig` enums still match
`src/tools/shared.ts` exactly: 14 aspect ratios, `imageSize` of
`1K 2K 4K 512 512P 512PX`.

### The `@google/genai` `.d.ts` as a spec source

The official JS SDK (`@google/genai`, v2.18.0 at the time of writing) ships a
16k-line `dist/genai.d.ts` that is a far better reference than the prose docs —
it enumerates `response_format` variants, delivery modes, aspect ratios, sizes,
step types and the `status` enum as literal unions, and it carries the full
`interactions.create/get/delete/cancel` surface. Read it with:

```bash
npm pack @google/genai && tar xzf google-genai-*.tgz   # package/dist/genai.d.ts
```

**It is a reference, not a dependency, and not an oracle.** Three limits, all
of which bit during the 2026-08-22 pass:

1. **Every union ends in `(string & {})`** — e.g.
   `"inline" | "uri" | (string & {})`. Any string is assignable, so a
   compile-time conformance check against these types would catch nothing.
   They are documentation, not a guard.
2. **The types are a superset of the Gemini API** (they also describe Vertex
   and Managed Agents). `ImageResponseFormat.delivery` and
   `AudioResponseFormat.delivery` are typed and *rejected at runtime*;
   `gcs_uri` is Vertex-only. Type-present ≠ supported.
3. **Model-level support is invisible in the types.** `background` and
   `thinking_level` are typed uniformly across models, while the API accepts
   them for some models and rejects them for others (see the two tables above).

The deliberate decision (2026-08-22) is **not** to adopt the SDK at runtime: it
adds ~1.6 MB to the esbuild bundle (which is ~1.4 MB today) and drags in `ws`,
`protobufjs` and `google-auth-library` for an API-key REST client; and its
`HttpOptions` exposes only `baseUrl`/`headers`/`timeout`/`retryOptions` with no
injectable fetch, which is incompatible with this repo's `fetchImpl` test
discipline. None of the hard parts here — the chained-404 retry budget, sidecar
re-anchoring, the receiver-safe Files-API upload, the blob-store sink,
per-session key isolation — are things it would replace.

### Other documented capabilities not (yet) implemented

- **`response_format` as an array** — `[{type:"text"},{type:"image"}]` requests
  interleaved text+image output; a single `{type:"image"}` (what we send)
  suppresses the conversational text. Switching would change output volume.
- **Batch API** — all image generation can run as batch jobs (higher rate
  limits, up to 24h turnaround). Doesn't fit an interactive MCP tool.
- **Reference-image caps** (of 14 total): 3.1 Flash 10 objects + 4 characters +
  3 style refs; Pro 6 objects + 5 characters; 3.1 Flash Lite 14 objects, no
  character consistency. Plain `image` input parts — no role/type field; the
  split is a model capability, not an API field.
- **`DELETE /v1beta/interactions/{id}`** — verified (`200 {}`, then GET 404).
  Would back a "forget this conversation" tool against the 55-day paid-tier
  retention. The GET half of that pair *is* implemented (below).
- **`store`, `system_instruction`, `safety_settings`, `service_tier`, `labels`,
  `webhook_config`** — documented create fields we never send. `store: false`
  disables `previous_interaction_id` chaining *and* background execution.
  `webhook_config` is unusable here: the hosted child has no HTTP surface.
- **Veo 3.1** (`veo-3.1-generate-preview`, `-fast-`, `-lite-`) — native audio,
  4/6/8s, 720p/1080p/4k, first+last-frame interpolation, up to 3 reference
  images, +7s extension up to 20×. A different API (`predictLongRunning` with
  polling), so it is a new client path rather than a model-string swap.

## Files API — images, list, delete (verified live 2026-12-08)

Built from Google's documentation in 2026-06 and **verified end to end through
the MCP tools on 2026-12-08**. The run went `gemini_upload_file` (a 1.7 MB PNG
`path`) → `gemini_list_files` → `gemini_image_edit` and `gemini_interact` with
`images_file_uris` → `gemini_delete_file` → `gemini_list_files` again:

- **Upload:** 2.1s. The image came back `ACTIVE` immediately, so the poll never
  ran. The result held `file_uri: "files/<id>"`, `mime_type: image/png`,
  `size_bytes` and an `expires` exactly 48h after creation.
- **List:** the shape below exactly, newest first.
- **Delete:** `{deleted: "files/<id>"}`, and the file was gone from the next
  list.
- **Both reference forms work** (next block). generateContent's `file_data`
  served a Nano Banana 2.1 edit and Interactions' `{type:"image", uri}` served
  a Nano Banana 2.1 interact. The image tokens show the reference was used:
  1,131-1,132 input tokens for an ~8-word prompt.

**Uploading an image** uses exactly the same three-step resumable protocol as
video (`start` → `upload, finalize` → optionally poll). The expected difference
is that an image comes back `ACTIVE` immediately rather than `PROCESSING`, so
the poll loop simply does not run. Retention is the same ~48h
(`expirationTime` = `createTime` + 48h).

**Referencing an uploaded image** in a request:

```jsonc
// generateContent — same part shape as the verified video reference
{ "file_data": { "file_uri": "https://…/v1beta/files/<id>", "mime_type": "image/jpeg" } }

// interactions — by symmetry with the verified {type:"video", uri, mime_type}
{ "type": "image", "uri": "https://…/v1beta/files/<id>", "mime_type": "image/jpeg" }
```

Both forms are verified (above). The Interactions `{type:"image", uri}` part
was inferred from the video part's shape until 2026-12-08, and it held.

**List** — `GET /v1beta/files?pageSize=<1-100>`:

```jsonc
{ "files": [ { "name": "files/<id>", "displayName": "…", "mimeType": "image/png",
               "sizeBytes": "1234", "createTime": "…", "expirationTime": "…",
               "uri": "https://…/v1beta/files/<id>", "state": "ACTIVE" } ],
  "nextPageToken": "…" }   // pagination not implemented — one page is plenty at ~48h retention
```

**Get** — `GET /v1beta/files/<id>` returns the File object **unwrapped** (this
part IS verified, via the video poll).

**Delete** — `DELETE /v1beta/files/<id>`, empty `{}` on success.
