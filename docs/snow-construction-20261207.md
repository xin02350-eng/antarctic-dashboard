# Exact snow construction with less synchronous work

Baseline `77ef6402`. Candidate app `7c81e0982f14`, Field `f588d95f35f3`, unchanged Earth `d0829cf13d15`, worker `a07e11a9074080d9f2a0`. Only the Field iframe revision advances to `20261207r`; Earth remains `20261207q`. This prevents an old HTTP-cached frame document from selecting the previous runtime.

## Work removed and preservation

All snow patches repeatedly evaluated the same integer noise lattice. A construction-local bounded Float64 cache retains the exact original double values, using a separate validity byte so zero values are cached correctly. Its 96 x 64 region covers the ordinary deposits; out-of-range samples retain the original sine/hash expression. The temporary arrays occupy 55,296 bytes and are not retained by the returned group/patches.

The sealed underside uses a constant seating allowance and color. It no longer computes upper-surface edge, grain and ridge values that its output never used. Upper-surface arithmetic, surface callbacks, sample coordinates, ordering and all geometry/material settings remain unchanged. No new image, shader, timer, renderer, runtime request or animation loop is added. The Field runtime grows by 228 raw / 65 gzip bytes; the app's revision-only change adds two gzip bytes in this build.

An unmodified original factory from `77ef6402` is retained as a test-only reference. Paired real Three r128 construction compares every position, normal, UV, color and index byte, patch order, parent name, shadow flags and material ownership. Current rectangular, legacy triangular and an expanded 18-face/12-panel fixture match. The expanded fixture exercises noise outside the bounded cache. A separate counted run verifies that sine calls are below 15% of the original during actual ordinary snow construction. The new tests are included in CI; the complete local suite passes **408 tests**.

The CPU-only `scripts/benchmark-snow-construction.cjs` alternates the two factories in equal VM environments, excluding model creation and disposal from timing. Its results are diagnostic rather than browser-load estimates; browser measurements below are the relevant presentation evidence.

## Browser observations

In-app Chromium, foreground, reduced motion, CPU 4x, 120 ms latency, 1,250,000 bytes/s, worker unavailable. Both variants use the same diagnostic wrapper; it records actual createPolarSnow duration and the first fully mapped draw with the original mark ready. The fixture is never imported by production. Root timing includes parent navigation and iframe startup, ending after that branded draw; it is not FCP.

One fresh-prefix cold pair measured snow construction 48.2 to 26.9 ms and root complete presentation about 5688.7 to 5560.8 ms. Downloads dominate that pair, and one pair is insufficient to claim a stable cold-load reduction.

After priming each prefix, the following alternating visits reconstructed the scene from cached resource bytes (all child resource transferSize values were zero):

| Visit order | Variant | Snow construction (ms) | Root complete branded draw (ms) |
| --- | --- | ---: | ---: |
| 1 | Original | 69.1 | 1324.1 |
| 2 | Candidate | 29.4 | 1184.0 |
| 3 | Candidate | 42.4 | 1271.8 |
| 4 | Original | 48.3 | 1164.8 |
| 5 | Original | 58.0 | 1334.2 |
| 6 | Candidate | 28.6 | 1083.7 |

Median snow construction: 58.0 to 29.4 ms. Median complete presentation: 1324.1 to 1184.0 ms. Host scheduling/driver variation remains evident; this is not a universal 10.6% speedup, an FPS improvement or a domestic-ISP measurement. The existing program/draw budgets are unchanged: the fully ready Field still uses 18 programs and 39 model draws.

## Rendered fidelity

Actual original/candidate 1885 x 1060 hero-wide RGBA hashes match in both pinned renderer paths:

| Renderer | Original and candidate raw RGBA SHA-256 |
| --- | --- |
| WebGL 2 | `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7` |
| WebGL 1 | `79fe9a8b30b92a2e60a988f0260b330d368ce1d926aa5faf6987cd47060b4702` |

The final revision-stamped parent loaded Field `20261207r`, reached full quality, opened the original ready precompiled Earth, then returned to the same Field document/performance origin. The visible scene retained its balanced tier, 39 model / 57 total draws and original branding. One previously observed source-less MutationObserver diagnostic was captured; no clean-console claim or site attribution is inferred. CPU/network/media overrides were reset, temporary QA tabs closed and the loopback server stopped.

UI, texture bytes/dimensions, model topology, camera composition, accumulated snow, environment, render budgets, data access and Earth behavior are unchanged. No server/domain purchase or domestic endpoint was introduced; first-origin access retains the [documented boundary](domestic-access-audit-20261206.md).

## Published acceptance

Feature `eda78b9d` was published after merging the latest observation commits as `219e0bafbbeddb0014e17983a9234b7eca214d13`. One ordinary push raced a new observation commit and was rejected; fetching/merging the data-only update allowed a normal fast-forward push. No force push or data rollback was used. Pages run `47759289266`, job `146429759549`, completed every verification, artifact and deployment step successfully.

Public root/canonical/Field entry documents, worker and all three runtime bundles matched the complete local normalized SHA-256 values. Live browser loaded app `7c81e0982f14`, Field `f588d95f35f3` and unchanged Earth `d0829cf13d15`. Field reached full quality with original mark/scene budgets; Network reached ready with its precompiled surface. Returning to Mission retained the exact original first-draw timestamp (`1303.4` ms within that child document), ready branding and full quality, proving that the already-loaded frame was retained. Public captured errors were empty in this session. These live values are smoke acceptance, not a new comparative timing or FPS claim.

Temporary tabs were closed, all emulation reset, probe process stopped and tracked release files left clean. No production diagnostics or unrelated runtime candidates were staged.
