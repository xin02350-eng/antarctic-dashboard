# Earth preparation and recovery without interface changes

Baseline: `7e38163b`. A forced weak-network browser case delayed the Earth
runtime by 1,500 ms, failed the precompiled surface, delayed countries by
3,500 ms, and switched to mission before Earth initialization finished.
The tab was foreground, with 120 ms added latency, 1,250,000 bytes/s download
and 4× CPU throttling. The baseline recorded these operations while its iframe
had zero visible layout:

| Operation | Input | Wall time (ms) |
| --- | --- | ---: |
| Shader warm | Mapped material | 30.8 |
| Canvas map | Geolines/rivers | 4.1 |
| Canvas map | Complete geography | 71.7 |
| Canvas map | Same complete geography | 40.0 |

The candidate performed no compile or painter calls while hidden. Returning
to network generated one latest-data map (39.7 ms in that sample) and warmed
once (27.0 ms), then reached ready. The recorded DOM runtimeActive flag can
still carry the old value at the start of a resume callback; the actual iframe
layout was visible during these two candidate operations. These are operation
traces, not a whole-site speedup or native GPU-timer measurement.

## Behavior

- Initial view eligibility uses iframe bounds without mixing document-hidden
  state into the persistent parent flag. Parent visibility messages remain
  authoritative; resize can recover a bounds-derived initial guess.
- Optional shader warming is pending until the current page/context/view is
  eligible, then runs once. Ordinary visible startup still warms the mapped
  material during its image download.
- Hidden/context-lost/BFCache fallback updates retain one latest-data task.
  Resuming paints the newest available geography before optional compilation.
  Pending flags clear before work runs, preventing reentrant duplicate jobs.
- The fallback revision changes only with successful data additions. Country
  completion and Promise.all completion cannot rebuild the same full map twice.
  Visible partial timeout behavior and the original failure states remain.
- A late complete image cancels pending fallback painting before map installation.
  Existing pending-texture disposal protection and genuine navigation cleanup
  are preserved. Downloads and accepted image references are not discarded.
- Without a functional IntersectionObserver, the parent uses a passive scroll
  listener to update child visibility. Unchanged states are deduplicated; onload
  still forces synchronization for a late listener. View destruction removes
  fallback listeners. Modern observers keep their existing path.

Visible country-last fallback drawing fell from three calls to two, retaining
the partial preview and one full result. Hidden updates fell from three paints
to none until return, followed by one full result. Preparation is deferred, not
magically removed if a visitor returns; coalescing removes obsolete/duplicate
versions. Returning to a never-rendered scene still pays its required setup.

## Image and interaction verification

Fixed-pose, reduced-motion readbacks at 1885×1060 (7,992,400 raw RGBA bytes)
matched before/after on both WebGL 1 and 2:

| Surface path | Matching SHA-256 on each measured API |
| --- | --- |
| Normal precompiled image | `23ec0986e08273ea94bfb091bd6aba15d0036c2870df054c507f464269985df6` |
| Fully populated runtime fallback | `870f50ec915aab604b989ae93f71f486973f9dda50509a790a05f24ab04ab345` |

Each readback contained 537,370 varied pixels. This covers the measured
browser/GPU and fixed pose, not all hardware. A separate case delayed the
complete image by 13 seconds: while hidden it superseded the queued geography;
returning used the precompiled surface with zero painter calls and one visible
compile. Network/mission switching, polar-view selection and language changes
also passed browser acceptance. Text, controls, camera, rotation speed, geometry,
image bytes, filters and render budgets remain unchanged.

All 264 local tests pass. The new full-controller harness executes the actual
Earth IIFE using pinned Three geometry/math and mocked graphics/resources/events.
It covers hidden initialization, delayed maps, partial/all-failure geography,
duplicate revisions, context recovery, BFCache, late complete-map priority,
disposal and one RAF loop. Parent tests cover missing/invalid observation APIs,
scroll transitions, forced load synchronization and cleanup.

## Reproduction and limits

From a full Git checkout, run the local-only tool with
`node scripts/serve-scene-startup-probe.cjs --before 7e38163b --port 8781`.
Add `--fail-earth-surface --delay-earth-runtime 1500 --delay-countries 3500`
for the failure case, or replace failure with `--delay-earth-surface 13000`
for late complete-map recovery. The nonvisual audit records `earthWork` in
`#sceneChainAudit`. Pixel mode uses `pixelAudit=1`, `pixelFinalGeo=1` for full
fallback, and `webgl1=1` for the old context. No audit helper is imported by
production entries.

This targets optional compilation and fallback painting. It does not remove
every constructor/resize operation, cancel every background download, guarantee
every computer's frame rate, or make an unreachable first origin reachable.
No domestic hosting or domain was added. Temporary browser overrides were
restored, and no screenshots were committed.

## Release acceptance

Feature commit `90007938` was pushed after the data merge as
`3ba226b4f34ca7c1fabc0aa64b376c3c6c893995`; Pages run `47658396970` succeeded.
Public entries verified app `82be29027e0a`, Earth `e300447217bd`, unchanged field
`6234728ed0a7`, and worker `c4d12a54485d0bf67e08`. Live acceptance verified that
exact Earth bundle ready, polar-view selection, mission ready and network
restoration, with no captured console errors. The public network displayed
16,573 records. The current loopback probe server was stopped.
