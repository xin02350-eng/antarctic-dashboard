# Reuse the identical raw texture sample for snow bump mapping

Baseline `d073f72a`. Candidate app `bc04ae8d4c8d`, field `b9e23a849a61`, unchanged Earth `46b25114cbb1`, worker `a1ac572b171dd1c264b1`. Field iframe/environment source revision `20261207k`.

## Exact work removed

The near ground, distant ground transition and deposited snow already share each material's color/bump Texture object in pinned Three r128. Their fragment shader sampled the same object at the same vUv once for color and again for the central bump height. The candidate saves that raw red component before mapTexelToLinear and reuses it for Hll. Both neighboring bump samples, derivatives, bumpScale and normal arithmetic remain unchanged. One of those four texture lookups is removed for each affected fragment; this is not a 25% whole-scene performance claim.

The helper composes the original grain/apron shader hooks and program keys. Shared versus distinct map objects get separate cache variants. A changed/distinct map or a custom shader replacing the include markers retains ordinary sampling. Global Three ShaderChunks are never mutated. Only pinned r128 desktop WebGL 2 can use it; WebGL 1, mobile and other revisions keep their existing paths. No textures, sampling settings, mipmaps, anisotropy, geometry, lighting, render budgets, controls or UI were changed. PNG fallback and context restoration retain the same material logic. No new runtime request, renderer, timer or animation loop was added.

Four added tests cover raw-before-decoding placement, both offset samples, unmodified global chunks, original hooks/this/arguments, dynamic cache keys, distinct maps, missing custom include markers, WebGL 1/mobile/other-revision bypass. Full local suite: 350 passing tests. The existing texture-sharing test file is already included in CI.

## GPU measurements

The new loopback-only scene GPU fixture uses EXT_disjoint_timer_query_webgl2, skips the first 12 ready draws and collects 48. It records renderer call time, whole existing rAF callback time, accepted paint interval and GPU elapsed time separately. No per-frame JSON/DOM reporting is added during sampling. Queries are deleted after collection; unsupported/disjoint/lost contexts are reported rather than fabricated as zero GPU work. This diagnostic is not imported by the public app.

Initial current-host attribution: Earth at 1713x790, balanced tier, median GPU 3.064 ms / callback 0.70 ms / accepted interval 16.7 ms. Field at 1874x1066, balanced, median GPU 13.872 ms / callback 1.40 ms / interval 20.9 ms. These are controlled host observations, not all-computer FPS promises.

Actual final implementation, normal animation, no CPU/network throttle, fresh path each visit, 48 frames per visit, 1874x1066 balanced, 57 draw calls throughout:

| Visit | Median GPU (ms) | Median rAF callback (ms) | Median accepted interval (ms) |
| --- | ---: | ---: | ---: |
| Before 1970 | 13.906536 | 1.40 | 20.80 |
| After 1971 | 13.337083 | 1.20 | 20.90 |
| After 1972 | 13.542395 | 1.60 | 20.80 |
| Before 1973 | 13.915390 | 1.40 | 20.90 |
| Before 1974 | 13.914531 | 1.30 | 20.90 |
| After 1975 | 13.341379 | 1.40 | 20.80 |

Median of visit medians: 13.914531 to 13.341379 ms, about 0.57 ms / 4.1% less GPU work. Frame interval did not show a stable improvement. The prototype's separate six-visit series likewise measured about 13.935 to 13.331 ms, but acceptance uses the final-source series above.

Cold Mission check, CPU 4x / 120 ms latency / 1,250,000 B/s / reduced motion: parent-to-ready before 5621.8/5659.1/5566.0 ms, after 5646.8/5565.2/5578.5 ms; first renderer call before 88.8/89.7/88.4 ms, after 89.3/84.5/90.6 ms. All remained full quality with 18 programs. This series establishes no major cold-load regression or universal loading gain; it remains download dominated.

## Pixel and recovery checks

Raw RGBA SHA-256 before/after matched at each fixed reduced-motion view, 1885x1060:

| Profile / view | SHA-256 |
| --- | --- |
| Hero wide | `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7` |
| Hero close | `ff6cc1849b2c2a021309d653615ea2315d1c299e11525d5f8ccc3bdb08520ecd` |
| Hero top | `1973ca5c2d7d36eda570e08a9c18609c5f13a27efd3804fad52521aa4b312eab` |
| Instrument wide | `1ba78713d3817e24c46c0888da6c05078be27c11ea3dcaf6964e0d9049019fcd` |
| Instrument close | `635ed97efc5bf7a678e841676c29d20115653bea18bf08888eff5031e4d0c042` |
| Instrument top | `22e6127735c85d0c270ce7f4cf685bfa099caf8fae9a77d44321590b9de4b9ea` |

Additional paired hero-wide captures matched: WebGL 1 `79fe9a8b30b92a2e60a988f0260b330d368ce1d926aa5faf6987cd47060b4702`; desktop low 1280x720 `b839e29b6db8b3dd70e52e6f3651c586eb1bb62dd0253b253661422df21cc29f`; economy 1024x576 `edb4bb8631ebb43f717ac5fd435c3281d1d03f6ba9a595080ac9d8d5bcc9d279`. Native WebGL context loss/restoration reproduced the hero-wide hash. Forced 503 responses for both detail WebPs loaded the actual original PNGs (3,077,805 and 3,339,006 bytes), reached ready, and produced the same hero-wide hash in both cohorts. Intentional network failures in that test are not production failures. Browser overrides were reset and temporary tabs closed.

## Rejected local rim experiment

An optional diagnostic-only rimMath flag replaced rim powers 3/6/12 with shared products. Earth GPU medians were baseline 3.009869/3.041562 ms and candidate 3.069322/2.967031 ms, with unchanged 16.7 ms intervals. No stable gain was demonstrated, so no Earth shader or runtime change was made. The flag is available only through the local fixture for reproduction.

No hosting/domain/routing changes were made. Domestic first-origin reachability retains the [existing boundary](domestic-access-audit-20261206.md); lowering GPU work cannot make an unreachable origin accessible.

## Published acceptance

Feature `1fbd5932` merged current observation data and was published as `b720a86606f284400b9be126e84e91a4ed7c0e98`. Pages run `47714259262`, job `146286736938`, completed every verification/artifact/deployment step successfully. Public entry/worker/field responses were HTTP 200; the delivered field file's full SHA-256 matched the verified manifest.

Live browser loaded app `bc04ae8d4c8d` and field `b9e23a849a61`, reached full-quality Mission, retained Close through ready Network and back, and reached full-quality Hardware 3D structure. Captured public errors were empty. No diagnostic fixture is loaded by production. Both loopback servers were stopped, browser emulation overrides reset and temporary tabs closed.
