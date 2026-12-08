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

## Public verification

- Feature commit `99f8b6f9`; synchronized release `caa75677313655e05e4cc77673e5885b9fd7b889`. Incoming changes were inspected and contained only observation data. [Pages run 48118118615](https://github.com/xin02350-eng/antarctic-dashboard/actions/runs/48118118615), deploy job `147660967447`: every step succeeded.
- Public entry, frame document, app/field bundles, runtime manifest and static worker matched local normalized bytes. App SHA-256 `93550b16e7bad8406f7df3d89c93499f940a68f147ad4b07b7a39e5f87971bc0`; field `b3c5b6fb7301d7ddff9e8de277f329117eaec0104ef99d287b051b3a027b8913`; worker `176d76f4af340df48f696f81c0e8afeed132355fdbfaf108bbc03c19bc522900`.
- Public browser selected the new app/field hashes and `v=20261209a`. Hero environment, branding and balanced quality reached ready. Its 1851.9 ms first-draw marker was retained after visiting the precompiled Earth (310.3 ms) and returning. Hardware's instrument-profile 3D view also reached ready and its iframe was not hidden.
- With static-cache status ready, a subsequent dashboard navigation reached ready/branding/quality at 512.0 ms. Terrain still used the native fallback in these public visits. These are functional/cache observations, not attributed public speedup measurements; optional preparation availability on the hosted site remains worth investigating. The local constrained comparisons above must not be presented as guaranteed public performance.
- This visit also captured one source-less MutationObserver entry. No execution-context attribution was collected, and no clean-console claim is made.
- Latest locally synchronized A01 data contained 16725 records; all seven observation checks passed again after synchronization. Unpublished bitmap and preliminary bundle variants were moved to the local recoverable cleanup area; tracked compatibility bundles were preserved. Owned probe servers and temporary QA tabs were closed.

No server/domain purchase, backup access entry or mobile-client rebuild is introduced. Existing overseas-origin reachability limits still apply.
