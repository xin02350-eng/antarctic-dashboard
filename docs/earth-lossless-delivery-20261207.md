# Smaller identical Earth delivery

Baseline `bbad6528`: app `7c81e0982f14`, Earth `d0829cf13d15`, Field `f588d95f35f3`. Candidate app `8f35e8f7e163`, Earth `f6d45b907dcb`, unchanged Field `f588d95f35f3`, worker `909a69bb66f3811f705f`. Earth iframe revision is `20261207s`; Field remains `20261207r`.

## Byte reduction and fidelity

The existing 4096 x 2048 Earth surface changes from **710,336 to 595,394 bytes**, saving **114,942 bytes (16.18%)**. Dimensions and every decoded RGBA byte match. Whole decoded RGBA SHA-256: `9118f63065fcfcc007a0bf2c1a064b52c0b14f679ddf81365b93af329040dc04`. Original file SHA `b79a6078dc53760ea6afa90ae331b15be2a91bb826079378c757ae477bf009c6`; new SHA `3568ac12e1d29d9c8174e65c8ef3c6c8fb99c7f6da049013e58c39bc2559f0e3`. The delivery manifest retains these facts and original geography/painter provenance.

The official encoder was obtained through [Google's download page](https://developers.google.com/speed/webp/download). Package `libwebp-1.6.0-windows-x64.zip` SHA-256 `48886f506b21f62e4661f0f4cbfca19800897c385128e8902542d29a950c93f1`. Reported version 1.6.0, options `-lossless -exact -m 6 -q 100 -metadata all -mt`, original WebP as input. No near-lossless preprocessing, resizing or color conversion was used. See the [official option definitions](https://developers.google.com/speed/webp/docs/cwebp). Default/photo/picture/graph hints produced identical encoded files for each of the four tested images. The three Field textures already reproduced their existing bytes exactly, so they were left unchanged. Encoder, downloads and experiment outputs remain untracked, outside the deployed source.

A content-version query `?v=3568ac12e1d2` agrees in the parent preload, child preload, bitmap/native loaders and verified static-cache allowlist. The frame revision prevents stale frame HTML selecting the old loader. No runtime encoder/decoder dependency is added. The runtime's only functional edits are resource/release URLs. Renderers, geometry, texture sampling, mipmaps, lighting, shaders, animation speed, labels, UI and observations are unchanged.

Two new CI tests verify complete file integrity, RIFF/VP8L declaration/dimensions, manifest consistency, shared URL version and worker query/hash/length. They do not decode the image; the full pixel comparison was performed independently with Pillow and actual browser captures below. The complete local suite passes **410 tests**.

## Browser loading observations

Foreground in-app Chromium, CPU 4x, reduced motion, worker unavailable, fresh prefix per visit. The probe now snapshots the actual baseline Earth binary as well as entry files, so the original side does not accidentally consume the candidate image.

Standalone cold Earth, 120 ms latency / 1,250,000 bytes/s. Ready is a complete mapped draw, not an empty globe:

| Visit | Variant | Surface download duration (ms) | Mapped-ready (ms) |
| --- | --- | ---: | ---: |
| 3101 | Original | 879.5 | 1244.8 |
| 3102 | Candidate | 797.3 | 1251.2 |
| 3103 | Candidate | 798.6 | 1168.2 |
| 3104 | Original | 895.6 | 1284.2 |
| 3105 | Original | 891.3 | 1269.0 |
| 3106 | Candidate | 784.8 | 1144.2 |

Median download: 891.3 to 797.3 ms. Median mapped-ready: 1269.0 to 1168.2 ms. In every standalone sample, the preload accounted for one nonzero transfer and the loader reused it with transferSize zero. The first candidate had a larger initialization long task, illustrating host variation rather than a fixed end-to-end percentage.

Actual Network entry, 180 ms latency / 500,000 bytes/s, same CPU/motion conditions. Complete parent-navigation-to-mapped-draw times were original **4188.1 / 4205.0 ms**, candidate **3695.0 / 3756.9 ms**, alternating original/candidate/candidate/original. These are controlled local samples, not domestic-ISP measurements, universal timing/FPS promises, or evidence that first-origin reachability changed.

## Actual rendering and recovery

At 1885 x 1060, original/candidate WebGL 2 and WebGL 1 all produced the same raw Earth RGBA hash: `68db09e609a6eda1f8a5ad9e2d2f16b20314de0c4b59362632a4c233ea28d735`. Original project nodes, including Northeast/Harbin, remain intact. No visual-quality reduction is used.

The real generated worker installed/activated through the ordinary site's delayed registration. With HTTP cache explicitly disabled and the network emulated offline, reloading the versioned standalone Earth reached ready with its precompiled surface. CDP reported fromServiceWorker=true for the frame and both image-preload/fetch responses to the new content-version URL. This proves the new URL is served through the native worker path; it does not promise offline live observations or offline first access.

A separate origin forced the primary WebP to HTTP 503. The unchanged geography-JSON painter recovered to ready with surfaceSource=runtime. These failures were intentional local test conditions. Browser CPU/network/media/HTTP-cache overrides were reset, temporary tabs closed and all three loopback probe servers stopped.

Initial origin access retains the [existing domestic boundary](domestic-access-audit-20261206.md). No hosting, domain, proxy/VPN setting, APK or mobile layout change is made.

## Published acceptance

Feature `b6d889d8` merged current observations and was published as `42d13384a6c7f422e47ebf480307095272234ad5`. Pages run `47763257624`, job `146442466869`, completed every verification, artifact and deployment step successfully. An initial status-read fetch failed transiently; the same head was read again successfully, without restarting deployment.

Public root/canonical/Earth frame, worker, delivery manifest and all three runtime files matched complete local normalized hashes. The actual content-version image URL returned exactly 595,394 bytes with the expected complete binary SHA-256. Live browser loaded app `8f35e8f7e163`, Earth `f6d45b907dcb`, unchanged Field `f588d95f35f3` and the new texture preload URL. Network reached ready with its precompiled surface; Mission reached full quality and ready branding. Returning to Network preserved the exact `552.4` ms first-draw timestamp within its child document, confirming frame reuse. Original project labels and current observations (16,621 A01 records during this check) remained present. Captured public errors were empty. These live timestamps are smoke evidence, not a new comparative load/FPS measurement.

Temporary public tabs were closed. No local probe process, browser emulation or production diagnostics remain active.
