# 2026-12-06 performance pass

Constraint: preserve the current desktop layout, copy, artwork, rendering quality,
observations, archive gate, maintenance annotations and interactions. No mobile
redesign or APK rebuild. The user has not bought domestic hosting or a domain;
optimize the existing GitHub Pages deployment first. Do not claim domestic nodes
have been enabled.

Implemented:

1. Generate small latest-observation feeds with statistics computed from the full
   real archive at deployment. Default mission/network/hardware views use these;
   archive, analysis and extended trend views load the complete original history.
2. Conditional validation and parsed-result reuse prevent unchanged minute polls
   from redownloading/reparsing the full archive. Original endpoints remain the
   fallback. Preserve cancellation, empty/error handling and data freshness.
3. Parse observation timestamps once while normalizing. Preserve duplicates,
   exclusions, ordering and the complete record schema.
4. Reduce repeated static-local-matrix work in the instrument and Earth without
   changing geometry, lighting, textures or the render budget. Verify exact matrix
   equivalence. Keep genuinely animated transforms dynamic.
5. Host the pinned Leaflet distribution locally with its license. Existing map
   artwork stays unchanged; map tiles remain an external dependency.
6. Data fidelity, history upgrades, polling/cancellation, empty nodes, matrix
   equality and terrain equality are covered by tests. Browser checks confirm the
   first mission request uses only the small feed; full trends then request the
   original archive and the ledger retains the latest-100 allowance.

Published baseline: app.21e5847e8b02.js, field.35d206fff377.js,
earth.a1b256850bcf.js. Three field WebP images total 5,897,020 bytes;
Earth surface WebP is 710,336 bytes. Keep their pixels unchanged.

Measured on the same archived input (16,511 source rows, 16,508 valid records):

- Initial observation file: 4,022,299 bytes -> 21,803 bytes. Gzip comparison:
  349,411 -> 3,236 bytes. This concerns observation data, not all scene downloads.
- Full normalization median, 22 timed iterations after warmup: 13.11 ms -> 6.62 ms.
- Repeated local terrain sampling, 100,000 height evaluations in the same JS
  context: 64.19 ms -> 18.34 ms, with identical accumulated values and 10,000
  strict-equality coordinate checks. This is a CPU microbenchmark, not a promised
  end-to-end frame rate.
- Browser DOM diagnostics confirm 57 static local transforms cached in the field
  instrument and 18 in the globe/orbit. Animated transforms remain live.

No texture pixels, geometry detail, lighting, snow density, CSS layout or displayed
copy was changed. The existing renderer's adaptive budget is unchanged. Desktop
Earth requests the high-performance graphics preference; browsers choose the GPU.

Original data files remain authoritative. Latest feeds are derived automatically
from the deployment checkout; requests validate with ETag/Last-Modified and retain
already parsed arrays on unchanged responses. Missing feeds fall back to the
original files. Archive, analysis and extended trends always read complete data.

Domestic infrastructure has not been activated. The site is still hosted on
GitHub Pages, and OpenStreetMap tiles remain external. No paid service was bought.

## Presentation continuity pass

- After the visible scene reports ready (or its fallback settles), prepare the
  other scene's original assets, chart/map libraries, both hardware photographs
  and complete observation history during idle time. Use low request priority;
  skip automatic preparation for hidden pages, mobile, data saver and 2G links.
  Preparation does not instantiate another iframe or WebGL renderer.
- The latest feed contains a SHA-256 revision of the exact original source file.
  A prepared history is used immediately only when its revision matches. The
  normal conditional request still validates it on entering a history view.
  Foreground and background consumers share downloads, with independent consumer
  cancellation. A fast click during the initial short-feed request still loads
  complete records before rendering archive/analysis views.
- Reuse immutable-array statistics, column lists, timestamps, chronological chart
  rows and range selections. Keep all samples, zero values, original units,
  elapsed-time axes and maintenance intervals.
- Reuse one detached archive table between routes, outside document-wide finish
  scans. Returning to it preserves its scroll position. Small prefix updates
  insert new rows and remove only the capped tail; corrected data rebuilds in
  idle batches. Browser scroll anchoring is included when restoring position.
  Relocking the history gate still immediately returns to 100 visible records.

Repeated-computation benchmark on the same 16,510 valid records, 25 samples after
warmup in the same Node.js context, with equal summary/column outputs:

| Operation | Before this pass (median) | Prepared result (median) |
| --- | ---: | ---: |
| Full-archive summary | 4.193 ms | <0.001 ms |
| Table column discovery | 10.539 ms | <0.001 ms |

These measure reused CPU results, not initial downloads or end-to-end frame rate.
The first computation is still required for a new dataset.

Validation: 187 automated checks pass. Local browser checks cover mission →
network → full trends → archive → analysis → hardware photographs/3D and return.
Both the capped 100-row archive and unlocked 1,200+ row fixture retain the same
visible record and offset (within one CSS pixel) while new records arrive.
Returning from analysis retains the archive's 1,440 px scroll position without
connected archive rows burdening the analysis page. Password unlock/relock,
complete-history totals and both historical maintenance bands remain functional.

No CSS, visible copy, photographs, scene geometry, textures, snow or rendering
quality was changed in this continuity pass.
