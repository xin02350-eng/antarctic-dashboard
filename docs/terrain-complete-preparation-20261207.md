# Reuse already-ready complete terrain buffers

Baseline `e6bc9e3a`, app `f320134ea367`, Field `bb7184872b1b`, terrain worker `7449ce4cef42`. Final candidate app `6b77cfd2e909`, Field `e949c3ec73f9`, worker `ff8b5ecab457`; Earth remains `f6d45b907dcb`. Field document revision advances from `20261207t` to `20261207u`. Static worker `7152f45f5689940279db`, 23 resources, 7,779,127 bytes.

## Behavior

The existing bounded preparation worker already calculates exact heights. It can now also prepare positions, normals, UVs and opaque/apron index buffers for the initial render budget (192 segments normally, 128 on the existing low-memory/core profile). Alternative budgets retain the existing smaller height-only grids and immediate native geometry construction. No new dependency, standalone fetch, renderer, GPU operation, animation loop or observation request is introduced. The worker bundle grows from 1,239 to 2,124 gzip bytes.

The new pure geometry helper matches pinned r128's triangle order, Float32 rounding after every normal accumulation and reciprocal-length normalization. Main-thread receipt checks bounded typed-array shapes, finite values, index bounds, source identity and protocol version. A visible desktop scene consumes only a complete, already-ready matching result, synchronously. Missing, rejected, late, unsupported and mobile cases retain the original construction; a late result never replaces a current ground mesh. Existing 2-second worker deadline, cancellation and source/axis checks remain.

Typed attribute constructors copy each selected buffer into the scene realm. This keeps parent preparation data immutable and gives r128 local Uint16 arrays: its WebGLAttributes implementation selects index types using instanceof and otherwise defaults to FLOAT. An early direct-buffer candidate had matching CPU hashes but different GPU pixels, so it was not accepted. Local Float32/Uint16 attribute construction and original attribute version state restore exact pixels.

Maximum retained parent typed arrays are 2,147,432 bytes with the 192-segment geometry, or 1,242,216 bytes with the 128-segment geometry. The existing height-only total was 513,096 bytes. Preparing all three complete meshes was tested but not retained; the final worker only allocates a full mesh for the initial budget. The visible scene still owns its normal terrain buffers. Source images, models, cameras, lighting, shaders, renderer budgets, copy, CSS, data freshness and all user controls remain unchanged.

## Final controlled measurements

Native Chromium on loopback, CPU 4x, ordinary fast local delivery, new URL prefix per visit. Network is opened first; its existing background preload completes the Field image lane before the first Mission click. No scene cache worker is installed by this diagnostic server. All visits preserve balanced quality and loaded branding. Times are milliseconds; results cover this browser and workload, not all computers or domestic ISPs.

| Visit | Mission click to ready | Environment construction | Scene initialization | Longest child self task |
| --- | ---: | ---: | ---: | ---: |
| Before 10001 | 933.3 | 55.0 | 197.3 | 200 |
| After 10002 | 924.1 | 10.7 | 107.5 | 114 |
| After 10003 | 756.0 | 10.4 | 124.6 | 127 |
| Before 10004 | 762.7 | 49.0 | 154.9 | 157 |
| Before 10005 | 896.6 | 57.8 | 167.9 | 176 |
| After 10006 | 714.6 | 14.3 | 135.4 | 142 |

Medians: Mission 896.6 to 756.0 ms; environment 55.0 to 10.7 ms; initialization 167.9 to 124.6 ms; longest child self task 176 to 127 ms. First draw still varies with shader preparation: the last candidate compiled no separate model program set and spent 148.3 ms in its first mapped draw, versus 79.0–98.4 ms in the baseline samples. This change does not eliminate every long task.

Earlier all-mesh candidates showed unstable total switching time despite reduced environment work; their timings are not the final acceptance table. A separate CPU4/120 ms/1,250,000 B/s cold pair with that earlier candidate was 5878.2 vs 5869.7 ms, while initialization was 172.7 vs 134.7 ms. Large original image transfer still dominates cold slow-network access. No stable cold-load or Network first-load percentage is claimed.

## Fidelity and recovery

All three grid sizes match real r128 vertex, normal, UV, core and apron bytes. Existing tests also exercise the actual bundled environment, no native plane construction on a ready result, unchanged height-only fallback, local typed-array ownership, malformed buffers, lifecycle/deadline behavior and bounded input. Full local suite: **439 passing tests**. Terrain source, runtime AST/bundles, home entry, legacy fonts, cache generation and whitespace checks pass.

Root first-frame RGBA, 1874 × 1066, reduced motion:

| Context | Baseline and accepted candidate SHA-256 |
| --- | --- |
| WebGL 2 | `9397871db9e87d1a93c2d6c4c4b95a29fdd6ed4e54214d10c97e43fd6cfa3283` |
| WebGL 1 | `a5268d57aa5bc9f984af18cec4a45fd13638b6eaf4d6235477a03f27b353a0bb` |

A real worker-src 'none' CSP run reached ready/full quality with native terrain and the same WebGL2 hash. A 750 ms late worker run also reached the same hash using native terrain; after the worker response completed, its original 496.4 ms first-draw marker and native source remained unchanged. These probes use only loopback diagnostics and never inject faults into production.

All temporary tabs and three loopback servers were closed/stopped; CPU, network and media overrides were reset. Previously seen source-less MutationObserver diagnostics appeared during some local runs and are not attributed to the site without a source. The existing domestic first-origin limitation remains: these CPU changes cannot make an unreachable overseas origin universally accessible, and no server/domain/mirror was added.

## Published acceptance

Feature `4d7583f5` merged current observations and was published as `aa46870684d8fe6615463cb91b77b2a708f8b905`. Pages run `47806450010`, job `146585513712`, completed all checks, feed generation, artifact and deployment steps successfully. The public index, network, canonical and Field entries, static worker and all four runtime files match their complete normalized local hashes.

The public browser loaded app `6b77cfd2e909`, ready precompiled Network, and ready/full-quality Mission with prepared complete terrain and branding. Hardware's instrument scene independently reused the same parent preparation and reached full quality, confirming owned scene copies. A02 selection and English/Chinese switching worked; A01 was restored. Returning to Mission retained its exact `840.6` ms child first-draw marker; returning to Network retained `1141.9` ms. The captured public error/warning log for this visit was empty. These markers establish functional acceptance and reuse, not a faster public-origin latency benchmark. The temporary tab was closed and no browser override, probe server or manual takeover remains pending.
