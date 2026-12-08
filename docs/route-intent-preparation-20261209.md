# Prepare Mission and Network documents after navigation intent

## Change

Baseline `18847f94`, app `e24d7522615e`. Desktop Mission/Network intent now waits for the original asset preload lane to finish, then populates the existing bounded route cache without activating the target. The target iframe can download and parse its original document/scripts; the unchanged visibility guards keep its GPU bootstrap inactive. Actual route activation consumes that same prepared document through the existing in-place patcher. In-flight work is retained; known completed failures are removed before the normal incoming draft creates a fresh frame.

The route-cache `prepare` API leaves the current route, focus and IDs active. IDs in a prepared hidden page are suspended exactly like other cached inactive routes. There are still at most four persistent 3D route slots and one ordinary UI slot. No 3D runtime, geometry, model, camera, shader, image, text, CSS, view layout, observation source, password policy or data function is changed. The Network HTML generator accepts an explicit target view for preparing Network while another route is active; its ordinary Network/Location output is byte-identical to the retained original across tested nodes, languages and route contexts.

Preparation is skipped for mobile, hidden/data-saving/2G contexts and different-node links. Failed asset preparation, changed route/node/language, pagehide generation changes or a subsequently constrained connection cancel the deferred DOM work. Existing populated/visited routes are not rebuilt. Mission terrain preparation uses the existing ready-only worker contract. No GPU pre-render, animation loop, timer, renderer, new library, mirror, external origin or visible control is added.

## Browser evidence: network stage, not frame cadence

The loopback probe warms original scene assets, then adds a **600 ms delay only to frame HTML**, identically for both versions. Own-page diagnostics expose child navigation response-end times, document/frame identity, hidden dimensions, WebGL requests and active-route/ID isolation. No production HTML imports these diagnostics. The in-app rendering cadence has previously been observed near 1 FPS, so **whole-scene durations and FPS improvements are not inferred here**.

| Visit | Target | HTML response relative to actual click |
| --- | --- | ---: |
| before27001 | Network | +628.9 ms |
| after27002 | Network | -1258.1 ms (already completed before click) |
| before27003 | Mission | +639.2 ms |
| after27004 | Mission | -1199.3 ms (already completed before click) |

Negative values describe preparation lead time, not negative loading time or a corresponding whole-site speedup. Prepared visits use the same frame and document tokens before and after selection. Before selection the target dimensions are 0×0, WebGL-request count is zero, the original UI route remains active, and prepared IDs do not leak into the active document. Both targets subsequently reach their original ready quality: precompiled Earth or hero Mission with branding, prepared terrain and unchanged 180-to-39 model batching.

Two additional real-route checks start in Mission (`after27005`) and Network (`after27006`). The currently displayed scene's exact first-draw marker remains unchanged while the peer is prepared. Neither current scene is recreated or deactivated during intent; the peer still has zero WebGL requests. Activating the peer retains its prepared document and reaches ready. These checks cover both requested switching directions, not just ordinary-page entry.

The injected failed-HTML case `after27999` returns HTTP 503 for the prepared globe document. The current UI stays active and the failed hidden page makes no GPU request. Actual selection replaces frame/document 1/3 with 4/6, fetches a fresh HTML response (+635.3 ms in the same delayed fixture) and reaches ready precompiled Earth. Rapid Enter selection `after27007` retains the already started frame 1 across initial about-blank document 2 and final document 3; its +604.4 ms response follows the original in-flight/cold path. There is no late duplicate activation or leaked active ID.

## Verification and limits

Six tests verify inactive route preparation, ID isolation, exact iframe retention, populated/active-route protection, bounded UI reuse, unchanged Network/Location rendering, original-assets ordering, deduplication, stale-state/lifetime cancellation and failed Earth consumption. Existing instrument-intent tests are retained after sharing the preparation registry. Full suite: **491 passing**. Runtime/inline AST, entries, static cache, terrain, geography, retained fonts and whitespace checks pass.

Final app `6057a9fd5dd7`: 144,538 raw / 44,891 gzip bytes (+2437 / +539 from baseline). Field `600cf68966e5`, terrain `ff8b5ecab457`, Earth `8bfeed8eea31` and their complete runtime descriptors are unchanged. Static cache `42d9d7fa5d7b29af8199`: 23 resources / 7,789,159 normalized bytes. The cost is a bounded document/library parse and retained hidden-page memory after explicit intent. Benefits shrink with complete persistent caches or no intent lead time. Initial 5.8 MB image transfers and the first overseas-origin HTML connection remain separate constraints; this is not a nationwide reachability or all-computer fluidity guarantee. Only isolated browser tabs were used for this work; the user's original browser was not operated.

## Published acceptance

Feature/release `325a56210cad1e1383659adece98884b32fa1848`; Pages run `48187996286`, deploy job `147908042051`: all verification, feeds, artifacts and deployment steps succeeded. Six public HTML files, static worker, runtime manifest and four runtime files match their complete normalized local hashes (12 files). Public app is `6057a9fd5dd7`, with no local audit script imported.

Public Mission→Network intent keeps Mission as the only active route, leaves its exact first-draw marker unchanged, creates a zero-width hidden Network peer and leaks no Network chart ID. Selection reaches ready precompiled Earth; returning retains the exact original Mission marker. A separate Network-entry visit verifies Network→Mission intent: only Network remains active, its marker is unchanged, the Mission peer has zero width and no leaked overview-chart ID, and selection reaches ready hero/full-quality Mission with branding. Temporary tabs were closed. One empty-source MutationObserver TypeError appeared in this latter visit's tool log. The application call site uses nodes from DOM queries and the new code adds no MutationObserver; prior isolated-world attribution is documented separately, but this fresh occurrence is not independently attributed. No observer API was masked or changed, and no zero-error-log claim is made.
