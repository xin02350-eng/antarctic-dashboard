# Reuse already-ready exact terrain data

Baseline `cf8ff5bc`. Release app `405ad2acd68d`, Field `bb7184872b1b`, optional terrain worker `7449ce4cef42`, unchanged Earth `f6d45b907dcb`, static worker `5739cc43ed8da5303e8f`. Field frame revision `20261207t`; Earth remains `20261207s`.

## Behavior and bounds

An optional same-origin worker prepares the three existing terrain grids independently. The parent retains at most three Float64 height/axis results (513,096 raw array bytes total). It creates no renderer, canvas, iframe, observation request or polling loop. Preparation requires a visible desktop with at least four reported logical cores, Worker support and no data saver/2G constraint. Explicit/detected mobile clients retain the native path. A two-second deadline, errors and pagehide terminate pending work. Results never retain a child-frame object.

The Field uses a result only if it is already present, the pinned renderer is r128, the parent bridge version is known, the pure-program signature matches and every actual warped axis value matches exactly. Missing, late, unsupported, incompatible or blocked preparation immediately uses the original synchronous calculation. There is no promise/await, worker deadline or extra animation frame in scene construction. A late result does not update an existing terrain. Custom grid sizes remain native.

Pure height/noise code is generated directly from the environment source by `scripts/build-terrain-height-source.cjs`. Run that builder before the ordinary runtime/home/cache builders; CI checks it before runtime validation. The fourth runtime contains only that exact program and its bounded protocol handler. The signature compares the actual four mathematical function sources and cache shape, and matches between the printed Field and worker programs. Unit/browser controls verify equality rather than assuming that formatting or worker support proves it.

The small parent bridge is embedded exactly in the existing HTML head. All current critical scene preload requests are issued before optional preparation begins. This avoids the earlier request-order contention; the ordering and bootstrap identity are tested. The immutable worker URL is generated from its real content hash and included in the verified static cache. Build printing remains compress:false/mangle:false with AST checks. Worker payload is 2575 raw / 1239 gzip bytes; app/Field printed payload increases are small, and the early bridge adds about 3.6 KB raw HTML per entry. No extra library or external origin is used.

UI, copy, typography, card effects, models, textures, shader/material settings, quality tiers, orbit speed, chart/data access and station/language behavior are unchanged. Terrain-source metadata is nonvisual. This is an initialization optimization, not a steady-state FPS change or a universal first-load speedup.

## Native CPU switching evidence

Foreground in-app Chromium, native CPU, reduced motion, 120 ms latency / 1,250,000 bytes/s, worker cache unavailable. Enter Network, wait for its normal next-scene asset preparation, then select the real Mission link. End only after the first complete branded Field draw. All child resource transferSize totals were zero during the switch; each cohort constructs a fresh scene document.

| Visit | Variant | Terrain transform/height phase (ms) | Complete switch (ms) | Initial scene self long task (ms) |
| --- | --- | ---: | ---: | ---: |
| 3901 | Original | 19.8 | 494.4 | 97 |
| 3902 | Prepared | 2.1 | 451.4 | 69 |
| 3903 | Prepared | 2.7 | 472.3 | 78 |
| 3904 | Original | 15.6 | 480.9 | 85 |
| 3905 | Original | 14.7 | 473.9 | 82 |
| 3906 | Prepared | 2.5 | 439.7 | 80 |

Median complete switch: 480.9 to 451.4 ms. Median terrain phase: 15.6 to 2.5 ms. These are controlled samples on one host, not guaranteed times/percentages for all computers, ISPs or every visit order.

## Cold-entry and missed preparation controls

The earlier app-only launch frequently finished too late; early head launch improved readiness, but launching before critical requests caused transfer contention. Neither intermediate ordering is shipped.

Final critical-request-first cold Mission series, CPU 4x / same network / reduced motion: original complete times 5665.0 / 5576.8 / 5549.1 ms; candidate 5586.4 / 5582.5 / 5605.2 ms. Every candidate used prepared data. Terrain medians fell from 74.7 to 8.1 ms and initial scene self long tasks from 317 to 273 ms. Complete medians were 5576.8 and 5586.4 ms, so this does not establish a cold-load speedup. Main-thread CPU emulation does not equally slow dedicated workers; its results are not physical weak-CPU benchmarks.

Native CPU hot-resource reloads sometimes initialized before the worker message was processed and correctly used native heights. Original root-complete samples were 511.8 / 509.9 / 586.5 ms; candidate 519.3 / 759.7 / 429.4 ms, all with zero child transfers. No hot-reload speedup is claimed from that variable series.

Separate native-CPU Network cold controls (same network/reduced motion) produced original 1666.7 / 1783.0 / 1733.8 ms and candidate 1647.7 / 1638.2 / 1689.4 ms. FCP samples were original 464 / 468 / 524 ms, candidate 456 / 460 / 508 ms. No material regression was observed in that small control, and no general Network speedup is attributed to this Field preparation.

## Fidelity, failures and compatibility

Nine added tests cover exact generated source/minified signatures; all three grids' axes, Double heights, complete Float32 positions/normals/UVs/indices; actual environment consumption with zero repeated sine work; immediate signature/axis/version fallback; bounded buffers; constrained/mobile/unknown-core environments; malformed/nonfinite/oversized data; constructor failure, timeout, late events and BFCache disposal; exact inline bootstrap and critical-preload ordering. Full local suite: **419 passing tests**.

Actual Network-to-Mission raw RGBA controls at 1874 x 1066, explicitly observing terrainSource=prepared in the candidates:

| Renderer | Equal original/candidate RGBA SHA-256 |
| --- | --- |
| WebGL 2 | `9397871db9e87d1a93c2d6c4c4b95a29fdd6ed4e54214d10c97e43fd6cfa3283` |
| WebGL 1 | `a5268d57aa5bc9f984af18cec4a45fd13638b6eaf4d6235477a03f27b353a0bb` |

A real `worker-src 'none'` response policy produced the original ready/full-quality native scene and the same WebGL 2 hash. Delaying the worker response 750 ms also used native terrain; after the asset arrived, terrainSource and first-draw timestamp stayed native/unchanged and the same image hash remained. These intentional restrictions are local controls, not production failures.

The real generated static worker installed/activated. With HTTP cache disabled and page network emulated offline, both scenes reloaded successfully. All loopback servers were then actually terminated; a newly opened cached Network page and newly created Field still reached ready/full quality, with terrainSource=prepared. Observation requests remained excluded and showed their existing connection-error state while that origin was stopped. This proves cached presentation/recovery on the tested origin, not offline live data, offline first access or nationwide source reachability.

All test tabs were closed, emulation restored and four probe servers stopped. No APK or mobile layout was changed. Initial origin access retains the [existing domestic boundary](domestic-access-audit-20261206.md).

## Published acceptance

Feature `ec796509` merged the current observation update and was published as `a965c26dad026f7466d6ba80af627b4aa3a858a3`. Pages run `47772568106`, job `146472191159`, completed every verification, artifact and deployment step successfully. The first status-read request failed transiently; the same head was read again successfully, without restarting deployment.

Public root/network/canonical/Field entry files, static worker and all four runtime bundles matched their complete normalized local hashes. Live browser loaded app `405ad2acd68d`, Field `bb7184872b1b`, and unchanged Earth `f6d45b907dcb`. Network-to-Mission used terrainSource=prepared and reached full quality with ready branding, 39 model draws and the original balanced budget. Returning to Network retained its exact initial `708.9` ms first-draw timestamp, confirming frame reuse. Current observations (16,625 A01 records during the check) and all three project locations remained visible. Captured public errors were empty. These live timestamps are acceptance metadata, not a comparative public timing/FPS claim.

Temporary public tabs were closed. All local probe processes and emulation overrides had already been stopped/reset; no diagnostic fixture is imported by production.
