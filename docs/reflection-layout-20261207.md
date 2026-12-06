# Reflection layout batching

Baseline `f2cba9ac`, app `107353386dff`. Candidate app `887650889584`, worker `770c053b37ea47648580`. Field `a158eb658c04` and Earth `e9e343f4eefb` are unchanged.

## Startup profile

In-app Chromium at 4× CPU throttling, 120 ms latency, 1,250,000 B/s throughput, reduced motion. JS CPU sampling of a fresh Mission entry reported roughly 952 ms of samples in four `texImage2D` call paths, about 192 ms in one first-draw program acquisition path and 129/40 ms in two initial parent field-visibility geometry reads. These are sampled call-stack wall times, not isolated GPU timings or portable budgets. Mission reached full balanced quality around 5909 ms. Network also showed a large native texture-upload path and repeated `entry.measure` work in reflection mounting.

The largest texture/driver costs remain. This iteration addresses the repeated DOM read/write pattern found in the smaller surface effect setup. No texture reduction, model change, shader or render-budget adjustment is included.

## Change

Create all reflection markup, read every affected card's dimensions and radius, then update SVG geometry and paint properties. ResizeObserver entries are deduplicated and measured in the same two phases. Initial keyboard focus is applied after measurement. Pointer settling, keyboard parity, reduced-motion behavior, original-style restoration and the absence of an idle RAF are retained.

## Browser comparison

Loopback probe with baseline `f2cba9ac`, the same network/CPU conditions, fresh path prefix per visit, order before/after/before/after/after/before. Each Network visit mounted three node-card reflections three times as its observation readouts settled.

| Visit | First mount (ms) | Second (ms) | Third (ms) | Sum (ms) |
| --- | ---: | ---: | ---: | ---: |
| Before 605 | 47.5 | 11.0 | 8.3 | 66.8 |
| Before 607 | 37.7 | 11.9 | 8.4 | 58.0 |
| Before 610 | 38.1 | 19.7 | 7.9 | 65.7 |
| After 606 | 27.3 | 7.4 | 5.0 | 39.7 |
| After 608 | 25.3 | 6.2 | 5.0 | 36.5 |
| After 609 | 25.2 | 6.5 | 4.8 | 36.5 |

Median first mount: 38.1 → 25.3 ms. Median sum: 65.7 → 36.5 ms. These are effect-mount timings, not total page-load improvements. Repeated live DOM comparisons matched original viewBoxes, all four outline paths, gradient coordinates, stop opacity, card dimensions and inline styles. A Trends visit had zero matching reflection surfaces in both versions; it receives no claimed benefit.

Four additional functional tests verify batched layout reads, deduplicated resize, original pointer/focus outcomes, reduced motion and cleanup of authored style priorities. No extra animation loop or delayed initial presentation is introduced. All temporary browser overrides were reset.

## Access boundary

No hosting, domain, DNS or routing changes. Existing [domestic HTTP probe results](domestic-access-audit-20261206.md) remain the relevant access evidence; this CPU/layout change cannot guarantee access to an unreachable origin.

## Published acceptance

Feature `0735a684` was pushed after merging current remote state as `0ed177f8a2c109f5bbc9ac31bca8c8b0093c176f`. Pages run `47673727939` succeeded, including the new layout suite. Full local suite: 292 passing tests; all generated-delivery and whitespace checks passed.

Direct public HTTP checks returned app `887650889584` in both ordinary and fresh-query HTML and worker `770c053b37ea47648580`, HTTP 200. The first browser visit used previously cached app `107353386dff`; it was not counted as new-version acceptance. A fresh verification query then loaded app `887650889584` and verified Network ready, three original reflection frames (359×100), keyboard focus reaching the next node, Mission full-quality presentation, and return to Network ready. Existing clients may briefly retain the preceding valid shell according to ordinary cache lifetimes.

Both the old cached browser visit and the new bundle visit emitted the previously observed source-less `MutationObserver.observe` error during CUA page opening. No application source was attached to those log records; this acceptance does not claim an empty console. The actual controls and both scene transitions completed. The normal website imports no diagnostic fixture. The loopback server, temporary tabs and CPU/network/media overrides were cleaned up.
