# Build identical snow buffers with less main-thread work

Baseline `eea63f49`. Field `6bd0413a4808` becomes `cf32dddf0ce1`: 93,984 to 95,257 raw bytes and 27,234 to 27,521 gzip bytes. App `9b71eddcfad1` becomes `41cc4f6cf6b0` only to advance the Field document query from 20261207v to 20261207x, with identical raw/gzip sizes. Terrain `ff8b5ecab457` and Earth `1b4ad073c19d` remain identical. The standalone observatory advances only its snow-source query to the same revision. Worker `c1401e58bd69f4278cdc`: 23 resources, 7,781,974 normalized bytes.

No model shape, snow density/thickness, material, shader, texture, normal, UV, index, lighting, camera, render budget, animation, DOM layout, CSS, copy, data path, access rule or control is changed. There is no new request, worker, timer, wait or retained geometry cache. This follows the already shipped lattice/pruning optimization, not a replacement snow design.

## Construction

Each closed deposit has two layers on the same deterministic surface. Compute that surface once per vertex. Preserve its base y in a temporary Float64Array before applying the separate top/bottom offsets; reuse x/z without further arithmetic. In the pinned r128 path, write directly into the final native Float32BufferAttribute/Uint16BufferAttribute buffers (with the matching Uint32 constructor available for a larger grid), avoiding growable intermediate number arrays and attribute-constructor copies. The bottom layer's x/z conversion remains exactly the same final Float32 value; y is rounded only after its original distinct offset. Original triangle order and native computeVertexNormals remain unchanged.

Unknown Three revisions or missing numeric index constructors keep the original array-backed construction path. The ordinary project allocates 37,248 temporary bytes of base-height doubles across all deposits; these are not retained after construction. Final buffer types, metadata and bytes are unchanged. No peak-heap saving or frame-rate percentage is inferred without a heap/GPU measurement.

The existing original-factory comparison covers rectangular, legacy triangular and expanded 18-face/12-panel models, including noise outside the lattice cache. Every position, normal, UV, color and index byte matches. It now also verifies attribute/index constructor, version and usage, plus the unknown-revision/missing-constructor path. All **462 tests pass**; terrain source, runtime AST/bundles, home entry, legacy fonts, static-cache generation and whitespace checks pass. Entry/frame markup matches baseline after normalizing only runtime URLs; standalone markup matches after restoring its one query. CI explicitly triggers on the strengthened snow test.

## Measurements

Isolated Node uses equivalent before/after VM factories sharing the same Math and pinned Three, creates the same actual model outside the timed region, alternates order, warms eight times and measures 32 samples per side. Median before 14.4900 ms (13.7997-18.2021), after 8.9201 ms (8.3072-12.1087). A surface-reuse-only prototype measured 14.6918 to 13.2595 ms in a separate sample; the final candidate also uses direct buffers. These are construction timings, not website-load or FPS percentages.

Native Chromium, CPU4, reduced motion, no network throttle, shared loopback asset base to reuse actual HTTP cache, no installed scene worker. Warm both runtime paths once, then take three alternating pairs. Each parent/iframe navigation is new; terrain remains on the same native path in every measured visit. The existing local diagnostic times the real snow factory. It does not wrap or replace the scene's geometry implementation and is not imported by production.

| Visit | Snow construction ms | Root navigation to full-quality ms | Self long tasks ms |
| --- | ---: | ---: | --- |
| Before 18101 | 25.9 | 1193.2 | 318, 120 |
| After 18102 | 19.4 | 1108.2 | 267, 131 |
| After 18202 | 17.2 | 898.2 | 253 |
| Before 18201 | 21.0 | 994.9 | 253 |
| Before 18301 | 26.9 | 1094.9 | 336 |
| After 18302 | 16.8 | 965.6 | 230 |

Snow median 25.9 to 17.2 ms, about 8.7 ms less main-thread construction in this CPU-constrained workload. Full presentation also varied (median 1094.9 to 965.6 ms), including different app/iframe startup and driver scheduling; the entire approximately 129 ms gap cannot be attributed to the approximately 9 ms snow change. Substantial long tasks remain. No universal cold-load, public-origin, network-transfer or overall frame-rate improvement is claimed.

## Actual visual and interaction checks

Normal CPU, fixed existing viewport, reduced motion, original balanced tier. Before/after complete first framebuffer hashes match exactly:

- WebGL2: `9397871db9e87d1a93c2d6c4c4b95a29fdd6ed4e54214d10c97e43fd6cfa3283`.
- WebGL1: `a5268d57aa5bc9f984af18cec4a45fd13638b6eaf4d6235477a03f27b353a0bb`.

Both scenes reach full quality and original branding. Close and top view buttons operate; Network reaches ready and a return to Mission retains the chosen top view. CPU/media overrides were reset, the temporary tab closed and the probe stopped. No new source-less error attribution or empty-console claim is made.

The first source audit confirmed the existing client bootstrap is already deferred and does not hold back inline critical-image discovery. Its delivery/execution policy stays unchanged. The current overseas first-origin boundary remains: no mainland server/domain, alternate public origin, proxy/VPN setting or access guarantee was added. The long-term goal remains active; publication acceptance follows below.

## Published acceptance

Feature `78408a59` was initially pushed as `6936b5973df4283c383b6950d6f0f9bb624d6347`. Its Pages run `47852675831` passed checks and uploaded the artifact, then was cancelled when the scheduled 23:20 data update superseded its deployment. The published descendant `c05c6c00244d17153afc06ecfc8398637392753d` differs only in data.json; its run `47852830725`, job `146745795916`, completed every verification, feed, artifact and deployment step successfully. One status lookup had a transient TLS failure; the existing handles were followed without restarting deployment or weakening TLS.

The three public root entries, Field frame, standalone observatory, worker, runtime manifest, all four runtime files and readable snow source match their complete normalized local hashes. Native public acceptance loaded app `41cc4f6cf6b0`, Field document 20261207x and Field runtime `cf32dddf0ce1`. Field reached ready/full quality with original branding, prepared terrain and balanced quality. A03 station reuse retained the exact `325.8` ms first-draw marker while brandStation became DMS–A03; A01 was restored. Returning to Network retained Earth's exact `2070.1` ms marker, ready buffered geometry and precompiled surface. These are acceptance/reuse markers, not a public timing/FPS benchmark. The captured Network/Mission error/warning list before standalone navigation was empty; no claim is made about every visit or an uncaptured scope.

Standalone observatory requested `polar-snow.js?v=20261207x` and reached ready/full quality with branding. The temporary tab closed, and no probe, browser override, authentication or manual takeover remains pending. The long-term optimization goal remains active.
