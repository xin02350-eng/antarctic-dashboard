# Stage background presentation preparation

Baseline `3fa7968f`, app `d50dfb1e599d`. Candidate app `92c636bf46a5`, unchanged field `927a13a72ed6` and Earth `46b25114cbb1`, worker `29fb2f67da6d5f8308f8`.

## Behavior

Previously the first idle callback after a visible scene settled started Earth/field preloads, chart/map libraries, hardware photos and full observation history together. The same global settled flag could also resume automatic work while a newly selected scene was still loading.

The automatic queue now starts the next 3D lane first (Earth from Mission; field from Earth), keeps the small chart and real-photograph preparation, and postpones map/full-history work until scene preload completion or a bounded 1500 ms head start. A further idle/readiness check protects a newly loading visible scene. Non-3D observation loading also blocks competing automatic work through a nonvisual route-page observation-state attribute. Explicit pointer/keyboard/navigation intent remains immediate, including Mission intent. Hidden/data-saver/mobile/2G constraints and disposal still apply. No automatic renderer, iframe or polling loop was added.

The existing inline, same-origin preload lane now returns shared completion promises. Existing links remain deduplicated, foreground requests still promote priority, and load/error both settle the promise. The entry remains inline, adding no parser-blocking script request. Root/index/network entries use the same updated behavior. Original resource bytes, CSS, models, visual quality, render budgets and data access rules are unchanged.

## Controlled observations

In-app Chromium, foreground, CPU 4×, latency 120 ms, 1,250,000 B/s throughput, reduced motion. Fresh prefix per visit, no scene worker. Wait for the entry scene to be fully mapped, wait a controlled 500 ms, then select the target route. Scene timings end on its ready mapped draw. Photo timing ends when the actual main photograph has loaded; archive timing ends when its first table row exists, not when an unlocked full archive finishes rendering.

An initial scene-first-only candidate improved Mission→Network (baseline 1127.8/1066.6/1063.6 ms, candidate 552.9/603.4/549.3 ms) but delayed a hardware visit (496.6→594.7 ms). That tradeoff was not adopted. Small original photographs were moved back into the first preparation stage.

Final balanced candidate:

| Check | Baseline (ms) | Candidate (ms) |
| --- | --- | --- |
| Mission→Network sample 1 | 1558.0 | 1102.4 |
| Mission→Network sample 2 | 1214.1 | 875.4 |
| Mission→hardware photograph | 517.6 | 164.2 |
| Mission→archive first row | 1007.0 | 923.5 |
| Network→Mission | 4394.2 | 4167.4 |

These are local samples with substantial CPU/network variation; they do not guarantee fixed times for all devices, carriers or every ordering of user actions. The reduction in competing requests is directly observable. In the earlier scene-only series the original 710,336-byte Earth map took about 1410 ms while photos/history started together; staged delivery took about 820 ms before heavy preparation. The balanced final version intentionally also retains the small photos.

Normal-animation smoke acceptance remained full quality in the balanced tier, with one rolling sample of 43.1 fps. This is not a comparative FPS improvement or a universal 60 fps claim. The CUA session included previously observed source-less MutationObserver messages; no website fix or clean-console claim is inferred from those logs.

## Verification and limits

Full suite: 327 passing tests. New scheduler tests cover both 3D directions, completion/deadline idempotence, visible loading, explicit intent, constrained environments and disposal; inline promise tests cover reuse, priority promotion and errors. The scene runtime hashes and image bytes are unchanged. Browser overrides were reset, temporary tabs closed. The loopback helper's additional non-3D checkpoints are local diagnostics only.

No server, domain or routing changes were made. Current domestic reachability is still limited by the existing GitHub Pages origin; see [the domestic audit](domestic-access-audit-20261206.md). This change reduces resource contention and does not guarantee first access to an unreachable host.

## Published acceptance

Feature `39f1c379` was pushed after merging current observation data as `827134e0b734a91cc27ea2e52a9dca5f2d84ab59`. Pages run `47698303799`, job `146236258241`, completed all verification/artifact/deployment steps successfully. Public worker HTTP 200 contained app `92c636bf46a5`, unchanged field `927a13a72ed6`/Earth `46b25114cbb1`, version `29fb2f67da6d5f8308f8`.

Live browser acceptance loaded that actual app, reached Mission full quality, opened Network ready, displayed the original hardware photograph (natural width 1279), and rendered the locked archive with 101 rows (100 records plus its explanatory gap row). Captured page errors were empty. The normal app imports no diagnostic fixture. Local probe server was stopped, temporary browser tabs closed and CPU/network/media overrides reset.
