# Hidden Earth initialization

Baseline: `7d214819`, Earth runtime `e300447217bd`. Candidate Earth `e9e343f4eefb`, app `107353386dff`, unchanged field `a158eb658c04`, worker `5116f63555a4f68b0059`.

Previously, an Earth runtime delivered after its route was hidden still created the renderer, geometries, materials and labels. The existing visibility gate deferred optional shader/fallback work, but did not prevent this initial CPU/driver task.

The new event-driven bootstrap keeps that hidden scene uninitialized. Foreground initialization remains synchronous. Authenticated parent visibility, real frame geometry, page visibility and BFCache state govern startup. Temporary listeners and the optional observer are released on startup or real navigation. No polling loop, model/material/texture changes, render-budget changes, camera changes or UI/CSS edits are included. Existing presentation/loading metadata remains available before initialization.

## Browser evidence

Probe: `node scripts/serve-scene-startup-probe.cjs --before 7d214819 --port 8781 --delay-earth-runtime 1500`. In-app Chromium, foreground, CPU 4×, latency 120 ms, download/upload 1,250,000 B/s. Start Network, leave for Mission before the delayed runtime arrives, wait for Mission ready, then return to Network.

| Check | Baseline | Candidate |
| --- | --- | --- |
| First renderer construction | 1508.8 ms, hidden | 6670.8 ms, displayed on return |
| Scene initialization marker | 1570.9 ms, hidden | 6795.7 ms, displayed |
| Earlier hidden construction | One 71 ms self long task | None |
| Returned scene | Ready | Ready, precompiled original surface, balanced tier, DPR 1.50 |

Candidate runtime response ended at 1467.9 ms; scene initialization started at 6669.4 ms after return. The candidate's first-return self task was 142 ms, including its now-visible preparation. Samples have driver/CPU variation and are not a claim of lower total initialization time. This avoids hidden work competing with the active route; it does not eliminate construction cost or claim a general cold-load speedup. The parent preload lane still downloads the original map while hidden. English controls and Antarctica view selection were verified after return.

## Visual and lifecycle verification

Fixed reduced-motion readPixels at 1885×1060 produced identical before/after SHA-256 on WebGL 2 and WebGL 1:

`68db09e609a6eda1f8a5ad9e2d2f16b20314de0c4b59362632a4c233ea28d735`

The nonuniform-pixel count was 537,057 on all four captures. Browser CPU/network/media overrides were reset. Full Node suite: 288 passing tests, including six additional tests using the real Earth runtime for delayed visibility, malformed hints, BFCache, disposal, optional observer and foreground/standalone compatibility. Existing hidden-after-start preparation, geography failure/recovery and context restoration cases still pass. Deployment CI now also runs both scene bootstrap lifecycle suites.

## Network boundary

No server/domain/routing changes. Existing [domestic access evidence](domestic-access-audit-20261206.md) and its limits still apply. This change improves local work scheduling and cannot make an unreachable GitHub Pages origin universally reachable.

## Published acceptance

Feature `a8b4fa57` was pushed after merging current observation data as `92f29edb6d5734970c9792a521f05bf4aecd7e51`. Pages run `47672767893` succeeded. Public browser acceptance loaded app `107353386dff` and Earth `e9e343f4eefb`, then verified Network ready, Mission full quality, return to Network ready and Antarctica view selection. Captured page errors were empty. The published cache worker returned HTTP 200 with version `5116f63555a4f68b0059` and matching runtime URLs. No diagnostic script is included in production. The local probe server and temporary tabs were closed.
