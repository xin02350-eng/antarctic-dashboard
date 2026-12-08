# Cooperative entry into the field scene

Baseline: `d52d4d6d279e0b77dd718a6fa93ab5f3b84000ba`. The field scene previously entered its entire constructor synchronously. Ready preparation messages could remain queued while that same task recalculated terrain.

Only a same-origin desktop application parent with the existing `TerrainPreparation` v1 and `ExpeditionView.render` contracts receives one zero-delay task before construction. This yields an event-loop turn; it does not await the worker or poll for it. There is at most one pending start, visibility/library readiness is checked again, real navigation cancels it, and the latest valid station is retained. Standalone, mobile and unrelated callers retain synchronous entry. The field iframe URL is now `v=20261209a` to avoid old cached frame HTML.

The complete `initializeScene` body is byte-for-byte unchanged after LF normalization: SHA-256 `b31c2bb593675764a5c73d1c043b6bf5d41d794d5319e43636e64ebb6dc5950f`. No model, material, shader, image, pixel budget, density, control, layout or copy changes were made. SceneTextures and its original 750 ms capability bound remain unchanged.

## Browser timing

Loopback, fresh path per visit, no network throttle, reduced motion and the original static-cache worker disabled by the fixture. Both variants receive only a small parent ready-message observer; application/graphics APIs are not wrapped. The observer records parent-navigation to full scene-ready message. GPU/driver caches were not cleared, so these are constrained startup experiments rather than universal cold-start guarantees.

CPU 4x: one declared warmup (before3501: 2161.9 ms), then interleaved visits:

| Visit | Ready ms | Terrain |
| --- | ---: | --- |
| Before3502 | 1919.5 | Native calculation |
| After3503 | 1765.4 | Prepared buffers |
| After3504 | 1733.7 | Prepared buffers |
| Before3505 | 1873.9 | Native calculation |
| Before3506 | 1812.8 | Native calculation |
| After3507 | 1673.1 | Prepared buffers |

Median 1873.9 -> 1733.7 ms, a 140.2 ms (~7.5%) improvement in this setup.

CPU 8x, before/after/after/before: 5586.3 / 3477.7 / 3659.7 / 5804.3 ms. Two-visit medians 5695.3 -> 3568.7 ms (~37.3%). Before used native terrain and had no positive bitmap proof at ready; after used prepared terrain and had a positive verified proof. The texture guards/deadlines themselves were not relaxed. Both sides retained ready quality and branding.

Timing samples used this desktop scheduling path before the final mobile/timer-capability exclusions and frame URL stamp; those final guards preserve that desktop path. Exact final bundles were separately verified for normal startup, controls and round-trip reuse. These results are not physical CPU model comparisons, frame-rate claims or estimates for every network.

Reproduce with `node scripts/serve-clean-startup-probe.cjs --before d52d4d6d279e0b77dd718a6fa93ab5f3b84000ba`; use fresh before/after prefixes and the dashboard desktop query. The fixture never enters the production runtime.

## Fidelity and lifecycle

Paired native, reduced-motion field captures at 1874x1066 match in full:

- WebGL2: `30d7f2b041e4757da47906dd0995a464a283bac00e2a10e36b7ce4544cb0f1e2`.
- WebGL1: `444fb1e59eb075623464c7c527b665ce7ed03b4ca61fd12b12d6c8b6c002afca`.

476 tests passed, including 14 real-bootstrap lifecycle checks: one queued start, duplicate wakeups, pending station, hidden/replaced pages, BFCache, library recovery and terminal failure, foreign/mobile parents and unchanged synchronous callers. All runtime, entry, terrain, geography, fonts, static-cache and whitespace checks passed. Existing independent terrain tests continue to compare all prepared/native position, normal, UV and index bytes.

Final normal-CPU local app selected `app.93550b16e7ba` and the new iframe URL. Parent ready marker was 704.1 ms; child first/full-quality markers were 611.0/611.5 ms. Close, top and wide controls updated their pressed state. Earth reached its precompiled ready state at 357.1 ms, and returning field retained its 611.0 ms marker. These are readiness/reuse observations, not comparative speed estimates. One source-less MutationObserver tool-log entry was captured; its context was not attributed in this visit, so no clean-console claim is made.

## Delivery

App `07fc4a2dcc10` -> `93550b16e7ba`: unchanged 140724 raw bytes, gzip 43999 -> 43998. Field `cf32dddf0ce1` -> `b3c5b6fb7301`: 95257 -> 95878 raw, 27521 -> 27664 gzip (+143 gzip bytes). Earth `8bfeed8eea31` and terrain `ff8b5ecab457` are unchanged. Static-worker version `8fbe0589bf9a224a8c9e`, 23 resources, 7783254 normalized resource bytes. No new runtime request or continuous background loop.

An early parent bitmap preflight and a fixed-PNG capability probe were investigated but not adopted: normal-load timing varied, and heavy-load checks still fell back. Their unpublished source/patches are isolated under the local cleanup directory, not part of the site. Production texture code is unchanged.

Publication verification pending. No server/domain purchase, backup access entry or mobile-client rebuild is introduced. Existing overseas-origin reachability limits still apply.
