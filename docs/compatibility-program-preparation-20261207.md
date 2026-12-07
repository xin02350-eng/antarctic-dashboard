# Prepare model programs during WebGL1 image delivery

Baseline `69cffe3b`. Candidate app `024425773831`, Field `aabb7e8cec22`, unchanged Earth `6b49522af9f0`, worker `bea22d56dfea5f93f019`. Only the Field iframe/raw scene revision advances to `20261207p`; Earth remains at `20261207o`.

## Change

The existing model-program preparation now also permits pinned r128 WebGL1. Its other guards and ownership stay intact: preferred renderer, desktop, active/visible initialized scene, ready environment, supported compile API and pending detail maps. Missing capabilities, unknown revisions, constructor fallback, mobile, hidden or environment-pending callers retain ordinary behavior. If maps are already ready, the frame never invokes optional preparation.

The same detached shallow model copies, original geometry/materials, light/shadow flags, environment/fog and snow-material exclusion are used. There is no draw, image upload, simulation tick, request or new loop in this helper. Compilation failure retains the ordinary rendering path. WebGL1 texture uploads and ImageBitmap exclusions remain unchanged; this does not reintroduce the previously rejected GL1 preupload experiment. No model, weather, camera, UI, image, quality budget, vendor library or data behavior changes.

The existing preparation tests now exercise GL1 eligibility instead of assuming GL1 must be excluded. Unknown revisions and missing capabilities are explicitly excluded. One new test covers both instanced and non-instanced model forms, unchanged instance matrices/colors and original geometry/material ownership, hidden-to-visible eligibility, once-only behavior and zero attempted draws/uploads. The full local suite passes **398 tests**. New diagnostics are loopback-only.

## Cold-load timing

Foreground Chromium; actual WebGL1 context; CPU 4x; 120 ms added latency; 1,250,000 B/s; reduced motion; fresh paths; no scene worker. Standalone full-quality Field:

| Version | First mapped draw CPU (ms) | Complete branded draw end (ms) | Programs after draw |
| --- | --- | --- | --- |
| Before | 528.7, 517.0, 509.7 | 5927.7, 5884.4, 5926.8 | 18, 18, 18 |
| Candidate | 443.3, 428.4, 437.9 | 5816.4, 5830.4, 5832.0 | 18, 18, 18 |

Candidate preparation ran once at 4521.9 / 4537.1 / 4553.8 ms and took 69.8 / 70.9 / 65.7 ms, while original detail images were still being delivered. Ten programs were ready after preparation and 18 after the mapped draw. Median first-draw CPU fell from 517.0 to 437.9 ms; median complete draw end from 5926.8 to 5830.4 ms, about 96 ms earlier in this condition. This is not a universal loading/FPS or domestic ISP percentage. The six complete image/script transfers remained approximately 6.06 MB; this change does not reduce image bytes.

Native-cache reopen checks at CPU 4x, with zero resource transfer, recorded ready times 688.1 / 710.1 ms before and 819.3 / 673.8 ms after. All four performed zero optional preparations. These variable samples establish no general cache-reopen gain; the selected benefit is overlapping work with a genuine delivery gap. The Field bundle is 33 raw / 10 gzip bytes smaller.

## Pixel and ownership checks

Tests with delayed detail images confirmed an actual preparation in every candidate compared below. All before/after wide/detail/above raw RGBA captures matched:

| Context | Wide | Detail | Above |
| --- | --- | --- | --- |
| GL1 balanced | `79fe9a8b30b92a2e60a988f0260b330d368ce1d926aa5faf6987cd47060b4702` | `87d268a62143f2f080fd49f9f92fc6c4b384d8b3eae1ce9094208b4c9eb529fb` | `6ce08e690c4361b42d78a53fb8ead4f670cf2cd6fdad652c6ee38f26f6aaa985` |
| GL1 without ANGLE instancing | `79fe9a8b30b92a2e60a988f0260b330d368ce1d926aa5faf6987cd47060b4702` | `87d268a62143f2f080fd49f9f92fc6c4b384d8b3eae1ce9094208b4c9eb529fb` | `30af099cdb2aa7b7b4ceaf17f526ff24256a141d14638db8eb5134a5b3122b90` |
| GL1 low | `2bc9d2e6d246ab019804d7f6db474a48aa04e43f1c9bd6be1612df5e8a286902` | `89c010709c2bbed4e6b712c48574e37229854a615705a1566d575d3ffb84c708` | `56f7b69ee9bf58528be3c3e8b07b5f757988c1115ef65b9d5f1b3c2ed91fb37a` |
| GL1 economy | `2db47b4aa6593407fbe982eda976c605502190953b6b4079dce2050ba93e2558` | `13a5ee55edcbb03b9a15564c1b10a1b2d4d7d80fec8bb3f1e242109102e2645d` | `b039142895e7cea6b3d4343535caa3b12dc04ea3a48e476a87e987e447b5f404` |
| GL2 balanced, existing path | `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7` | `ff6cc1849b2c2a021309d653615ea2315d1c299e11525d5f8ccc3bdb08520ecd` | `1973ca5c2d7d36eda570e08a9c18609c5f13a27efd3804fad52521aa4b312eab` |

Balanced captures were 1885 x 1060, low 1280 x 720 and economy 1024 x 576, with exactly the same tier and dimensions on each side. The ANGLE exclusion is a diagnostic override only, exercising the existing fallback geometry rather than changing production extension policy.

A root Mission was left before its delayed runtime arrived, Network reached ready, and Mission was then restored. The one renderer construction and one model preparation were both recorded displayed/active after return. No image-source upload occurred during the measured preparation interval. Native GL1 context loss/restoration reached full quality. Its initial/restored hashes were `a5268d57aa5bc9f984af18cec4a45fd13638b6eaf4d6235477a03f27b353a0bb` / `2c05f66f80e3e415245a4e746f02ef310e94ea044fcee01dbabbdc3ec7dead4c`; a separate original-runtime control produced exactly the same pair. The baseline restoration variation remains recorded, not claimed fixed or introduced by this change. A temporary QA tab expired during the control check; a new tab in the same browser completed the control without restarting the live probe process.

Emulation overrides were reset and temporary tabs closed. No pixel captures are committed.

## Profiling lead not adopted

An opt-in local texture CPU audit measured the original GL1 power-of-two resize and source-upload calls. In cached visits, observable resize/upload calls took only a few milliseconds within a 190-237 ms first mapped draw. No new resampler, input resolution, canvas policy or image format was selected. The accepted change targets shader preparation instead. These API-call durations do not account for every deferred driver/GPU operation and are not advertised as complete GPU timing.

No host, domain, routing, proxy or VPN setting changed. Full-resolution delivery still dominates slow cold visits. Domestic first-origin limits remain in the [access audit](domestic-access-audit-20261206.md).

## Published acceptance

Feature `543f8254` merged current observations and was published as `aa7a33a2f89fa8300ae040a3d11a562cabc3707d`. Pages run `47744052512`, job `146381670554`, completed every verification, feed, artifact and deployment step successfully. Public app and Field responses matched their complete manifest SHA-256; entry, Field document and worker matched local normalized release content. Earth runtime remained unchanged.

Live browser smoke loaded app `024425773831` and Field `aabb7e8cec22`, reached ready/full-quality Mission with ready branding, selected Above, reached ready Network and returned to Mission with Above retained. Captured public-page errors were empty. The API-specific GL1 evidence is from the controlled real-context tests above; the published bundle matches those tested bytes. All loopback processes stopped, temporary QA tabs closed and browser emulation overrides reset. No diagnostic code or forced extension policy is imported by production.
