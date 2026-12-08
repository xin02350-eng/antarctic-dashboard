# Weak-network startup audit and rejected candidates

Baseline product: `e71227b05db9262db0e2561f3b9a05f71d7c3b1d`, app `8da27e3008b0`, Field `600cf68966e5`, terrain `ff8b5ecab457`, Earth `8bfeed8eea31`. This audit does not publish a new runtime or claim a mainland speedup.

## Native browser experiment

A loopback-only server serves the current entry, scenes and images. One small observer timestamps the first ready Field message in the parent and exposes native resource timing plus scene/terrain diagnostics in an inert DOM script. No renderer, image decoder, particle or geometry calls are wrapped. The baseline and candidate use the same observer. Each visit uses a fresh path prefix, no installed scene worker, CDP latency **600 ms**, download **500,000 B/s**, upload **125,000 B/s**, CPU rate **4** and unchanged native viewport. The local HTTP server is HTTP/1.1; this is not a reproduction of every HTTP/2 priority behavior at the public CDN or a mainland ISP test.

The candidate puts the exact current optional terrain-worker program into a Blob in the head instead of requesting the external worker. It changes no worker computation, packet, first-resolution selection, model or image. This is only a size/timing prototype, not a production-ready CSP/lifecycle fallback implementation. It raises original entry gzip from **4490 to 6434 bytes** (+1944).

| Visit, in order | Parent ready (ms) | Last large Field image complete (ms) | Worker HTTP requests | Terrain geometry | Quality |
| --- | ---: | ---: | ---: | --- | --- |
| before22001 | 15151.0 | 14488.6 | 1 | prepared | ready |
| after22002 | 14955.2 | 14518.5 | 0 | prepared | ready |
| after22003 | 14974.7 | 14203.0 | 0 | prepared | ready |
| before22004 | 14790.3 | 14379.5 | 1 | prepared | ready |

Baseline median 14970.65 ms; candidate 14964.95 ms: a **5.7 ms** difference (~0.04%), far below observed visit variation. The original worker already finishes early enough for prepared geometry in both baseline visits. Removing this request does not show a useful whole-scene gain here, so the candidate is rejected. One parent worker ResourceTiming entry had an anomalous negative duration; it is not used as a worker-latency measurement. No absolute request-timing claim is based on that entry.

The unchanged panorama and two snow images total **5,829,656 encoded bytes**, and their downloads extend through ~14.2–14.5 seconds in these visits. Their completion dominates this deliberately limited network workload. These measurements do not imply that all computers or mainland networks take 15 seconds, and do not measure cached repeated scene switching. All four visits reach the existing ready quality with prepared geometry. Browser CPU/network overrides were reset and the temporary tab/server closed.

## Rejected clipped-weather culling

A second candidate skips atmosphere particles and veils wholly above the existing partially scrolled hero clip. A new draw-operation comparison against the unchanged painter revealed a transition problem: on a scroll that lowers the clip from 450 to 120.25 CSS pixels, the old animation callback can paint using the old clip before the queued mask refresh exposes the larger region. Previously hidden particles can then be absent from the newly visible band until the next accepted paint.

This is a failing visible-draw comparison, not a successful native pixel-equivalence or scroll-speed claim. Correcting it requires restoring the newly exposed band or changing scheduling; blindly repainting the whole canvas on every mask expansion can add drawing work during scrolling. The two culling lines and experimental test changes are **fully withdrawn**. The complete original atmosphere program is restored; its six original tests, runtime AST/bundle check and static-cache check pass. Neither this candidate nor the inline-worker prototype is deployed.

## Remaining boundary

The previous archive-intent optimization remains the current verified product change. Current assets, UI and quality stay intact. The completed domestic HTTP probes and their partial-body limitations are recorded separately in `domestic-asset-probes-20261209.md`. There is still no provided mainland origin, owned domain or authorized alternate entry to improve the first cross-border HTML connection. The current code cannot run before an unreachable first HTML response. No additional provider, purchase, account, mirror, runtime CDN or network-setting change is introduced by this audit.
