# Exact saturated terrain-blend shortcut

Baseline `a49afe82`. Candidate app `3fb8ae2317e6`, Field `2679dac989c1`, unchanged Earth `193efac6bca9`, worker `5e61038be59d04ba2a4f`. Only the Field iframe and raw environment revision advance to `20261207n`; Earth keeps its existing revision.

## Selected computation change

The original height function clamps `(hypot(x,z)-0.5)/3` to [0,1]. If either absolute coordinate is at least 3.5, the original blend is already exactly one. That case now uses one directly. The original hypot and clamp remain throughout the interior square, including diagonal points outside the radial boundary. All noise, ridge, dune and final-height arithmetic retains its original order. No image, geometry budget, shading, model, particle count, timestep, camera, reflection or visible UI changes. There is no new request, timer, cache allocation or worker.

Three added tests compare original double heights at 30,000 general points, all combinations of transition-edge/adjacent floating values, signed zero and nonfinite inputs; verify the exact interior/exterior operation boundary; and compare complete ground/apron position, normal, UV and split-index bytes for 64/96/128/192/224 segments. The existing partition operation-count check now independently counts the post-normal classification phase, retaining exactly one radius evaluation per shared vertex instead of assuming every height still calls hypot. The full suite passes 384 tests, with the new file included in CI.

Run `node scripts/benchmark-height-blend.cjs` to reproduce the isolated CPU comparison. It executes the real source and restores only the previous blend statement for the reference. Node v24.18.0, seven alternating samples:

| Work | Before median (ms) | Candidate median (ms) |
| --- | ---: | ---: |
| Fresh lattice cache, 37,249 terrain heights | 96.7181 | 92.3208 |
| Warm lattice cache, 120,000 drifting-snow heights | 179.9711 | 163.3227 |

These are approximately 4.5% and 9.3% of these calculations, not website load-time or FPS percentages. The Field bundle grows by 33 raw / 14 gzip bytes.

## Browser output and motion

Chromium fixed-pose readback at 1885 x 1060 matches before/after in all three views on both tested graphics APIs:

| API / view | Raw RGBA SHA-256 |
| --- | --- |
| WebGL2 / wide | `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7` |
| WebGL2 / detail | `ff6cc1849b2c2a021309d653615ea2315d1c299e11525d5f8ccc3bdb08520ecd` |
| WebGL2 / above | `1973ca5c2d7d36eda570e08a9c18609c5f13a27efd3804fad52521aa4b312eab` |
| WebGL1 / wide | `79fe9a8b30b92a2e60a988f0260b330d368ce1d926aa5faf6987cd47060b4702` |
| WebGL1 / detail | `87d268a62143f2f080fd49f9f92fc6c4b384d8b3eae1ce9094208b4c9eb529fb` |
| WebGL1 / above | `6ce08e690c4361b42d78a53fb8ead4f670cf2cd6fdad652c6ee38f26f6aaa985` |

Normal-motion GPU audit, CPU 4x, three alternating visits per version and 48 post-warmup frames per visit, all balanced at 1885 x 1060:

| Version | Median callback CPU per visit (ms) | Median GPU per visit (ms) | Median frame interval per visit (ms) |
| --- | --- | --- | --- |
| Before | 5.8, 5.4, 5.2 | 13.572, 13.343, 13.657 | 20.8, 20.7, 20.8 |
| Candidate | 5.5, 5.0, 4.5 | 13.364, 13.339, 13.537 | 20.7, 20.7, 20.7 |

The main-thread samples are lower; frame intervals remain effectively unchanged. GPU work is unchanged. This is not an all-hardware smoothness guarantee. Root Mission → Network → Mission retained the above view. Native context loss/restoration returned the original scene to ready/full quality with ready branding. Browser CPU/network/media overrides were reset and temporary tabs closed.

## Loading checks and limits

At CPU 4x, 120 ms latency, 1,250,000 B/s and reduced motion, fresh standalone Field ready samples were before 5499.8 / 5468.2 ms, candidate 5453.0 / 5453.1 ms. First cached reopen samples were before 1017.6 / 1041.4 ms, candidate 1106.9 / 1185.5 ms; extra instrumentation also produced 964.1 / 977.5 ms before and 1393.2 / 1259.0 ms after. These variable cache timings do not establish a general load-time gain and must not be presented as one.

The loopback helper now optionally gives both documents the same validated local `sharedAssetBase` for frame-only comparisons, so all image URLs/cache keys match. It does not change public entries. With images and both runtime variants warm, subsequent zero-transfer shared-cache ready samples were before 947.3 / 1022.3 ms and candidate 929.5 / 981.3 ms. Earlier shared-cache priming samples are excluded: the first reference still transferred its 25,896-byte script. This check did not reproduce a consistent cached-load regression, but still does not prove a broad speedup. The selected claim is the exact computation reduction and measured callback CPU result above.

Example local setup: `require('./scripts/serve-scene-startup-probe.cjs').createServer({before:'a49afe82',port:8786,sharedAssetBase:'/run2999/'}).listen()`.

No server, domain, routing or proxy setting changed. Original full-resolution texture bytes still dominate weak-network cold loading. Domestic initial-origin limits remain documented in the [access audit](domestic-access-audit-20261206.md).

## Rejected experiments

- An Earth prototype removed duplicate world-transform traversal (44 visits/43 multiplications to 26/25) but saved only around 1–2 microseconds per frame in the isolated Node harness. All scene/renderer/harness changes for it were restored; it is absent from this release.
- Thirty-two lossless residual-stream combinations on the wind-carved image used RGB versus subtract-green channels, four predictors, interleaved/planar layout, and Deflate/Brotli. Every compressed residual round-tripped. The best payload was 2,683,435 bytes, larger than the existing 2,149,220-byte WebP, before adding any browser decoder. No format, decoder, image or preload change was selected.
- A direct cached-noise-cell prototype and a combined cell/bounds prototype were investigated in a temporary Node script; the smaller saturated-blend change was selected. The lattice implementation remains untouched.

## Published acceptance

Feature `a4fb0fde` merged current observations and was published as `44834fff2ae03b99aed91c8b6bf14de70acdbaa3`. Pages run `47734686449`, job `146351854234`, completed every verification, feed, artifact and deployment step successfully. A transient status-read failure was followed by polling the same run; no deployment was restarted. Public app/Field responses matched their full manifest SHA-256, and canonical entry, Field document and worker matched local release content.

Live Chromium loaded the exact current app and Field hashes, reached ready/full-quality Mission with ready branding, selected detail, reached ready Network and returned to Mission with detail retained. Captured public errors were empty. Earth runtime remained unchanged. No measurements or test controls were added to production. All loopback processes stopped, temporary QA tabs closed and emulation overrides reset.
