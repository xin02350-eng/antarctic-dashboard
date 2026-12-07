# Prepare additional final materials during the image wait

Baseline `1e082415`, app `47fc0ce76d06`, Field `e949c3ec73f9`. Final app `ea8bddbd0473` only advances the Field document query from `20261207u` to `20261207v`; Field becomes `6bd0413a4808` (+2172 raw / +374 gzip bytes). Terrain `ff8b5ecab457`, Earth `f6d45b907dcb`, all model/image/shader source, UI templates, CSS, cameras and rendering budgets are unchanged. Static worker `f68e679507c0e0c94d0a`: 23 resources, 7,781,670 bytes.

## Behavior

The existing model-program warm-up remains. While original detail images are still pending, an optional idle callback can additionally compile final sky/weather materials and later mapped snow. Unmapped terrain/apron/sky and not-yet-decoded images are excluded; no placeholder texture or temporary shader variant is used. Detached shallow object copies share the original immutable geometry/materials, environment and fog; copied lights retain their original flags. Live objects are not moved or modified.

Eligibility is pinned r128, preferred renderer with capabilities, active visible desktop frame, reflection ready and native idle scheduling/cancellation support. WebGL2 and WebGL1 are both supported. The callback rechecks visibility/readiness before work; completion or visibility loss cancels the pending callback. If all materials become ready first, normal rendering proceeds immediately without waiting for optional work. Unsupported APIs, scheduling/cancellation errors and optional driver failure retain ordinary rendering. Prepared objects are tracked once; no extra animation loop, draw, image upload, observation request or visible control is introduced.

## Controlled browser measurements

One native Chromium browser, fresh loopback prefix per visit, 120 ms latency, 1,250,000 B/s throughput, CPU4, unchanged balanced quality. First draw is wall time inside the original renderer.render call, including driver waits; it is not an isolated GPU timer. Parent mapped-ready time ends at the child visibility marker, not CSS fade completion. No scene cache worker or production fault injection is used.

| Visit | First mapped draw (ms) | Parent to mapped-ready (ms) | Final programs |
| --- | ---: | ---: | ---: |
| Before 12001 | 111.5 | 6179.5 | 18 |
| After 12002 | 75.4 | 6018.7 | 18 |
| After 12003 | 64.4 | 5959.2 | 18 |
| Before 12004 | 133.7 | 6127.6 | 18 |
| Before 12005 | 104.0 | 6029.2 | 18 |
| After 12006 | 86.6 | 6096.8 | 18 |

Median mapped draw: 111.5 to 75.4 ms. The optional work ran in two active, displayed idle batches, approximately 10.4–15.0 ms then 15.1–19.9 ms; program count progressed 10 → 14 → 15 → 18. There was no extra unused final variant set. All visits eventually reached ready branding; the first mapped frame of After12006 still used the existing text fallback before its artwork arrived. Branding is not a new readiness requirement.

Mapped-ready medians were 6127.6 and 6018.7 ms, with overlapping ranges and image-transfer variation. Largest child self tasks were baseline 166/263/153 and candidate 175/163/156 ms, so no elimination of long tasks is claimed. The accepted benefit is moving necessary work out of the first mapped draw during a real image wait, not a universal overall-loading percentage.

Fast local delivery/CPU4 samples had no optional compilation. Four initial child-relative readiness samples were before 965.8/1008.3 and candidate 1087.8/1024.4 ms; further root-relative samples were before 1229.8/1172.7/1120.6 and candidate 1216.5/1080.8/1215.9 ms. Existing model warm-up sometimes ran and sometimes was bypassed because all maps were already ready, changing first-draw concentration. These variable fast-path samples do not establish a speedup. The cold measurement build was `fa3d71469db7`; final code adds optional-API failure handling and avoids cancellation calls when no job exists.

## Fidelity, visibility and recovery

Actual prepared-path first-frame RGBA at 1874 × 1066, reduced motion, matched baseline exactly:

| Context | SHA-256 |
| --- | --- |
| WebGL2 | `9397871db9e87d1a93c2d6c4c4b95a29fdd6ed4e54214d10c97e43fd6cfa3283` |
| WebGL1 | `a5268d57aa5bc9f984af18cec4a45fd13638b6eaf4d6235477a03f27b353a0bb` |

Both candidate pixel runs recorded actual extra compilation in active displayed frames, including the later snow batch. A rapid departure after model preparation, while detail maps were still downloading, reached ready Network and returned to the same WebGL2 hash. Accumulated extra-compile records were active/displayed; none ran hidden. The diagnostic provider could not inspect the hidden child directly, so records were read after return. Native context loss/restoration also returned ready/full quality and the exact WebGL2 hash.

Five additional tests cover final-material selection, hierarchy/geometry/material preservation, no draw/upload, later mapped snow, duplicate suppression, idle cancellation, visibility/completion/mobile/no-API paths, optional API/driver errors, ready-frame cancellation without layout reads and no material-wait RAF polling. The isolated frame harness now includes the new task state; its initial missing-variable failures were test-fixture omissions, then fixed and rerun. Full suite: **447 passing tests**. Terrain source, runtime AST/bundles, home entry, legacy fonts, static cache and whitespace checks pass. Both affected test files are required by CI with explicit triggers.

The local server and temporary tabs were stopped/closed; CPU, network and media overrides reset. Diagnostic markers remain test-only. No domestic host/domain/mirror or VPN/proxy setting changed. Original image transfer and first-origin reachability remain limits of the current overseas hosting.

## Published acceptance

Feature `7f406946` merged current observations and was published as `9ebd0472926f5d694b56d336b0554a2b9bb38b01`. Pages run `47815085246`, job `146615080535`, completed all verification, feed generation, artifact and deployment steps successfully. The public index, network, canonical and Field entries, static worker and all four runtime files match their complete normalized local hashes.

The public browser loaded app `ea8bddbd0473`, Field document `20261207v` and ready/full-quality Mission with prepared terrain and loaded branding. A02 selection and English/Chinese switching remained functional; A01 was restored. Returning to Network retained Earth's exact `784.3` ms first-draw marker. No diagnostic script was present and the captured public error/warning log for this visit was empty. These acceptance markers are not a controlled public-origin loading benchmark. The temporary tab was closed and no probe process, browser override or manual takeover remains pending.
