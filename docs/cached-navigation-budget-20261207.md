# Earlier complete-shell fallback on slow returning visits

Baseline `daa619d8`. Unchanged app `7a5d84e085e9`, Field `bb7184872b1b`, terrain worker `7449ce4cef42`, Earth `f6d45b907dcb`. Candidate static worker `c1a54fe6cff4b1a0bb84`.

## Behavior

The existing policy prefers a network entry, then can display its complete verified cached shell when navigation remains slow. This release changes the generated cached-entry budget from 2200 to 1000 ms. It applies only when that entry is already cached. Uncached first access has no new deadline or synthetic fallback; fast network responses still win and use the existing validation/revalidation path. Scene documents/assets retain cache-first behavior. Live observations remain excluded and continue their own unchanged requests.

Navigation behavior is now included in the generated release identity, so different budget configurations cannot silently share a release identifier. Resource URLs, hashes and byte contents remain equal. No page, text, style, model, image, motion, quality setting, APK or application runtime changes.

The tradeoff is explicit: on a returning visit with a slow origin, the last complete frontend may display before a newer frontend's origin-confirmation round trip finishes. Existing delayed worker updates still install the current verified release for later visits. This is the existing coherent-shell fallback chosen earlier, not an always-latest-HTML guarantee. Observation freshness is separate from shell selection internally and no new status/copy is shown to users. Failed and unused-late revalidation still cannot invalidate the selected cached shell.

## Controlled native-worker experiment

`scripts/serve-cache-navigation-probe.cjs` serves the actual site and generated policy with two budgets on separate fresh scopes. A nonvisual parent timing marker is included in both cohorts' entry bodies and their expected integrity hashes. Models, images, runtime code, data endpoints and rendering settings are identical. Document responses are no-store so an HTTP cache cannot bypass the delay. Both complete 23-resource caches were installed/activated through the real site before measurement. A control endpoint then delayed only entry-document responses by 3000 ms.

The marker records parent navigation elapsed time until it observes ready scene state and, for Field, loaded branding. It is not a physical display/fade-completion or individual GPU timing. Marker polling is equal in both cohorts, and the normal site imports no marker.

| View / visit | 2200 ms budget: scene ready (ms) | 1000 ms budget: scene ready (ms) |
| --- | ---: | ---: |
| Mission 1 | 3009.0 | 1679.4 |
| Mission 2 | 2884.0 | 1713.6 |
| Mission 3 | 2831.1 | 1639.7 |
| Network 1 | 2711.4 | 1469.6 |
| Network 2 | 2624.0 | 1337.3 |
| Network 3 | 2567.5 | 1410.2 |

Mission medians: 2884.0 to 1679.4 ms. Network: 2624.0 to 1410.2 ms. Mission FCP samples were original 2500/2412/2424 ms, candidate 1288/1224/1264; Network original 2440/2432/2392, candidate 1216/1164/1204. Every Mission reached ready/full quality and loaded branding; every Network used its precompiled surface. These samples intentionally measure a cached, slow-document condition. They do not establish general first-visit or domestic-ISP timing.

After removing the document delay, Mission ready samples were original 633.9/681.0/600.4 ms and candidate 691.2/580.9/534.8 ms. Normal origin delivery remained healthy; variations do not imply the budget speeds up already-fast network responses. A fresh uncached scope with the same 3000 ms document delay still waited for the real origin and reached full quality/loaded branding at 3794.4 ms, FCP 3196 ms. It did not time out at one second.

Three new tests prove the explicit 1000 ms cached budget retains complete assets, an uncached request sets no cached deadline, a fast origin response wins, and configuration participates in release identity without altering resource bytes. Existing integrity, late-result, retirement, scope and cache controls remain required. Full local suite: **431 passing tests**.

The probe server was stopped, temporary QA tabs closed and no browser emulation or takeover remains pending. The Cloudflare [entry audit](deployment-entry-audit-20261207.md) and [domestic first-origin boundary](domestic-access-audit-20261206.md) remain unresolved by this change; no first connection can use a cache that does not yet exist.

## Published acceptance

Feature `5de516c9` merged current observations and was published as `4b85409c315029067cc703203a09fb8cb3625c5b`. Pages run `47795107119`, job `146546780299`, completed every verification, artifact and deployment step successfully. One job-status read failed transiently; the same run was read again without restarting deployment.

Public generated worker matched the complete normalized local hash and contained navigationTimeout=1000. The canonical entry and all four application/model runtime files also matched their unchanged hashes. Live browser opened ready precompiled Network, then ready/full-quality Mission with prepared terrain and loaded branding. Return navigation preserved Earth's exact `326.1` ms child first-draw timestamp; current observations were present. A previously observed source-less MutationObserver diagnostic appeared, so no empty-console claim or site attribution is inferred. These timestamps are acceptance metadata, not public slow-origin timing measurements. No production latency fault was injected. The temporary tab was closed, and the probe server was already stopped.
