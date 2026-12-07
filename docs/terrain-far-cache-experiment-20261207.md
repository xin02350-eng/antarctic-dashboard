# Far-terrain cache candidate: not adopted

Baseline `5a4c00ec`: app `7c81e0982f14`, Field `f588d95f35f3`, Earth `d0829cf13d15`, worker `a07e11a9074080d9f2a0`. The candidate was local only: Field `b1a16d6691ed`, worker `48011d956fc23cf48a39`. It is not deployed. The [unapplied source/test patch](terrain-far-cache-candidate-20261207.patch) preserves the exact experiment.

## Candidate and CPU controls

An additional 8192-slot Float64/Uint32 tagged cache retained the original hash values for integer lattice points outside the existing near-field cache and within [-512,512) on each axis. Full keys checked collisions, zero hash values remained valid entries and samples beyond that range retained uncached evaluation. Added arrays: 98,304 bytes per Field realm. The existing near-field cache and all formulas were unchanged.

Three new local tests passed: negative/boundary/collision/zero results; bounded storage and uncached far-out samples; and every balanced-grid double height against the original arithmetic. Existing axis/normal/UV byte tests and noise tests passed too (seven relevant tests total). For the exact 37,249-vertex balanced grid, sine evaluations fell from 307,988 to 229,508. Prototype VM height-sweep time was about 93.5 to 83.7 ms. These VM results did not establish actual browser improvement.

A separate CPU-only normal-array prototype matched original normal arrays at five grid sizes and measured 2.44 to 0.64 ms for the 192 grid in warmed Node. It was not integrated into the production source or browser candidate; no complete scene speedup or compatibility claim is made for it.

## Actual browser results

Foreground in-app Chromium, CPU 4x, 120 ms latency, 1,250,000 bytes/s, reduced motion, worker unavailable. Both sides used the same existing diagnostic wrapper. Terrain timing ends at entry into computeVertexNormals, so it measures plane construction/transform/height work rather than normal calculation. Root presentation ends after the first fully mapped draw whose original mark is ready, including parent/iframe startup.

Fresh-prefix alternating cold visits:

| Visit | Variant | Terrain phase (ms) | Root complete branded draw (ms) |
| --- | --- | ---: | ---: |
| 3001 | Original | 71.9 | 5655.9 |
| 3002 | Candidate | 69.2 | 5563.2 |
| 3003 | Candidate | 74.2 | 5594.6 |
| 3004 | Original | 57.9 | 5589.8 |
| 3005 | Original | 61.5 | 5624.0 |
| 3006 | Candidate | 63.2 | 5590.2 |

Median terrain phase worsened from 61.5 to 69.2 ms despite fewer sine calls. Root medians of 5624.0 and 5590.2 ms differed by only about 34 ms in a transfer-dominated series, with visible scheduling variation.

The first two attempted cached visits still transferred scene bytes (candidate 4,222,680; original 49,434) and are excluded from cached timing. Subsequent visits reported zero child resource transfer:

| Order | Variant | Terrain phase (ms) | Root complete branded draw (ms) |
| --- | --- | ---: | ---: |
| 1 | Original | 77.1 | 1315.0 |
| 2 | Candidate | 89.0 | 1141.4 |
| 3 | Original | 76.2 | 1142.5 |
| 4 | Candidate | 95.4 | 1089.9 |

The candidate's terrain phase was again slower. Whole-presentation variation, particularly surrounding initialization, prevents attributing the lower total samples to this slower phase. The experiment does not establish a repeatable end-to-end gain. Fewer mathematical calls alone are insufficient reason to add memory and more runtime branches, so the candidate was rejected.

## Restored state

Production source, entries, runtime manifest and scene worker were restored to the baseline; new candidate tests remain only in the unapplied patch. Rebuilding reproduced all baseline runtime hashes and worker version above. The complete restored suite passed 408 tests, the archived patch passed `git apply --check`, and tracked runtime/source files were clean. No normal algorithm, cache, quality setting, model, texture, visible UI or data behavior is changed by this experiment. No candidate browser pixel equivalence or publication acceptance is claimed. All browser CPU/network/media overrides were reset, temporary tabs closed and the loopback server stopped.

Initial origin reachability still has the [existing domestic-access boundary](domestic-access-audit-20261206.md). Further work should target measurable delivery/initialization bottlenecks rather than choosing this cache from its VM-only result.
