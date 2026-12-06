# Lossless asynchronous texture preparation

Baseline `f25012ef`: field `a158eb658c04`, Earth `e9e343f4eefb`. Final candidate app `e2c5073f4224`, field `4b40f2258014`, Earth `61f1a2b9f7a0`, worker `0d8daba91eb5d3c1f6e1`.

## Selected path

Three original WebP files use optional asynchronous Blob-to-ImageBitmap preparation: snow surface, snow crust and the precompiled Earth surface. File bytes, dimensions, mipmaps, anisotropy, wrapping, UVs, encodings, models, lighting, cameras, UI and render budgets stay unchanged. The panorama remains an HTML image because its 2D reflection painter consumes the original orientation.

Only pinned Three r128 WebGL 2 desktop scenes can enter this path. A shared two-pixel PNG Blob probe verifies both orientations before use. The preparation options follow the actual texture's flip and premultiplication settings; Earth deliberately uses flipY=false. See [Three ImageBitmapLoader documentation](https://threejs.org/docs/pages/ImageBitmapLoader.html) and [MDN creation options](https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap). Unsupported APIs, mobile, WebGL 1, inactive frames, probe failure/deadline, fetch/decode errors and preparation timeout retain original image loading. A failed feature probe does not wait for a stalled download before falling back. Original PNG and runtime-geography recovery paths remain available.

Fetch uses same-origin, no-cors, force-cache to reuse the existing preload/HTTP cache. No observation request is changed. Bitmaps remain alive for context restoration and close on genuine texture disposal; late abandoned results close immediately. Pending fetches abort on disposal or fallback. There is no new animation/polling loop. The module is inside the existing field/Earth delivery bundles.

## Candidate selection

Reprocessing an already decoded HTML image did not give a reliable first-load benefit. Three Mission samples had baseline median 5846.9 ms and candidate 5837.9 ms, with a slower 5946.5 ms candidate outlier. That wrapper was not adopted. Loading the original Blob directly avoided that redundant preparation and was retained for implementation.

An initial local-only prototype used the wrong flip for Earth, failed its pixel comparison, and was corrected before further testing. No experimental fixture wrapper is enabled in production.

## Implementation performance

In-app Chromium, foreground, reduced motion, 4× CPU throttle, 120 ms latency, 1,250,000 bytes/s download/upload. Fresh path per visit; no scene worker; before/after/before/after/after/before. The final helper with its PNG capability probe and recoveries was used without experimental loader flags. A final failure-only refinement adds prompt fallback for a failed probe during a stalled download; the normal successful path is unchanged apart from one Promise callback.

| Scene | Baseline ready times (ms) | Candidate ready times (ms) | Median before → after |
| --- | --- | --- | --- |
| Mission | 5860.8, 5999.5, 6003.3 | 5728.0, 5815.1, 5781.9 | 5999.5 → 5781.9 |
| Network | 2197.4, 2288.6, 2303.8 | 2138.5, 2092.5, 2109.4 | 2288.6 → 2109.4 |

Mission's two detail-map upload calls fell from roughly 141–187 ms to 9–21 ms in these samples. Its self long tasks changed from four to three; the remaining panorama upload and first render are still substantial. Network's main mapped-draw self task was about 383–386 ms before, versus 122–149 ms after. These are local CPU/driver wall samples, not GPU-only timings or all-hardware guarantees.

Each additional Blob fetch reported transferSize=0 while original image preloads still transferred their original files once. This establishes no duplicated transfer in the measured browser/cache path, not a promise about every browser's network-cache implementation. Runtime gzip grows approximately 1.6 KB for field and 1.4 KB for Earth.

## Pixels and recovery

Actual implementation, 1885×1060 fixed reduced-motion readPixels:

| Scene/context | Baseline and candidate SHA-256 |
| --- | --- |
| Mission WebGL 2 | `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7` |
| Mission WebGL 1 | `79fe9a8b30b92a2e60a988f0260b330d368ce1d926aa5faf6987cd47060b4702` |
| Earth WebGL 1 and 2 | `68db09e609a6eda1f8a5ad9e2d2f16b20314de0c4b59362632a4c233ea28d735` |

GL2 captures confirmed ImageBitmap maps; GL1 captures retained HTMLImageElement maps. Native context loss/restoration of both scenes reproduced the same original hash, proving that retained bitmap sources remain usable after restoration. Twelve helper lifecycle tests cover capability probing, sampler/identity preservation, deadline and failure recovery, visibility, aborts and late results. A field integration test verifies that panorama and PNG recovery bypass bitmap loading. Full suite and final published acceptance are recorded below after completion.

## Access boundary

All files stay on the existing origin. No domain/server/routing change is included, and this cannot guarantee first access when GitHub Pages is unreachable. The [domestic probe audit](domestic-access-audit-20261206.md) remains the applicable access evidence.

## Published acceptance

Feature `51e2518d` was pushed after merging current observation data as `b09b781b41b3608d621a4049ee76b8cf2a8b103d`. Pages run `47676892939` succeeded. The complete local suite passed 305 tests, all three generated-delivery checks passed, and git whitespace checks passed.

Public HTTP checks returned HTTP 200 for the main entry, both scene documents and worker, with app `e2c5073f4224`, field `4b40f2258014`, Earth `61f1a2b9f7a0` and worker `0d8daba91eb5d3c1f6e1`. A fresh browser verification query avoided the prior release's HTTP-cache entry. It loaded those actual runtime hashes and verified Mission full quality, Network ready, Antarctica selection, and return to Mission full quality; captured page errors were empty. Local final-version acceptance also confirmed the two ImageBitmap detail uploads and working Detail view selection. Diagnostic fixtures are not imported by the public app. Local probe server, browser test tabs and temporary emulation settings were cleaned up.
