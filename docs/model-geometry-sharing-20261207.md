# Per-model exact primitive reuse

Baseline `f5b42537`. Candidate app `3fdb16700ab0`, field `64d2abea99bc`, unchanged Earth `46b25114cbb1`, worker `30a79b7e0ade4feb6f92`.

Identical boxes, cylinders and measuring cups within one mast/power assembly now reuse the same immutable geometry. Keys retain the complete original numeric constructor arguments, without rounding. Each mesh retains its own transform and material; solar trace instances retain separate instance matrices. Caches belong to one factory invocation, never multiple scene lifetimes. Geometry that is transformed in place remains separate.

The complete assembly uses 53 unique geometries instead of 159, with the same 166 mesh objects. Snow and static compaction still produce 180 to 39 draws with identical triangle counts. Nothing changes in the model, cameras, textures, lighting, UI or render budgets. The small wind-speed measuring cups are retained; no wind generator is added.

## Precision and compatibility

Four tests cover position/normal/UV/index byte equality against independently constructed primitives in instanced and merged compatibility paths, independent transforms, lifetime isolation, and compaction without source mutation/disposal. Full suite: 333 passing tests. The new tests are included in CI.

Fixed-pose raw RGBA comparison, 1885 by 1060, reduced motion, matched baseline and candidate:

| Context | SHA-256 |
| --- | --- |
| WebGL 2 | `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7` |
| WebGL 1 | `79fe9a8b30b92a2e60a988f0260b330d368ce1d926aa5faf6987cd47060b4702` |

## Measured scope

Isolated Node factory timing: pinned Three, equivalent VM contexts, eight warmups each, 32 alternating samples per side. Median 2.06615 to 1.35110 ms; ranges 1.6839–3.3664 and 1.1381–1.7849 ms. This excludes snow, batching and rendering.

Actual foreground Chromium, CPU 4x, latency 120 ms, throughput 1,250,000 B/s, no worker, fresh URL prefix per visit. Timer stops immediately when the model factory returns, before diagnostic traversal. All visits retained balanced quality and the same mesh count.

| Visit | Factory (ms) | Child scene ready (ms) |
| --- | ---: | ---: |
| Before 1430 | 44.7 | 5219.2 |
| After 1431 | 41.0 | 5283.4 |
| After 1432 | 42.8 | 5265.0 |
| Before 1433 | 44.2 | 5235.9 |
| Before 1434 | 42.5 | 5209.5 |
| After 1435 | 41.1 | 5291.1 |

Median model construction: 44.2 to 41.1 ms. Whole-scene readiness was slightly slower in these samples (5219.2 to 5283.4 ms); no total-load improvement is claimed. The accepted benefit is reduced duplicate allocation and model construction work with identical output, rather than a major loading-speed change. The diagnostic hook is loopback-only and absent from production HTML. Browser CPU/network/media overrides were reset and the temporary tab closed.

Domestic hosting/routing was not changed. Limits remain documented in the [domestic access audit](domestic-access-audit-20261206.md); client-side CPU improvements cannot make an unreachable origin universally accessible.

## Published acceptance

Feature `4810fd6c` merged the current observation data and was published as `6e4fc1975370ec24709e23cf3cc7de5d56a285d5`. Pages run `47702506096`, job `146249518217`, completed verification and deployment successfully. Public app/frame/worker responses were HTTP 200 with the expected runtime hashes and worker version.

Live browser acceptance confirmed app `3fdb16700ab0` and field `64d2abea99bc`, full-quality Mission, Close view, A02 station update with ready branding, Network ready, and return to ready Mission. No captured page errors. The Earth renderer retained the original balanced profile and precompiled surface. The local probe server was stopped and temporary tabs closed.
