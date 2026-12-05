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
