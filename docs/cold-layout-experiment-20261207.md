# Cold-frame observer scheduling: not adopted

Baseline `c91198d2`, app `4e92a6e12a77`, field `e5c24432ced4`, Earth `46b25114cbb1`, worker `d3e275000289c6b7f0f5`.

## Observed work

A controlled Mission baseline recorded a 97.5 ms getBoundingClientRect call from initial observeField while its iframe still contained about:blank. A later read during an interactive child document took 26.2 ms. These were CPU/driver/layout wall measurements, not GPU timings. This suggested testing whether completing DOM/style writes before initial observation could improve presentation.

The candidate scheduled cold field observation on the next animation frame, while retaining synchronous resume for initialized/cached scenes. It continued watching during downloads, cancelled pending setup on route destruction and sent a late hidden hint to abandoned child loads. A fully onload-dependent design was ruled out during review because visibility must remain responsive before preload completion.

The proposed shared Earth variant had no stable end-to-end benefit and was removed. Final candidate code was scoped to observeField. Its reversible [source/test patch](cold-layout-candidate-20261207.patch) is archived for reproducibility; it is not applied or imported by the website.

## Measurements

In-app Chromium, foreground, reduced motion, CPU 4×, 120 ms latency, 1,250,000 B/s throughput, fresh prefix per visit, no scene worker. FCP is the earliest contentful paint, not proof that every control is ready. The first series alternated before/after/before/after/after/before; replication used after/before/after/before/before/after.

| Series | Before FCP (ms) | Candidate FCP (ms) | Before full scene (ms) | Candidate full scene (ms) |
| --- | --- | --- | --- | --- |
| Initial | 752, 708, 632 | 620, 632, 636 | 5700.5, 5655.0, 5675.1 | 5682.6, 5678.4, 5635.0 |
| Final replication | 764, 888, 832 | 920, 724, 912 | 6074.9, 6197.0, 6054.9 | 6195.1, 6356.4, 6230.6 |

Initial median FCP improved from 708 to 632 ms. Final replication reversed the result: 832 to 912 ms, with median scene readiness 6074.9 to 6230.6 ms. Explicit layout reads generally became shorter, but this did not establish a repeatable improvement for the requested outcome. System/task scheduling variation was substantial; the measurements do not prove that the scheduling change universally causes a regression either. The candidate was rejected instead of publishing an apparent local micro-optimization with inconsistent end-to-end results.

The shared Earth candidate's median FCP was 820 ms on both sides; full-scene medians were 2239.4 and 2309.6 ms. It likewise provided no demonstrated end-to-end gain. Fast leave/return acceptance reached full quality; final candidate warm return was 81.7 ms in one sample, which does not rescue its cold-entry result.

## Restored state

Only the local diagnostic fixture (geometry-read timings and paint entries), this record and the archived unapplied patch are retained. Production application source, existing frame-visibility tests, runtime bundles, entry documents and scene worker were restored to the exact baseline. Rebuilding reproduced the original runtime hashes and worker version above. All 307 baseline tests and three delivery checks passed after restoration. The local probe server and browser emulation were stopped/reset; temporary tabs were closed.

This turn provides a rejected-candidate result, not a newly deployed performance improvement. Existing domestic-origin reachability limits are unchanged; see [the access audit](domestic-access-audit-20261206.md).
