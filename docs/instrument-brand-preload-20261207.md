# Include original branding in upcoming instrument warming

Baseline `23dc8f10`. The app, Field and Earth runtime hashes remain `d83f4e42258e`, `20d5a4e66f47` and `193efac6bca9`. Only the canonical inline preload helper changes; generated home/network entries and the static worker follow it. Candidate worker `17c7c949cc3f7de9f213`.

## Selected change

When the existing scheduler warms an upcoming instrument in the background, include its original 49,134-byte branding WebP once at low priority. Ordinary cold Field entry still discovers the same six existing preloads; ordinary Earth entry retains its four preloads. No new image, renderer, iframe, timer, GPU preparation, model, texture, visible text, layout, quality budget or orbit behavior is introduced. Data, archive passwords and fallback behavior are untouched. Mobile/constrained/hidden speculation remains gated by the existing scheduler.

The existing URL map deduplicates repeated warming, later navigation and station/language changes. The original image element consumes the warmed HTTP-cache response. The additional promise belongs to the existing instrument preparation group, including failure settlement, so the scheduler does not declare that group complete while this requested artwork remains pending.

## Timing and pixels

Foreground Chromium; CPU 4x; 120 ms latency; 1,250,000 B/s; reduced motion; fresh paths; no scene worker. Start on Network, wait for its existing background instrument assets to finish, then use the actual Mission link. End at completion of the first renderer draw containing the original ready artwork, not a periodically sampled ready attribute.

| Sequence | First draw end from click (ms) | First draw artwork | First branded draw end (ms) |
| --- | ---: | --- | ---: |
| Before | 1196.1 | Loading | 1236.9 |
| Candidate | 1056.5 | Ready | 1056.5 |
| Candidate | 1070.3 | Ready | 1070.3 |
| Before | 1101.7 | Ready | 1101.7 |

Both candidates transferred the artwork once during background warming (49,434 bytes including observed overhead); their scene-side image recorded zero transfer. Both baselines transferred it only after navigation. Every pre-click parent had zero Field iframe and every resulting scene constructed one renderer. These small local samples support removing this delayed request from the demonstrated switch; they are not a general cold-load, FPS or domestic-carrier guarantee.

Fixed-pose Field RGBA at 1885 x 1060 remained `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7` when the same mark was preloaded. No production scene source or image bytes changed. Browser CPU/network/media emulation was reset and temporary tabs closed.

The complete local test suite passed 381 tests. The added preload test verifies background-only selection, low priority, exact original URL, deduplication with explicit navigation and promise settlement after the mark finishes. Existing tests still assert the unchanged six/four cold-entry resources, deferred render construction, constrained-network gates and all source/runtime/worker equivalence checks.

## Candidates not selected

The reflection-warming hypothesis was inspected against the actual timeline before implementation. Reflection ran at 3969.2 ms for 40.3 ms, while snow image delivery continued until 4965.4 ms in the child clock. Model program preparation also finished much earlier than the last map. Earlier reflection compilation was already outside the final-image critical path; no new PMREM lifecycle was added.

An initial experiment preloaded the mark at high priority on cold entries and in the Field document. Although the image arrived earlier, whole-scene ready samples did not establish a normal-load improvement: before 5598.4 / 5538.7 / 5567.1 ms, experiment 5619.1 / 5607.1 / 5571.2 ms. Branded draw starts alone did not measure completed presentation and were not used to select that experiment. Both cold-entry changes were removed. Only the background warming addition above remains.

Domestic initial-origin reachability remains bounded by the [access audit](domestic-access-audit-20261206.md). No server, domain, alternate origin, proxy or VPN setting changed.

## Published acceptance

Feature `5fc999aa` was published with the current observation branch as `256436d271d05cbb4add8df5cd7890f0d9918e74`. Pages run `47732083104` passed all verification, feed-building and artifact checks on its first attempt, but the hosting deployment returned “Deployment failed, try again later.” Logs confirmed that the artifact existed and the deployment had been created. One explicit retry of the confirmed failed job succeeded; attempt 2 job `146344364494` completed every step successfully. No source workaround or second release commit was used to hide the hosting failure.

Public canonical/home/network entries and the worker matched local normalized release content. Live Chromium reached ready Network, created exactly one low-priority branding preload, and had zero Field iframes before navigation. Mission then reached `ready` with `qualityState: ready`, `brandStatus: ready` and the unchanged balanced render tier; returning to Network remained ready. Captured public errors were empty. All local probe processes stopped and temporary QA tabs closed.
