# Exact terrain-axis coordinate reuse

Baseline `b046a4a4`. Candidate app `a1555412cb2e`, field `994118352651`, unchanged Earth `46b25114cbb1`, worker `b5c566b8093cb637c531`.

The square ground grid repeats each X coordinate across rows and each Z coordinate across columns. Previously every vertex recomputed both nonlinear axis warps. The candidate computes the unchanged expression once per unique axis value, keeps its result in Float64, then uses it for the original height/UV calculation before Float32 position storage. It does not cache a rounded position or change the height/noise formula. Default 192-segment terrain now evaluates 386 axis powers rather than 74,498. Temporary axis arrays total about 3 KB for that grid.

## Precision and compatibility

Twelve configurations, including default/low/economy profiles, clamping and fractional requested segments, reproduce every original Float32 position, UV and normal byte. Triangle partition/index order, shared attributes, opaque foreground and distant blend remain covered by existing tests. There are no model, texture, lighting, camera, render-budget or visible UI changes.

Reduced-motion fixed-pose raw RGBA comparisons at 1885×1060 match before/after:

| Context | SHA-256 |
| --- | --- |
| WebGL 2 | `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7` |
| WebGL 1 | `79fe9a8b30b92a2e60a988f0260b330d368ce1d926aa5faf6987cd47060b4702` |

## CPU observations

An isolated Node comparison loaded original/candidate environment factories in equivalent VM contexts with the same pinned Three implementation. After five warmups per side, 24 alternating-order samples measured from creation of the 300×300 plane to entry into computeVertexNormals (thus including rotation, coordinate warps and height sampling, excluding normals). Baseline median 105.202 ms (103.542–107.933); candidate 92.384 ms (88.452–94.575). These are local warm-cache CPU timings, not browser page-load results.

Actual in-app Chromium: foreground, CPU 4×, 120 ms latency, 1,250,000 B/s, reduced motion, fresh prefix per visit, no worker. Same construction boundary measured through the local fixture:

| Visit | Terrain transform/height (ms) | Fully mapped scene from parent navigation (ms) | Scene self long tasks (ms) |
| --- | ---: | ---: | --- |
| Before 1306 | 75.8 | 5665.9 | 355, 58 |
| Before 1308 | 76.6 | 5720.6 | 344, 56 |
| Before 1311 | 70.7 | 5786.1 | 337, 60 |
| After 1307 | 67.1 | 5743.4 | 322, 56 |
| After 1309 | 67.8 | 5742.3 | 322, 59 |
| After 1310 | 65.8 | 5743.1 | 310, 59 |

Median transform/height 75.8 → 67.1 ms. Whole-scene readiness remained download-dominated with normal variation; this does not demonstrate a general total-load speedup. The selected improvement is fewer exact CPU operations, not delayed presentation or lower detail.

Full local suite: 329 passing tests. The new byte-equivalence/work-count tests are included in CI. Local browser CPU/network/media overrides were reset and temporary tabs closed. The diagnostic plane timer is never imported by the public app.

No server/domain/routing changes. Domestic reachability limits remain those documented in the [access audit](domestic-access-audit-20261206.md); CPU savings cannot guarantee access to an unreachable host.

## Published acceptance

Feature `3ca69e6d` was pushed after merging current observation data as `4cf0818ac8169fe275f6878904b00e4d9eebb06e`. Pages run `47699652696`, job `146240534377`, completed verification and deployment successfully. Public worker HTTP 200 contained app `a1555412cb2e`, field `994118352651`, unchanged Earth `46b25114cbb1` and version `b5c566b8093cb637c531`.

Live browser acceptance loaded those app/field hashes, reached full quality, selected Above, opened Network ready and returned to full-quality Mission with Above retained. Captured page errors were empty. Local probe server was stopped, temporary browser tabs closed and all test emulation overrides reset. The production app imports no diagnostic fixture.
