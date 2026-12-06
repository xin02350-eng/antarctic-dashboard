# Prepare final model programs while detail maps download

Baseline `8cf94d3d`. Candidate app `a405e7e4cf8d`, field `92445087a22e`, unchanged Earth `46b25114cbb1`, worker `065b060ef306cd6b6d3d`. Field iframe/raw scene revision `20261207i`.

## Behavior and limits

When the panorama/reflection is ready but the original snow/crust maps are still pending, the existing active-frame preparation step can compile final model materials. A temporary detached Scene shares original immutable geometries and materials through shallow object copies, preserving mesh/instancing types and shadow flags. Its environment/fog match the real scene and its visible lights are copied. Live objects are never moved or reparented. Snow-deposit materials awaiting a map are excluded. Environment/weather objects remain on the original first-render path.

Preparation occurs at most once, only for pinned Three r128, preferred WebGL 2, desktop and a currently visible eligible frame with its environment ready. WebGL 1, renderer fallback, mobile, hidden or environment-pending scenes keep original behavior. If every map is already ready there is no added preparation. Compilation failure falls back to ordinary rendering. No draw, texture upload, simulation tick or new animation/timer loop is introduced by this helper. Geometry, texture bytes, camera, lighting, shader source, render budgets and UI are unchanged.

The goal is to overlap necessary shader work with a real download gap. It does not reduce texture download bytes or imply universal FPS improvements. Ten programs were prepared in measured cold visits; first mapped draw ended with 18 programs in both baseline and candidate, so no extra unused variant set was observed.

## Controlled browser measurements

Foreground Chromium, CPU 4x, latency 120 ms, 1,250,000 B/s, reduced motion, fresh prefix per visit, no scene worker. Actual root Mission; first-draw CPU uses the original renderer call, readiness is from parent navigation to the child mapped-ready checkpoint.

| Visit | First draw CPU (ms) | Model compilation during wait (ms) | Scene ready from parent (ms) | Programs after draw |
| --- | ---: | ---: | ---: | ---: |
| Before 1720 | 168.3 | — | 5631.9 | 18 |
| After 1721 | 86.9 | 68.5 | 5572.6 | 18 |
| After 1722 | 91.0 | 68.8 | 5539.5 | 18 |
| Before 1723 | 159.8 | — | 5648.5 | 18 |
| Before 1724 | 160.0 | — | 5622.7 | 18 |
| After 1725 | 86.2 | 69.1 | 5576.6 | 18 |

Median first draw 160.0 to 86.9 ms; median mapped readiness 5631.9 to 5572.6 ms, about 59 ms earlier. Largest observed startup self task stayed similar (before 355/334/336 ms, after 356/341/333 ms); the candidate did not eliminate existing construction/driver tasks. PerformanceObserver task delivery can lag the immediate ready checkpoint, so these task lists are not a complete frame-time distribution. A preliminary standalone pixel-instrumented pair measured 160.2 to 93.4 ms and readiness 5568.4 to 5512.4 ms; the root series above is the final uninstrumented-pixel timing comparison.

## Output, recovery and ownership

Fixed-pose 1885x1060 raw RGBA hashes matched baseline/candidate within each path. Final WebGL 2 capture actually ran one model preparation:

| Context | SHA-256 |
| --- | --- |
| WebGL 2 | `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7` |
| WebGL 1 | `79fe9a8b30b92a2e60a988f0260b330d368ce1d926aa5faf6987cd47060b4702` |

Native context loss/restoration after confirmed model preparation reproduced the WebGL 2 hash. A separate fast-cache restoration also matched and performed no added model preparation. A rapid Mission-to-Network test left after renderer/model construction, reached Network ready, then returned to Mission ready: its only model preparation was marked active and displayed after return, with none recorded hidden.

Three new tests execute the actual helper with pinned Three/model factories and verify original hierarchy/geometry/material/transform ownership, instanced variants, copied light/shadow flags, eligibility, once-only behavior and optional failure. Existing startup/lazy-start coverage remains. Full local suite: 346 passing tests; all three generated-delivery checks and whitespace verification pass. The local fixture distinguishes named model compilation from PMREM's own internal compile calls; it is not imported by production. Browser CPU/network/media overrides were reset and temporary tabs closed. A previously observed source-less MutationObserver non-Node message appeared in this local session, so no clean-local-console claim is made.

No server/domain/routing changes. Domestic first-origin limits remain documented in the [access audit](domestic-access-audit-20261206.md).

## Rejected bootstrap-priority experiment

The ES5 compatibility bootstrap must remain separate from the modern bundle. Raising its script priority was tested but restored: it already completed before other blocking dependencies. Network mapped-ready samples were before 4187.7/4166.0/4189.5 ms and candidate 4166.0/4203.9/4212.7 ms; no stable improvement. FCP varied by tens of milliseconds (1000/1008/1040 versus 968/976/1012). The final entry keeps the original bootstrap tag and execution order.

## Published acceptance

Feature `5316dd44` merged current observations and was published as `0b217745ca0fb9bb09d7fdc9baf03ea18d7ade00`. Pages run `47708057392`, job `146267046099`, completed all verification/artifact/deployment steps successfully. Public entry/frame/worker responses were HTTP 200 with the expected app, field and worker versions.

Live browser confirmed app `a405e7e4cf8d` and field `92445087a22e`, ready branding and full-quality Mission. Close view was retained across ready Network and back; A02 selection retained the station-reuse capability and reached ready/full quality with DMS–A02 branding. Captured public-page errors were empty. No fixture imports exist in production; temporary tabs closed, test overrides reset and local probe stopped.
