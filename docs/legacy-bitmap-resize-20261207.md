# Decode opted-in WebGL1 resize sources before the mapped draw

Baseline `9e779fd5`. Candidate app `cf4477289365`, Field `3e6b4b6d3e5f`, Earth `d0829cf13d15`, worker `f4a749b0bf4067cf5f2e`. Both iframe revisions and the raw texture/environment helper revisions advance to `20261207q`.

## Scope and orientation contract

The original environment's three repeat/mipmap-sampled WebP maps explicitly opt into asynchronous bitmap decoding on pinned r128 WebGL1. Ordinary GL1 callers, the Earth GL1 surface, mobile, hidden, unsupported API/revision, credential/custom-path/header callers retain native image loading. Unknown texture limits or ImageBitmap classes do not opt in. Modern GL2 keeps its previous path.

This retains the original source files, dimensions, sampling and GPU normalization. r128 converts a repeated non-power-of-two or oversized image to its existing canvas before a GL1 upload. That canvas still receives the original `texture.flipY` upload hint. The new GL1 bitmap therefore stays physically unflipped; baking in flipY as the GL2 path does would flip it twice after canvas conversion. The helper accepts it only when current dimensions/sampling/max-size prove r128 will perform that conversion. Power-of-two inputs needing no resize, caller-provided mipmaps, unexpected bitmap identities and lost contexts fall back to the original loader. Flip flags and original reflection-painter orientation are preserved.

If OffscreenCanvas exists, its 2D backend is checked before optional downloading. The first actual decoded bitmap is accepted by that backend in a tiny local draw, then the temporary canvas is cleared/released. A rejection selects native loading and is not retried repeatedly. A completion that becomes hidden cannot run that draw. Bitmap disposal, late-result closure, loading-manager ownership, original PNG recovery and the existing 750/1000 ms deadlines remain. No GL1 `initTexture` warm-up or custom resampler is introduced.

Five added tests cover unflipped resize inputs and unchanged caller flags; no-resize/filter/mipmap/type/context-loss fallback; oversize inputs and invalid limits/classes; offscreen rejection; and hidden/disposed late completions. The environment-provider test checks its explicit opt-in and unchanged native PNG recovery. Full suite: **403 passing tests**. Existing modern bitmap/proof/timeout/disposal/reflectance and GL1 upload-version tests remain active.

## Final measured loading behavior

Foreground Chromium; actual GL1 context; balanced 1885 x 1060; CPU 4x; reduced motion; 120 ms latency; 1,250,000 B/s; fresh paths; no scene worker. End is the complete draw containing ready original branding, because the unchanged nonblocking logo may arrive after the first mapped scene.

| Version | First mapped draw CPU (ms) | Complete branded draw end (ms) | Transfer (bytes) |
| --- | --- | --- | --- |
| Before | 425.2, 441.2 | 5855.0, 5829.4 | 6057881, 6057881 |
| Candidate | 97.8, 101.1 | 5472.9, 5514.5 | 6058361, 6058361 |

Both versions ended with 18 programs. Original-resolution image bytes are unchanged; the 480-byte difference is compact Field code. Earlier selection samples also showed first-draw CPU 476.7-542.1 ms versus 104.7-108.9 ms, with complete branded draw medians 5837.9 versus 5492.0 ms. Those earlier samples preceded the small backend-initialization/cleanup refinement; the table above confirms the final code. No nationwide, all-hardware or general FPS claim follows from these local samples.

Final cached reopens, CPU 4x, no added network conditions and zero transfer, were ready at 1459.6 / 1436.7 ms before versus 908.0 / 924.2 ms after. First-draw CPU was 649.1 / 618.7 versus 163.6 / 156.7 ms. A separate immediate-prime/reopen series also favored the candidate, but timings varied considerably. Native image raster/cache pressure is not inferred from zero transfer alone; no stronger decoded-cache or memory claim is made.

## Output and recovery checks

Original/candidate standard GL1 wide/detail/above readbacks matched `79fe9a8b...`, `87d268a6...`, `6ce08e69...` at 1885 x 1060 while the candidate used ImageBitmap sources. The full unchanged reference hashes are in the [compatibility preparation audit](compatibility-program-preparation-20261207.md). Fresh paired controls also matched every wide/detail/above hash for no-ANGLE fallback, low (1280 x 720), economy (1024 x 576), and the existing GL2 balanced path. Some low-tier textures selected the native fallback and still matched. Thus acceptance does not require every optional decode to succeed.

A local OffscreenCanvas override rejected bitmap draws while retaining ordinary image draws. The candidate recorded one rejection, returned to native sources, reached full quality and matched original GL1 pixels. With both snow WebPs forced to HTTP 503, original PNG recovery reached full quality and matched the same GL1 image; the panorama could still use a bitmap. These overrides/failures are loopback tests, absent from production.

Mission → Network → Mission constructed one displayed renderer and recorded zero tiny acceptance draws during the hidden interval. That particular route sequence returned native sources after eligibility changed; it is a hidden-work/fallback check, not evidence of retained bitmap restoration. A separate standalone test confirmed actual ImageBitmap sources before and after native context loss/restoration: both candidate and original controls had initial `79fe9a8b30b92a2e60a988f0260b330d368ce1d926aa5faf6987cd47060b4702`, restored `79436e49591561aa656b6f9701a60ab0227c1d141c61e737ababe04d64f86b48`, and full quality. The original initial/restored variation is retained, not claimed fixed. A separate root route test retained the previously documented original GL1 root restoration pair as well.

All local emulation overrides were reset and temporary tabs closed. Diagnostic type-rejection code is not imported by the public app. No image files, model/particle geometry, quality thresholds, UI, observation cache policy, hosting, domain or proxy/VPN setting changed. The [domestic first-origin boundary](domestic-access-audit-20261206.md) remains.

## Published acceptance

Feature `7af77196` merged current observations and was published as `366c7b7a8344d0b899f8a8d9c6796a5a92298a88`. Pages run `47751045003`, job `146403696586`, completed every verification, feed, artifact and deployment step successfully. Public app, Field and Earth responses matched their complete manifest SHA-256; entry, both frame documents and worker matched local normalized release content.

Live browser smoke loaded all three current runtime hashes, reached ready Network and ready/full-quality Mission with ready branding, and returned to ready Network. Current observation totals displayed 16,616, so live data remained outside static scene caching. Captured public-page errors were empty. The API-specific GL1 evidence is from the controlled real-context checks above, using the same published bytes. All loopback processes stopped, temporary tabs closed and browser emulation overrides reset. No diagnostic failure injection is imported by production.
