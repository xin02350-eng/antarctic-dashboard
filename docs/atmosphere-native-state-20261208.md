# Native canvas transforms without per-particle state copies

Baseline: `ada3ce428fcb207832f89f731876892d1b287bfb`. Atmosphere source SHA-256, normalized LF: `57b301afd04021c0684732326478d5cad192eadecf8874c834a16e4c5871d7e2`. Candidate source: `c1fd9b8299b22f74d1a9e3ef39092accb7a5b550d3138f53a710b3d0632e3ffe`.

## Investigation

An actual constrained Mission visit (CPU 4x, 120 ms latency, 500,000 B/s) had a 432 ms initialization long task, including a measured 100.9 ms model constructor and 54.8 ms snow constructor. This is diagnostic attribution, not evidence that this change speeds those constructors up. Request tracing also showed all three foreground panorama/snow `Fetch` requests already at `High` priority after initially low snow preloads. No redundant priority override was added.

For continuous background work, replace each sprite's full `save`/`restore` pair with resetting its known base matrix before the original native `translate`/`rotate`. Restore the base before a subsequent powder circle and at the end of each paint. Particle simulation, clipping gate, original native rotation precision, sprites, alpha, wind, time, density, draw order, backing resolution, hero mask, route strength, frame scheduler and visibility handling remain unchanged. No 3D source, model, texture, shader, layout, typography or controls change.

A first local candidate used JavaScript sine/cosine to compose an absolute matrix. It changed complete RGBA output (`c199f07d...` versus `af54f529...`) and was rejected before production edits. The adopted candidate retains native canvas rotation. Its pixel-tested source equals production source after removing only the explanatory comment.

## Native canvas proof

The actual 2D painter used seed 846201 and 180 deterministic 60 Hz callbacks. Animated cases retain 74 accepted paints and final simulation time 2.983333333333325 seconds; static mode retains one paint and time zero. Complete RGBA before/after hashes match:

| CSS size / requested DPR / mode | Backing canvas | Equal RGBA SHA-256 |
| --- | --- | --- |
| 1440x900 / 1.5 / Network | 1788x1118 | `af54f5299f7cf905a56e1be0122309c4b4782e87ca1ddabaa21ba39538c5ceea` |
| 3840x2160 / 1.5 / Network | 1885x1060 | `2307a82498afca2bb19f00fc3ac59869052fe0a089a46a4306afd7292e4ee6df` |
| 840x600 / .8 / Records | 672x480 | `0291025a26cfeb254686bfdac5ad98062d97bcb539ec324c659555c4b7e3273c` |
| 1440x900 / 1.5 / reduced motion | 1788x1118 | `2ebf47e060ec8ee5d6d4de973b08c0c45906be2cec3758f580c28f3dae59c69d` |

In the counted normal-size run, both sides submitted 13,256 images and 12,756 circles. Original save/restore/translate/rotate counts were each 12,812, plus one base `setTransform`. Candidate save/restore counts are zero, translate/rotate remain 12,812 each, and `setTransform` becomes 12,887. Relevant state/transform calls fall from 51,249 to 38,511 (-12,738 / ~24.9%). The complete final pixel hash is unchanged.

## Timing and limits

Uncounted paints, actual in-app Chromium, CPU throttle 4x, same dimensions/seed. Each visit retains 60 measured accepted paints after warmup. Interleaved visit medians (ms): before 3.7, after 3.5, after 3.5, before 3.7, before 3.7, after 3.5. This indicates a small 0.2 ms (~5.4%) reduction in this isolated drawing workload. Normal-CPU paired medians were equal at 0.6/0.6, 0.9/0.9 and 0.4/0.4 ms for the three animated dimensions; no universal gain is claimed. These are submission/simulation timings, not GPU completion, full-page startup or 3D FPS measurements.

Reproduce the isolated actual-source comparison with `node scripts/serve-atmosphere-cull-probe.cjs --before ada3ce428fcb207832f89f731876892d1b287bfb`. The standalone fixture is not imported by the site. CPU overrides were restored and QA tabs closed.

## Release verification

- App `09bd77dc939c` -> `1a3698f3c291`: 140,248 -> 140,417 raw bytes; 43,867 -> 43,906 gzip bytes (+39 gzip bytes).
- Field `cf32dddf0ce1`, terrain `ff8b5ecab457`, Earth `8bfeed8eea31` remain unchanged. Static-worker version: `419720559c6548e017b3`.
- 470 tests passed. A new functional comparison checks every submitted draw against the prior culled painter and verifies the base matrix, alpha and empty state stack after each accepted callback; existing exact original-program, geometry, motion, visibility and disposal comparisons remain. All build and whitespace checks passed.
- Local complete app selected the new hash; atmosphere remained animated. Earth reached ready, Mission retained ready environment/brand/quality, and returning Earth retained its 343.0 ms first-draw marker. These are readiness/reuse checks, not comparative loading timings.
- Feature/release commit: `bc0c9b7787f3d612445b8d13d79d45bc0affb324`. [Pages run 47981037391](https://github.com/xin02350-eng/antarctic-dashboard/actions/runs/47981037391), deploy job `147190133002`: all steps completed successfully.
- Public worker, canonical entry, app bundle and runtime manifest matched current local normalized bytes. Worker SHA-256: `caa0fedad24d6fa3a6fb498124c74a23a6cc8f6a4209764e916ab024d6d74375`; app SHA-256: `1a3698f3c291d0c59da2a2d6e3d23a24cf048327b21b708e586829556155f026`.
- Public browser selected app `1a3698f3c291`. Atmosphere was animated with its existing 1,998,100-pixel backing budget; Earth ready marker 1339.9 ms remained 1339.9 ms after Mission and return. Mission environment, brand and full quality were ready. Trends rendered its chart, and Trends/Hardware both retained animated atmosphere. This visit's captured warning/error list was empty. None of these checks establishes a universal cold-start timing.
- Synchronized A01 source contained 16,684 total records; the seven observation checks passed again after synchronization. No backup access entry or new hosting is introduced.

## Next measured concern

An independent deterministic cadence probe of the unchanged scheduler found 205/266/288 accepted paints over ten seconds of exact 60/120/144 Hz callbacks, against the existing 30 fps cap. Reproduce by feeding `i*1000/hz` to exported `tick`, retaining its returned `last` only for accepted draws. This is a synthetic timing/rounding finding, not measured display FPS. The scheduler was deliberately unchanged in this release so native painter fidelity and scheduler behavior are verified separately; cadence remains a candidate for the ongoing performance work.
