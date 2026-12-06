# Slow-link scene priority and the default archive

Baseline `ff26743f`. Final app `a3fb74e8110c`, unchanged field `64d2abea99bc` / Earth `46b25114cbb1`, worker `48cb9297d5ad65878eec`.

## Scene preparation

The existing bounded background preload head start increases from 1500 to 6000 ms. Completion/error still releases the queue immediately, a stalled resource still yields, and explicit navigation/keyboard/pointer intent remains immediate. Small charts/photos remain in the first stage. Hidden, data-saver, mobile and 2G exclusions, readiness checks, cancellation and idempotence are unchanged. No renderer or iframe is started speculatively.

This matters when multi-megabyte field textures are still downloading after the previous 1.5-second deadline: map-library and full-history requests otherwise share that transfer window. No timeout for foreground data requests or scene presentation was extended.

## Default archive without a full download

The existing latest-100 feed now includes the original full archive's ordered column names in its summary. A locked desktop archive can display the exact same newest 100 records, complete header (including columns present only in older observations), correct total count and dated maintenance rows from that feed. A fresh A01 feed is 21,908 bytes / 3,844 gzip, versus 4,042,969 / 320,776 gzip for the full source in this checkout.

The gate exposes its existing unlock state to the app. The original password and form remain unchanged. Correct password requests complete history or uses the existing revision-matched preparation; relocking restores the original 100-row policy. Analysis and extended trends still request full history. Mobile/native read paths are unchanged. Previous feeds without column metadata upgrade through the full source before archive display; malformed columns fall back to the full endpoint. Data continues to validate with the server; the static scene worker does not cache observations.

Five added tests exercise the actual load/access-event code: exact records and full headers/count, old-only columns, correct full-history upgrade, relock policy, previous/malformed feeds, empty nodes and analysis/extended trends. Full local suite: 338 passing tests. New tests are included in CI.

## Browser observations

Foreground in-app Chromium, CPU 4x, latency 180 ms, 500,000 B/s, reduced motion, fresh prefix per visit, worker unavailable. Open the entry, wait for a mapped ready scene, wait 2300 ms, then select the destination. Reported times end on the local fixture's mapped-ready draw or actual table/photo checkpoint.

Deadline-only exploratory candidate:

| Check | Before (ms) | Candidate (ms) |
| --- | ---: | ---: |
| Network to Mission, pair 1 | 9592.9 | 8937.1 |
| Network to Mission, pair 2, reversed order | 9662.8 | 8851.4 |
| Mission to Network | 608.4 | 616.4 |
| Network to actual hardware photo | 82.3 | 39.1 |
| Network to locked archive | 1934.2 | 2332.2 |

The archive regression was investigated before publication and addressed with the unchanged-content short-feed path above. Final combined candidate:

| Check | Before (ms) | Final (ms) |
| --- | ---: | ---: |
| Network to Mission | 9449.7 | 8918.1 |
| Network to locked archive | 2034.5 | 104.0 |

Actual DOM header and all 101 table rows (100 measurements plus one maintenance explanation) were identical before/after. Total was 16,594. Wrong password retained 100 measurements; correct password completed 16,594 measurements plus two maintenance rows with aria-busy false, and relocking restored 100. The first large-table wait used an incorrect expected row count; a further selector wait also timed out during bulk DOM construction, but subsequent direct count/attributes and screenshots confirmed completion. This is not a claim that a 16,594-row unlocked DOM is inexpensive to construct or inspect. No captured page errors. CPU/network/media overrides were reset and temporary tabs closed.

This improves a repeatable bandwidth-contention case; it does not make large cold texture downloads instantaneous. Whole-scene wait under this artificial slow link remains several seconds. No visuals, models, texture bytes, camera settings, render quality or public controls changed. No server, domain or routing changes were made; [domestic origin reachability limits](domestic-access-audit-20261206.md) remain.

## Published acceptance

Subsequent iteration: the [analysis summary optimization](analysis-summary-feed-20261207.md) also makes Analysis use complete precomputed statistics from the short feed. The full-history Analysis requirement described above applies to this earlier release.

Feature `ee58a44e` merged fresh observations and was published as `3e3474ab2c1196469a501ebfd7fc583a84b84679`. Pages run `47704168779`, job `146254797098`, completed every verification/artifact/deployment step successfully. Public entry/worker/feed responses were HTTP 200 with the expected app and worker versions. Published A01 feed contained 100 records / 16,595 total; its source SHA and complete ordered columns matched the merged source.

Live browser loaded app `a3fb74e8110c`, reached ready Network and full-quality Mission, and opened the locked archive with 100 measurement rows, 19 columns, one dated maintenance row and the correct 16,595 total. Captured errors were empty. No diagnostic fixture is imported by the production app. Temporary tabs were closed and the local probe server stopped.
