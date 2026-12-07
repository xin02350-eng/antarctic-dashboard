# Defer new cache preparation while the visible view loads

Baseline `5a2694c6`. Candidate app `e418c62be6da`, unchanged Field `2679dac989c1` and Earth `193efac6bca9`, worker `298c6359aef4f9411ac2`. Frame revisions, models, images and render budgets are unchanged.

## Reproduced race and selected behavior

The first ready view scheduled cache registration eight seconds later. That timeout and its eventual idle callback did not recheck the currently visible scene. Navigating to a still-loading Field or Earth could therefore start static cache preparation during the requested display's loading period. The same gap existed for a pending observation view and for connection/client restrictions changing after the original readiness event.

Registration now checks current eligibility when scheduling, when the timeout fires and immediately before the idle registration call. The current visible scene must be ready/degraded/unavailable; a non-scene view must have finished its existing observation-loading state. An empty or inaccessible frame document waits. Hidden, insecure, mobile, data-saving and 2G states retain their existing exclusions and are also checked at execution time. A deferred attempt releases its scheduling flag; existing scene-ready/data-ready/resume events can schedule one later attempt. There is no polling, new event listener, timer loop, DOM layout measurement or visible indicator. The eight-second head start remains.

This prevents starting a new optional registration at these busy boundaries. It does not interrupt a service-worker installation already running, suppress a browser's automatic installed-worker update, or make an unreachable first origin reachable. Persistent caching may become available later if the user changes views while the timeout is pending; ordinary page loading, native HTTP caching and explicit navigation remain immediate. No observation is added to the static cache, and the cache contents/integrity/previous-release policies remain unchanged.

## Automated and real-browser verification

Six new scheduling tests cover timeout and idle races; later readiness and duplicate suppression; pending data and empty/inaccessible frame documents; late hidden/save-data/2G/insecure/mobile changes; browsers without idle callbacks; and settled ready/degraded/unavailable states. The first four tests failed against the original module and passed after the fix. Full local suite: **390 passing tests**. The new file is included in Pages verification. Runtime, home-entry and worker generation checks pass. App transfer increases by 86 gzip bytes.

The loopback probe has an opt-in real-worker mode serving unmodified release bytes. It forbids injected audit/base markup in that mode, serves the baseline worker from the same historical commit as its baseline entries, and exposes only local request timestamps/paths for verification. The ordinary diagnostic mode still disables workers. No probe code is imported by the public site.

Chromium reproduction: start on Network, delay the original crust/wind WebP responses by 12 seconds, navigate to Mission 5.8 seconds after Network is ready, inspect 3.5 seconds later, then wait for both Field and static cache readiness. Times below are relative to the first request of each fresh prefix:

| Case | First worker request (ms) | Last delayed image reply (ms) | At old timeout while Field pending | Eventual result |
| --- | ---: | ---: | --- | --- |
| Before | 8272 | 12304 | `sceneCache: preparing`; no Field ready state yet | Ready Field and activated cache |
| Candidate | 20473 | 12337 | No cache-preparation state; no Field ready state yet | Ready/full-quality Field, then activated cache |

Both cases requested each original WebP exactly once. Chromium reused/coalesced these deliveries even in the old case; this result does **not** establish duplicate downloads, transferred-byte savings or an end-to-end load-time gain. The verified improvement is the preparation timing and resumed cache ownership. Local sessions captured the previously observed source-less MutationObserver non-Node diagnostic in both versions, so no clean-local-console claim is made and no site change is attributed to it.

After the candidate cache activated, the loopback process was stopped. Reopening its cached Network still reached ready; navigating to Mission reached ready/full quality with ready branding and app `e418c62be6da`. The original Network data-failure presentation and empty readings remained visible when live observations could not be fetched. This verifies static presentation recovery after a successful cached visit, not offline live data or universal first access. Temporary QA tabs closed and the loopback process stopped.

Reproduce with `require('./scripts/serve-scene-startup-probe.cjs').createServer({before:'5a2694c6',port:8786,cacheWorker:true,injectAudit:false,fieldSurfaceDelay:12000}).listen()`.

## Existing access boundary

Public repository metadata has no homepage URL; the inspected recent GitHub deployment records identify the existing github-pages environment. These records do not establish an independent reachable domestic entry. No mirror URL was guessed or activated and no host/domain/proxy setting was changed. The [domestic-access audit](domestic-access-audit-20261206.md) continues to describe the actual first-origin limitation.

## Published acceptance

Feature `19d9a81b` merged current observations and was published as `0969375e10f752ff4352cf2485dc4b09f51177f4`. Pages run `47736373262`, job `146357263017`, completed every verification, feed, artifact and deployment step successfully. Public app bytes matched the complete manifest SHA-256; entry and worker matched local normalized release content. Manifest comparison showed only `js/scene-cache-registration.js` changed among app source modules; the complete Field and Earth runtime hashes remained equal to the baseline.

Live Chromium loaded app `e418c62be6da`, reached ready Network, reached ready/full-quality Mission with ready branding, reported the existing cache-ready state, and returned to ready Network. Captured public-page errors were empty. No diagnostic markup or request endpoint was added to production. All loopback processes were stopped and temporary QA tabs closed.
