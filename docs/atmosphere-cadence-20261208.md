# Retain refresh-grid phase in the atmosphere clock

Baseline: `b04eb5bebd2ee5a64301e4dd3a5b8dc8ae83df03`. The prior scheduler reset its interval origin to each accepted callback. Floating-point or rounded timestamps near 33.333 ms could skip an entire callback; higher-refresh grids also lost their fractional remainder.

The live loop now retains its clock result containing the last actual paint timestamp and an independent interval phase. A 0.5 ms rounding allowance and bounded arithmetic preserve the 30 fps average cap across refresh grids. Particle movement still integrates actual accepted elapsed time, capped at the original 1/15 second. Stalls never trigger a catch-up loop. Pause/resume resets the clock through the original stop path. The clock also accepts its previous numeric input; existing result fields remain, with phase added for the live loop.

No particle painter, density, sprite, color, native transform, wind function, backing budget, mask, reduced-motion rule, 3D model, texture, shader, layout or control changes. Animated paint timestamps intentionally become more regular; this is not a claim of identical animation frames at different sampling times.

## Deterministic timing

Ten seconds of direct `i*1000/hz` callbacks, retaining each implementation's actual live-loop clock state:

| Callback Hz | Before paints | After paints |
| --- | ---: | ---: |
| 30 | 198 | 300 |
| 60 | 205 | 300 |
| 120 | 266 | 300 |
| 144 | 288 | 300 |
| 165 | 275 | 300 |
| 240 | 269 | 300 |

CI additionally covers 90 Hz and accumulated/whole-millisecond timestamp forms: 21 cases stay within one paint of 300. Integrated movement time equals the last accepted timestamp in ordinary operation; phase remainder cannot accelerate movement. Invalid/backwards timestamps, bounded long stalls, actual loop use and zero-delta resume are checked.

## Browser proof

The local fixture can drive the real controller with browser `requestAnimationFrame` timestamps for three seconds (`&real`). Interleaved before/after/after/before visits observed:

| Variant | Callbacks | Span ms | Paints | Interval paint fps | Per-paint median ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Before | 716 | 3004.2 | 85 | 27.9609 | 1.2 |
| After | 718 | 3002.9 | 91 | 29.9710 | 1.2 |
| After | 719 | 3000.0 | 91 | 30.0000 | 1.3 |
| Before | 719 | 3003.8 | 84 | 27.6317 | 1.3 |

Interval fps is `(paints-1)/span`; the initial zero-delta paint is excluded. This is an instrumented real-callback controller experiment in one browser, not a display hardware specification, cross-device guarantee or 3D FPS measurement. More regular painting can increase total paint work relative to unintentionally skipped frames; the original 30 fps and pixel budgets remain the limits.

To isolate appearance from changed scheduling, both sources also received 180 common 40 ms callbacks. All were accepted by both clocks; simulation time was 7.1600000000000055 seconds. Full RGBA matches:

- 1440x900, requested DPR 1.5, backing 1788x1118: `51a3f42446f12090642a4f60d6a4e6e91004b0046addb2ae59f9a2727bc4b0e2`.
- 3840x2160, requested DPR 1.5, backing 1885x1060: `118d2f5e3b96f8c9ff540220bb7c8bb380c9b9b4533c66e98beff60ea721cc2f`.
- 840x600 Records, DPR .8, backing 672x480: `4d27b32a1e0b2fcac8bedd32532e04db575279af8aab3aa6339d7488a672a1ed`.
- Reduced motion, one unchanged paint/time zero: `2ebf47e060ec8ee5d6d4de973b08c0c45906be2cec3758f580c28f3dae59c69d`.

Reproduce with `node scripts/serve-atmosphere-cull-probe.cjs --before b04eb5bebd2ee5a64301e4dd3a5b8dc8ae83df03`, then before/after fixture URLs with `&step=40` or `&real`. The fixture is not imported by the public application.

## Build and release

- App `1a3698f3c291` -> `07fc4a2dcc10`: 140,417 -> 140,724 raw; 43,906 -> 43,999 gzip bytes (+93 gzip). No new request or global animation loop.
- Field `cf32dddf0ce1`, terrain `ff8b5ecab457`, Earth `8bfeed8eea31` unchanged. Static-worker version: `112f5306a6bc7828e5b1`.
- 472 tests and all build/whitespace checks passed. Painter comparisons use common accepted timestamps so cadence changes cannot disguise drawing differences; the original whole-program reference hash remains verified after explicitly removing the known scheduling/paint optimizations.
- Local complete app selected `07fc4a2dcc10`; atmosphere remained animated. Earth ready marker 488.9 ms remained 488.9 after Mission and return. Mission brand, environment and full quality were ready.
- Feature/release commit: `f2443ace358bd0048250b2a23b8838d361e2fa05`. [Pages run 47983026464](https://github.com/xin02350-eng/antarctic-dashboard/actions/runs/47983026464), deploy job `147196663090`: all steps succeeded.
- Public canonical entry, app, manifest and static worker matched local normalized bytes. App SHA-256: `07fc4a2dcc107c6b0563c64ac655bb6dd6ba69bede259df6ebc46a46255dab62`; worker SHA-256: `7e9c1addd6e1284c139e82a3c1f95fbdc60aba140814f107e32584440b7adc85`.
- Public browser selected `07fc4a2dcc10`; atmosphere was animated at the unchanged 1,998,100-pixel budget. Mission reached ready brand/environment/full quality. Returning Earth retained its ready state and 941.0 ms first-draw marker. Trends rendered its chart and animated atmosphere. This visit's captured warning/error list was empty; these observations are not universal startup or FPS guarantees.
- Local synchronized A01 feed contained 16,685 records; seven observation checks passed after synchronization. A later public browser visit displayed 16,692 records, consistent with the independent ongoing data pipeline.
- No hosting/domain purchase or backup entry is added. Temporary QA tabs and owned probe servers were closed.
