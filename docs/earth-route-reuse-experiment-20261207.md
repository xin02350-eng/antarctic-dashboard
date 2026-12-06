# Rejected Earth route construction candidate

Baseline `fec346c5`. This experiment was not adopted. Production source, generated entries, runtime manifest and worker were restored to that baseline; no release or visual change is required. The unapplied [source/test patch](earth-route-reuse-candidate-20261207.patch) is retained for reproducibility. Candidate-only untracked runtime files are not staged.

## Candidate

Hoist identical spherical-interpolation sine values outside coordinate calculations. For the two tube layers of each route, compute the same Frenet frame once, copy its vectors for the second geometry, and restore the original curve method in finally. Both tube geometries retain separate arrays and original parameters/path identity. Pinned Three r128 only; other revisions use original constructors. Candidate app `8facb1c83b73`, Earth `0c02ead3e589`, unchanged field `92445087a22e`, worker `412f07300d56d7f65c01` were local test outputs only.

Four candidate tests passed: original double route coordinates for project/polar/coincident/antipodal/random routes and zero/fractional segment counts; complete position/normal/UV/index bytes for both tube radii; one frame computation with independent arrays; original/inherited method restoration, other-revision behavior and constructor failure cleanup. These tests are archived in the unapplied patch, not active after restoring the source.

## Isolated construction timing

Pinned Three, original/current route factories in equivalent VM contexts sharing Math. Recreate both curves and all four tube geometries on every sample. Eight warmups per side, 32 alternating samples per side, disposal after the timed region. Original median 1.09005 ms (0.8482–2.0859); candidate 0.90035 ms (0.6865–1.4031). Absolute warm Node saving is about 0.19 ms.

## Actual browser results

Foreground Chromium, CPU 4x, latency 120 ms, 1,250,000 B/s, reduced motion, fresh prefix per visit, no scene worker. The local diagnostic wraps the real route factory and TubeGeometry constructors and reports their durations without production imports. Initialization-to-shaders is runtimeStartMs to shaderWarmMs; mapped readiness is from parent navigation to the child ready draw.

| Visit | Routes plus tube constructors (ms) | Initialization to shaders (ms) | Mapped ready from parent (ms) |
| --- | ---: | ---: | ---: |
| Before 1801 | 20.0 | 111.1 | 1987.6 |
| After 1802 | 15.6 | 99.5 | 1997.3 |
| After 1803 | 16.8 | 104.9 | 2028.9 |
| Before 1804 | 15.2 | 105.4 | 1986.2 |
| Before 1805 | 16.9 | 104.2 | 2009.7 |
| After 1806 | 13.9 | 97.8 | 2053.5 |

Median routes/tubes 16.9 to 15.6 ms; initialization-to-shaders 105.4 to 99.5 ms. Whole-scene median 1987.6 to 2028.9 ms, with visible parent/iframe startup variation. This does not establish a stable overall speedup or a universal regression. The CPU saving is too small to justify the temporary method wrapper, additional source and delivery bytes for the current loading goal, so the production candidate was restored. No browser pixel comparison or publication acceptance is claimed for the rejected candidate.

Browser CPU/network/media overrides were reset and the temporary tab closed. The existing local fixture retains the route/tube timing fields to guide further investigation. No hosting, domain, routing, data, model, material or UI change was adopted. Domestic origin limits remain documented in the [access audit](domestic-access-audit-20261206.md).
