# Shared brand-mask repaint deduplication

Baseline `5d79c7c2`. Candidate app `c79655697fc0`, field `e6fdc4c188ae`, unchanged Earth `46b25114cbb1`, worker `6a2ac1a532fc9c475c48`.

## Change and scope

The four cabin faces use the same original logo/wordmark canvas. The selected station updates metadata, but does not change that artwork. Previously every polar:station event cleared and repainted the canvas and incremented its texture version. The minimal change tracks the last painted artwork state; station metadata still updates while unchanged artwork leaves the canvas and GPU texture version intact. Original initial fallback preparation, actual-artwork arrival, hidden-image handling and frame scheduling remain unchanged.

This is a local work reduction, not a demonstrated general cold-load speedup. An earlier candidate also deferred fallback preparation; normal pixels matched but whole-entry timing was inconclusive, so that timing change was removed. The selected implementation only deduplicates identical paintings. Modern Mission avoids its repeated initial station repaint; the clearest measured use is repeated node selection in the standalone observatory, which keeps its scene alive. Network code and graphics are unchanged.

## Browser observations

In-app Chromium, CPU 4×, reduced motion, loopback with no added network throttle. On each original/candidate observatory, wait for the original brand to be visibly rendered, then select A02, A03, A01. Station headings, selection and destination links followed all three selections in both versions.

| Selected station | Original mapped render (ms) | Candidate mapped render (ms) |
| --- | ---: | ---: |
| A02 | 7.7 | 6.7 |
| A03 | 8.3 | 5.3 |
| A01 | 5.8 | 2.6 |

These are one session's renderer-call wall observations, not full UI-switch timings, isolated GPU timings or broad speed guarantees. Original node selections added nine brand drawing calls (clear + two draws each). Candidate selections added zero. Functional tests also verify that the shared texture version does not change for these metadata-only events, preventing a redundant upload. The real image still replaces fallback text once.

## Pixel and failure checks

Fixed reduced-motion readPixels at 1885×1060:

| Condition | Original and candidate SHA-256 |
| --- | --- |
| Normal brand, WebGL 2 | `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7` |
| Normal brand, WebGL 1 | `79fe9a8b30b92a2e60a988f0260b330d368ce1d926aa5faf6987cd47060b4702` |
| Brand HTTP failure, WebGL 2 | `369ddd1b379325ded63200da5f95554a5dd68f2f38d4c7d9c8aa31dc961280b2` |
| Brand HTTP failure, WebGL 1 | `df7acc30f742846f2edc4d26c8f45e80130ee918004ab038005201d8d6c28501` |

The final implementation was additionally captured with A03 metadata and reproduced both normal hashes. Native context loss/restoration reproduced the normal WebGL 2 hash. Failure testing deliberately returned HTTP 503 only for the local logo asset; fallback text was identical and still prepared at the original time. Three new real-scene harness tests cover unchanged artwork/texture version, late success after fallback, and hidden rendering. Full local suite: 310 passing tests. The startup suite is now part of deployment CI as well.

The loopback helper now supports baseline standalone source delivery, renderer-call timing and brand failure/pixel checkpoints. These fixtures are never imported by the public website. Temporary browser media/CPU overrides were reset; tabs were closed.

## Access boundary

No hosting/domain/routing change. The existing [domestic access audit](domestic-access-audit-20261206.md) remains applicable. Reducing a texture update cannot guarantee access to an unreachable origin.

## Published acceptance

Feature `54aafef3` was pushed after merging current observation data as `fdcb42cd2b6b7a4307179e2e31d7c27fded69b1f`. Pages run `47686014617` succeeded, including the newly included startup suite. Public HTTP checks returned HTTP 200 with app `c79655697fc0`, field `e6fdc4c188ae` and worker `6a2ac1a532fc9c475c48`.

Live browser acceptance loaded those actual app/field hashes, verified Mission full quality, Network ready, and return to Mission full quality with no captured page errors. Standalone observatory loaded `polar-scene.js?v=20261207e`; selecting A03 updated both visible station heading and model metadata to DMS–A03 while full quality remained ready. Local final implementation also reproduced normal and missing-image hashes in both GL contexts, and retained the original normal hash after native context restoration. Browser emulation was reset, temporary tabs were closed, and the local probe server was stopped.
