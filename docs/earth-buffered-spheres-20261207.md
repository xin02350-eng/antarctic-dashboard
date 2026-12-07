# Exact buffered construction for the two globe spheres

Baseline `d2af808e`. App `ea8bddbd0473` becomes `ae128a0c04d5` only to advance the Earth document query from `20261207s` to `20261207w`. Earth `f6d45b907dcb` becomes `1b4ad073c19d` (+2573 raw / +839 gzip bytes). Field `6bd0413a4808`, terrain `ff8b5ecab457`, surface image, routes, labels, 60-second rotation, controls, shaders, UI and renderer budgets remain unchanged. Static worker `e02e3979208acdcfeb2d`: 23 resources, 7,784,243 bytes.

## Construction

Only the existing full spheres (100/75/75 and 100.7/96/64) use the new constructor, and only with pinned r128 and Reflect.construct support. Their native SphereGeometry prototype, parameters, attribute classes/versions, index order and public methods are retained. Unsupported versions, configurations and missing reflection APIs use the original native constructor. Missing optional helper support also falls back normally.

The helper writes directly into the final native Float32/Uint16 buffer attributes. Column and row trigonometry is cached as full doubles before the original arithmetic and final Float32 rounding; vertex normalization retains the original reciprocal-length operation. This avoids the native intermediate vertex/normal/UV/index number arrays and row-grid arrays. There is no reusable global buffer cache, background task, renderer, extra HTTP request, quality change or resampling. Weak ownership metadata does not retain geometry lifetimes.

The sphere layout follows Three.js r128. Its copyright/SPDX notice is retained in the generated bundle, and the MIT license is included at assets/vendor/three-0.128.0/LICENSE.

## Evidence

Four tests compare every position, normal, UV and index byte, prototype, parameters, attribute classes/versions, groups, range, clones, bounds, ray intersections and seam/pole behavior against the pinned native constructor. They also prove bounded trigonometric calls, independent mutable lifetimes and native fallback for unsupported shapes/versions or undefined/null/incomplete Reflect APIs. The isolated VM test compares parameter values across realms, rather than treating equivalent plain-object prototypes from two VMs as a geometry mismatch.

Full suite: **451 passing tests**. Terrain source, runtime AST/bundles, home entry, legacy fonts, static cache and whitespace checks pass. The new test is required by CI with its own workflow trigger.

Native Chromium, loopback with fast local delivery, CPU4, fresh prefix per visit, identical balanced rendering. The same local constructor wrapper measures each cohort; the candidate wrapper includes the helper call and native buffer setup. The initialization marker is the diagnostic observation of static-transform setup and includes surrounding construction/compile work, not only the sphere phase.

| Visit | Both sphere constructors (ms) | Initialization marker (ms) | Parent to Earth-ready (ms) | Largest child self task (ms) |
| --- | ---: | ---: | ---: | ---: |
| Before 13101 | 14.0 | 100.2 | 896.8 | 125 |
| After 13102 | 4.0 | 73.6 | 1198.6 | 88 |
| After 13103 | 3.6 | 76.7 | 824.7 | 97 |
| Before 13104 | 25.4 | 121.3 | 845.7 | 146 |
| Before 13105 | 10.5 | 75.9 | 1144.2 | 92 |
| After 13106 | 3.4 | 70.0 | 826.3 | 86 |

Median sphere construction 14.0 to 3.6 ms; initialization marker 100.2 to 73.6 ms. Parent-ready ranges overlap substantially, including a slower first candidate visit, so no stable overall-load percentage is claimed. These measurements are not a domestic-ISP or all-device guarantee. An earlier exploratory Node loop on the 100-radius sphere observed approximately 0.955 vs 0.135 ms at its selected central sample; browser evidence above is the acceptance measurement.

Actual first-frame RGBA at 1713 × 790, reduced motion, matched baseline and buffered construction in both WebGL2 and WebGL1:

`070bca6e5ff52246a84b222f6270e7801cb5a2c69d5e55e70a69de4d7b04bd8d`

The browser diagnostic kernel reset once before creating the measurement tab; the first create call explicitly did not execute and was then retried. Temporary tabs were closed, CPU/media settings restored, and the loopback server stopped. Diagnostic constructor wrappers are not imported by production. No server, domain, mirror or network setting changed; the existing overseas first-origin boundary remains.

## Published acceptance

Feature `f11a07cc` merged current observations and was published as `429f09ecd4dbcacb26c2b00e6211a7ce183512cc`. Pages run `47819720140`, job `146630804230`, completed all verification, feed generation, artifact and deployment steps successfully. The public index, network, canonical and Earth entries, static worker, all four runtime files and new license file match their complete normalized local hashes.

The first browser visit used the preceding coherent cached app `ea8bddbd0473`. An ordinary reload selected app `ae128a0c04d5` and Earth document `20261207w`; ready Earth reported buffered sphere construction and its original precompiled surface. Nanjing, Northeast/Harbin and Antarctica labels were present. Polar/network view toggles and a keyboard arrow action remained usable. Mission reached ready branding/full quality; return to Network retained its exact `1147.0` ms first-draw marker and buffered geometry source. These are functional acceptance markers, not a controlled public latency benchmark.

A previously observed source-less MutationObserver non-Node diagnostic was recorded on the initial old-page visit; no empty-console claim or production attribution is inferred. The temporary tab was closed; no browser override, probe process or manual takeover remains pending.
