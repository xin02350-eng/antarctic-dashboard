# Desktop presentation and direct-access performance

The user's long-term objective is faster mission/network loading and switching,
including ordinary domestic access, with exactly the current interface and visual
quality. No domestic host or domain is available. No hosting purchase or proxy/VPN
setting changes are part of this work.

## Current iteration

- Match same-origin Three.js image loads to the existing HTML/CSS preloads. Do
  not request an unnecessary CORS variant of the same image. Keep all texture
  dimensions, material values, geometry, camera presets, particles and controls.
- Re-encode three existing delivery WebPs losslessly. Before replacing each file,
  compare every decoded RGB pixel and both dimensions with its previous version.
  Total size: 5,897,020 -> 5,829,656 bytes; 67,364 bytes saved. Original PNG recovery
  files are untouched. Pixel and file hashes are in the delivery manifest.
- Register the optional desktop scene cache only after a settled scene, an
  eight-second head start for initial switching/preloads, and an idle callback.
  Skip registration for mobile, hidden pages, data saver, 2G and unsupported APIs.
- Cache 22 explicitly listed static resources, about 7.86 MB uncompressed,
  including the complete shell, scene documents, pinned Three/chart runtimes and
  original textures. Never intercept observation JSON, latest feeds, uploads,
  APKs, unknown paths or external services.
- Verify SHA-256 before installation, use a content-derived release namespace,
  reuse only equal-revision files, and activate only a complete installation.
  Normalize text line endings for Windows/Linux deployment parity. Keep one
  preceding cache and leave unrelated applications' caches alone.
- Entry documents prefer the network and can fall back to the complete cached
  shell after a failed/slow request. Versioned scene documents and assets read
  directly from the verified cache. A policy exception falls back to normal
  fetch; installation failures do not replace the working version. No automatic
  page reload or new visible UI is introduced.
- A changed entry clears only its old static cache before returning new HTML,
  so new application code cannot be paired with old cached CSS. Unknown asset
  version queries bypass the cache. The preceding release and observations are
  left alone.

## Validation

- 274 automated checks cover cache boundaries, content integrity, failed installs,
  old/new revision reuse, entry-document freshness and failure timeouts, response
  stream ownership, native worker timer bindings, registration gating, existing
  data handling, geometry, chart maintenance and runtime hashes.
- Real-browser test: one desktop browser, local origin, browser HTTP caching
  enabled, 120 ms added latency and 1,250,000 bytes/s download throughput. After
  installation, scene readiness measured from each iframe's navigation was
  289.5 ms for network and 441.5 ms for mission. Both were fully textured, with
  original render budgets and model draw counts. These are measured samples,
  not a universal FPS/load-time guarantee or a domestic ISP measurement.
- DevTools reports the scene documents, scripts and images served by the worker.
  The preview server recorded one real download for each of the five WebP files
  in the initial mission/network sequence, including the brand artwork.
- A separate browser session opened the cached network and mission while the
  preview origin returned HTTP 503 for static resources. Both reached `ready`;
  live observation requests still returned current data, full trends worked and
  both historical maintenance bands remained present.

## Boundary and next work

The first visit still needs to reach the existing GitHub Pages address. Client
caching cannot make an unreachable origin reachable before a successful visit,
or guarantee every domestic ISP, DNS path, browser or computer. No domestic node
has been activated. Browser storage can also be cleared or evicted. Observation
data continues to validate online rather than silently freezing an old snapshot.

Continue measuring cold entry overhead and CPU/GPU initialization, checking that
repeat navigation retains one scene per route and that releases/data updates are
never stuck behind static caching. Prefer reversible, measured improvements over
lowering visual quality. A genuinely independent domestic first-visit path needs
an accessible hosting destination supplied or approved by the user.

Implementation references: [HTML preload keys](https://html.spec.whatwg.org/),
[Service worker caching](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Caching),
[Worker update cache policy](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/updateViaCache).

## Direct entry follow-up

The normal desktop root previously downloaded a retired home and navigated to
`expedition.html` before the actual mission could start. Its speculative requests
still downloaded the retired ThreeGlobe library and font: 178,949 encoded bytes
in the controlled browser run. It also referenced external Google font services.
The `network.html` bookmark similarly loaded an old document before redirecting.

Both entries now derive their complete modern DOM, styles and app runtime from
`expedition.html`. Ordinary desktop and landscape-client visits stay on their
initial entry. The network bookmark starts the Earth preload lane immediately.
Its fixed entry view applies only while the URL is `network.html`; later SPA
navigation and Back/Forward remain free to select other views and stations.

The previous files are retained as `index-legacy.html` and `network-legacy.html`.
Exact opt-out (`legacy=1`) and the previous narrow mouse-window policy still
select them. Original content hashes are checked after line-ending normalization;
the shared legacy shell understands the retained filenames. Mobile layout and
the APK are not redesigned or rebuilt.

Browser acceptance at the same 120 ms / 10 Mbps test setting confirms direct root
and network loading, the original view/body, three station parameters, the global
globe query, narrow-window fallback, language, cache reopening, node selection,
mission/network switching, analysis totals, Back and bookmark-view restoration.
The root sample removed a top-level document navigation and reduced entry HTML
transfer from about 22.3 KB (two documents) to about 2.4 KB; network entry HTML
fell from about 13.2 KB to about 2.4 KB. The initial root trace
no longer requested the retired library or font. This reduces entry overhead; the
original full-quality 3D texture bytes and GPU initialization remain necessary.

Build/verification order: runtime bundles, `build-home-entry.cjs`, then scene
cache. CI checks all generated entries against the canonical app and verifies
their actual hashes. Scene runtimes, model geometry, textures, camera settings,
visible layout/copy and data behavior remain unchanged in this follow-up.

## Drawing-buffer follow-up

Foreground profiling found a visible resizing cost, rather than a dominant world
matrix calculation cost. The pinned Three.js r128 `setPixelRatio()` already calls
`setSize()`. Both scene controllers then called `setSize()` again, sometimes
allocating an intermediate drawing buffer before the requested final dimensions.

The shared scene-surface helper uses r128's `setDrawingBufferSize()` once and
preserves the exact CSS size, logical size, pixel ratio, physical floor rounding
and viewport. Requests with unchanged dimensions and DPR avoid canvas resets.
Independent renderers, outside canvas changes, older renderer APIs and the XR
guard are covered. The standalone observatory keeps its compatibility path with
no added script request. No geometry, texture, weather, lighting, render budget,
quality thresholds, camera settings or displayed UI changed.

Real browser instrumentation on a loopback fixture counted native canvas width/
height writes. Two passes through 1280×720, 1440×900, 1366×768, 1200×800,
1920×1080 and 1280×720 produced 40 writes before and 20 after. All corresponding
physical dimensions and CSS dimensions matched. The Earth also produced 20 writes
with identical targets and retained its polar-view control. A paired profiler
sample attributed about 497 ms / 312 ms to the old/new resize handlers across
the sequence; this is a local sample, not an end-to-end FPS guarantee.

Normal-animation acceptance covers mission → network → hardware photographs →
3D structure, detail-view selection, hiding/restoring the instrument, and returning
to the mission. All scenes returned `ready`. All 209 automated checks pass.

A proposed extra media-query DPR observer was removed before release because
the current emulation test did not provide a stable event/result match. Existing
window-resize handling is retained. No new polling or background render loop is
introduced. Browser profiler, temporary viewport, media and visibility overrides
were restored after measurement.

## Weak-network cache retirement correction

On HTML/release mismatch, confirm the actual origin version before retiring the
verified static cache. A browser HTTP-cache hit may still be an older deployment.
Matching HTML keeps its existing fast path; failed validation and a slow response
that loses to the cached-shell timeout keep all cached scene assets. No model,
layout, visible copy, observation polling or data access behavior changes.

The three previously failing regressions now pass, alongside 213 total checks.
Real-browser stale-entry and HTTP 503 fixture acceptance is recorded in
[the domestic-access audit](domestic-access-audit-20261206.md), which also records
the limits of the partial domestic host probe and the pending full-URL test.

## Compatibility-entry dependency follow-up

Eight retained dashboard/location/network HTML entries still loaded Leaflet from
unpkg, and three retained sensor entries loaded a floating Chart.js CDN URL.
Those blocking requests could delay old bookmarks or narrow-window compatibility
paths before a modern route or original legacy view became usable.

On 2026-12-06 the remote Leaflet script and stylesheet were compared byte for
byte with the existing local 1.9.4 distribution. Both matched. The legacy Chart
CDN response identified 4.6.2 and matched the official npm minified distribution
exactly. Its archive integrity and MIT license were retained. The modern app's
existing Chart distribution was not changed or upgraded.

Only the eleven HTML library URLs changed. Tests restore those URLs to their
previous strings and compare complete original normalized page hashes, covering
all remaining text, layout, markup and handlers. Vendor bytes are pinned with
hashes and preserved across Git checkouts with narrow `.gitattributes` rules.
Map marker images and chart source maps resolve locally. The original map tile
provider and all map settings remain unchanged.

A loopback CSP fixture allowed only same-origin scripts and styles. The retained
network map initialized and its Nanjing popup opened; the location map initialized.
The retained sensor path initialized ten chart
canvases using the pinned local Chart script without script errors. The normal
sensor entry still opened its corresponding modern route. All 216 checks pass.
No production CSP or other interface change was added. This removes two foreign
library origins from those compatibility paths; OpenStreetMap tiles and optional
legacy-home font/recovery links remain explicit external dependencies.

## Transparent wind-plume GPU follow-up

The plume envelope is zero beyond padded UV bounds y < 0.115 or y > 0.975. The
accepted shader returns the exact original RGB and zero alpha in those regions
before evaluating the noise. It preserves the original arithmetic and order
everywhere else. No fragment is discarded, so the original blending/dithering
path remains. A fragment-high-precision guard retains the original path on GPUs
without that support. Geometry, density, noise inputs, speed, color, lighting,
textures, camera, render budgets and UI are unchanged.

Two earlier proposals that reordered the noise/envelope calculations were not
adopted: a 3,600-second sample produced six one-byte channel differences per API.
The final candidate preserved the original calculation order and was extracted
from the actual production material for verification.

On the measured GPU, WebGL 1 and 2 high-precision cases at 0, 0.1, 1, 7.31, 19.4,
123.456, 3,600, 54,000 and 1,000,000 seconds, plus medium-precision cases through
19.4 seconds, compared **33,331,872 RGBA channels with zero differences**. Three
seeds/strengths and both unobstructed and depth-occluded backgrounds were tested.
The Node checks retain the complete original shader hash after removing only the
added guard and verify the zero-envelope bounds with a conservative rounding
margin.

Native disjoint timer queries, seven alternating samples of twelve draws at
1024×512, measured median plume draw time of 4.785364 -> 4.470468 ms on WebGL 1
and 4.783645 -> 4.473333 ms on WebGL 2 (about 6.5%). This is an isolated shader
measurement on this GPU, not the site's load-time or whole-frame speedup. It does
not prove identical timing or bitwise output on every GPU driver.

Reproduce with `node scripts/serve-snow-shader-probe.cjs`, then open the printed
loopback URL and run pixel verification before timing. The page compares actual
GL output and ignores disjoint/unavailable timer measurements. A missing WebGL
context cannot produce a passing pixel result.

All 218 checks pass. Integrated acceptance covers mission, network, hardware 3D,
above-view selection and hide/restore. Scene runtimes reached `ready`; the Earth
runtime and all data/UI functions remain unchanged.
The instrument-frame request revision is advanced so a newly loaded app does not
reuse a previous drawing document from the browser HTTP cache during rollout.

Published as `aa74cd2332548d5957ce2f35dd15627f1a9a68b5`; Pages run
`47638532711` completed successfully. The later observation-data deployment also
succeeded. Public entry documents reference app `0eeb7ebed452`, field
`7a840b370267` and unchanged Earth `3e1993161646`; the worker release is
`44ef21dd2dd7dba5f9f3`. Live browser checks verified mission and network ready,
hardware 3D, photo/3D hide-and-restore and returning to mission, with no captured
console errors in that acceptance session. Current observation timestamps and
record counts displayed normally. These are functional checks, not a nationwide
first-load or frame-rate benchmark.

## Syntax-only runtime delivery follow-up

The three runtimes had remained unminified because the previous release build
had no installed printer. Build-only Terser 5.51.4 and Acorn 8.19.0 are now pinned
with registry integrity in package-lock.json. The printer removes redundant
whitespace and ordinary comments, retaining license comments. Compression,
identifier mangling, property mangling and module conversion are disabled.
Original source files, CSS, markup content, textures and model geometry are
unchanged.

Every printed source must parse to the same Acorn syntax fingerprint as its
original before any bundle is written. Location/raw-quote metadata and ordinary
object shorthand notation are normalized; keys, values, operators, statement
order, names and directives remain in the comparison. The special `__proto__`
shorthand distinction is retained. Tests demonstrate that altered calls,
operators, optional chains, regex flags, string values and prototype syntax
fail comparison. A separate comparison against the previously published full
runtime programs also passed, ignoring only top-level empty bundle separators.

| Runtime | Previous bytes | Compact bytes | Previous gzip bytes | Compact gzip bytes |
| --- | ---: | ---: | ---: | ---: |
| App | 151,772 | 130,044 | 47,073 | 41,500 |
| Field | 95,922 | 71,765 | 27,964 | 21,531 |
| Earth | 39,018 | 32,664 | 13,528 | 11,168 |

The combined gzip reduction is 14,366 bytes (about 16.2% of these three scripts,
not the complete site). Cached visits need not transfer these files again.
Pages installs tools under runner.temp outside the public artifact directory;
visitors acquire no new package, CDN or API dependency. Use `npm ci --ignore-scripts`
before runtime builds/checks, or provide the installed tool directory using
`--dependencies`. An explicit `--no-minify` build remains available; a missing
printer cannot silently change a requested compact build into a different mode.

All 220 tests pass. Browser acceptance covered full-quality field and Earth,
hardware photographs/3D hide-and-restore, channel/trend rendering, initial
100-record access, password unlock to all 16,563 records, language and A02 scene
selection. The full-table automation session experienced a DevTools frame-tree
timeout after unlocking; this is recorded as a remaining large-table profiling
question, not counted as successful smooth full-table navigation. A separate
hardware session verified scene restoration normally.

In a loopback comparison with 120 ms latency and 1,250,000 bytes/s download,
the Earth iframe first-draw samples were 1,548.0 / 1,545.5 / 1,526.8 ms before
and 1,510.6 / 1,569.4 / 1,530.4 ms after. A field pair was 5,365.7 / 5,345.0 ms.
These overlapping small samples do not establish a stable whole-page speedup;
they confirm usable full-quality startup, with the byte reduction measured
separately. Both field samples kept balanced quality, 39 model draws, ready
environment and brand; both Earth versions used the precompiled original map,
balanced quality and DPR 1.5. Test network emulation was removed afterwards.

Printer option reference: [Terser API](https://terser.org/docs/api-reference/).

Published as `461c45b6a4d846afe8786bbbee0e288c7dcaef9a`, Pages run
`47641489891` succeeded, including the external build-tool installation and
runtime verification. Public root/field/globe documents now load app
`c17459a18dc8`, field `396374d464c5` and Earth `80768ba71f35`; worker version is
`5c55d909d83b9a66c040`. Live browser acceptance confirmed both compact scene
runtimes ready and a return to mission ready, with no captured console errors.
The public overview showed 16,564 records and a current 18:48 observation, so
the data-only deployment feed continued to advance normally.

## Shared terrain-vertex classification follow-up

The terrain split previously recomputed the same vertex radius for each triangle
reference. The terrain's Float32 position attribute does not change during this
split. A bounded Uint8Array now retains the exact `Math.hypot(x,z) > 35` result
once per vertex; each triangle uses those three original Boolean results. The
original radius operation, threshold, triangle order, indices, shared attributes,
material assignments, opacity and depth/shadow behavior are preserved. The
192-segment grid reduces radius evaluations for this step from 221,184 to 37,249;
the largest clamped grid uses a 50,625-byte temporary classification array.

Tests compare complete original core/apron index buffers across twelve grid
configurations, including actual quality tiers, fractional input, default and
clamped limits. They also retain attribute sharing, index type and material
depth settings, and count the actual production radius calls. All 222 tests
pass. The existing shader and cached-noise equivalence checks still pass.

Run `node scripts/benchmark-terrain-partition.cjs` to reproduce the warmed,
isolated CPU comparison. Node v24.18.0, ten warm-ups and 21 alternating samples
produced the following local medians (ms):

| Grid segments | Original partition | Cached partition |
| ---: | ---: | ---: |
| 64 | 0.313 | 0.111 |
| 96 | 0.840 | 0.303 |
| 192 | 3.696 | 1.768 |
| 224 | 5.335 | 2.040 |

This saves a few milliseconds of this construction step on the measured CPU;
it is not a whole-page load-time or frame-rate improvement percentage. It does
not alter Earth rendering or the existing adaptive render budgets.

The field iframe and standalone environment URL revisions advance together.
Browser acceptance covers full-quality mission, hardware instrument, detail and
above-view selection, network ready and returning to mission ready. The new
field still reports 39 model draws and 57 complete-scene draws, with ready
environment, brand and quality states. The known browser-injected, empty-source
MutationObserver diagnostic appeared in the loopback session; no application
source was changed in response to it.

Published as `3c497fdd6588bdfe23424bec4c4b3cc5f097aa45`; Pages run
`47642447721` succeeded. Public entries now reference app `5e9a5b41a22f`, field
`f6a279e362eb`, unchanged Earth `80768ba71f35`, and worker
`f94e1501124fdfb8d66b`. Live acceptance verified that exact field bundle with
ready environment/quality, network ready and mission restoration, with no
captured console errors.

## Overlap ready texture uploads with remaining downloads

Full-chain profiling found a large first-draw texture-upload burst after the
last field texture finished downloading. A four-times CPU-throttled trace
sampled about 570 ms inside texImage2D. Rather than lower any image resolution,
filtering, model detail or render budget, the field now initializes each original
ready texture after its final color/wrapping/anisotropy settings are applied.
That work can overlap the remaining image downloads. There is no additional
renderer, image request, placeholder material, timer or visible partial reveal.

This uses the pinned [r128 initTexture implementation](https://github.com/mrdoob/three.js/blob/r128/src/renderers/WebGLRenderer.js#L1972),
only for WebGL 2 with that revision and a supported API. Missing APIs and unknown
revisions retain ordinary rendering. An optional initialization exception marks
the same texture for normal-render retry; it neither triggers an image fallback
download nor changes environment-ready state. Original PNG recovery, late
duplicate callbacks and context restoration remain covered by tests.

The initial WebGL 1 candidate produced a repeatable raw pixel difference, so
early uploading is explicitly disabled there. Its cause is not established by
this probe. WebGL 1 retains the original upload timing and texture versions.
After that guard, before/after raw RGBA captures at 1885×1060 match for each
tested API, with a fixed first pose and reduced motion:

| Context | Before and final SHA-256, 7,992,400 raw RGBA bytes |
| --- | --- |
| WebGL 2 | `72d0250aa3d7a19b5df547e3a0d8ead902041a653bc4a39ddf4627ff40e653d1` |
| WebGL 1, original path | `ed7262116006de75693d1a37696de59b4207f94776edc32c1f1154dda966d9ac` |

Both readbacks contain roughly two million varied pixels, not a blank canvas.
A separate JPEG capture pair was byte-identical; the raw GL readback is the
pixel-level evidence. These checks apply to this browser/GPU and fixed pose,
not every GPU driver. All 226 automated checks pass, including configured
sampling values, optional API failure/retry and original PNG recovery. Full
normal-motion acceptance covers mission, instrument hide/restore, network and
returning to mission. Earth runtime, data behavior and all visible UI are
unchanged.

Controlled loopback samples used 120 ms added latency and 1,250,000 bytes/s
download, fresh per-case asset paths, a foreground tab and the same balanced
first-frame quality. With 4× CPU throttling, three cold parent-navigation-to-
field-ready samples (ms) were:

- Before: 5958.6, 6101.9, 6090.6; median 6090.6.
- After: 5788.7, 5796.3, 5801.0; median 5796.3.

The measured median difference is about 294 ms (4.8%) for this condition.
The median wait after the final image response fell from about 582 to 326 ms.
A normal-CPU cold pair was 5789.0 / 5734.6 ms; this single pair is insufficient
for a general speedup claim. Four cached 4× CPU samples ranged from 1282.9 to
1545.3 ms before and 1306.5 to 1503.5 ms after, with overlapping variability.
No stable cached-visit speedup or regression is established by those small
samples. These figures are not domestic ISP timings or an all-computer promise.

For reproduction from a full Git checkout, run
`node scripts/serve-scene-startup-probe.cjs --before bb8b6eb0 --port 8781`.
The loopback-only tool injects an audit helper into before/after documents,
keeps native HTTP caching and disables service-worker installation for the
comparison. It exposes timing snapshots in the nonvisual `#sceneChainAudit`
script. Pixel mode is opt-in on field-frame.html using `pixelAudit=1`; add
`webgl1=1` for the old context. Use reduced motion for a fixed-pose raw readback.
The helper is never imported by production pages. Temporary CPU/network/media
overrides were cleared after acceptance, and no screenshots were committed.

Published as `8d26d82b604ab08bdc3ff8cdb45db02ed1c8a336`; Pages run
`47645521127` completed successfully. Public entries load app `1896375c7b97`,
field `91e23c500a55`, unchanged Earth `80768ba71f35`, and worker
`53011ffad8d945abf9e9`. Live browser acceptance verified that field bundle with
ready quality, network ready and mission restoration, with no captured console
errors. The current startup probe server was stopped after acceptance.

## Inactive field texture preparation

The optional image-ready GPU preparation now checks scene initialization,
visibility/context eligibility and the embedding iframe's actual viewport bounds.
This fixes uploads continuing after a visitor leaves a still-loading field scene.
Source images, sampler settings, readiness and ordinary rendering on return are
preserved. Foreground WebGL 2 preparation still performs its original three
uploads; WebGL 1 retains its prior path. All 235 checks pass. Detailed operation
traces, pixel comparisons and scope limits are in
[hidden-texture-work-20261206.md](hidden-texture-work-20261206.md).

## Earth preparation during weak-network switching

Earth shader warming and fallback geography painting now wait for an eligible
visible view. Hidden geography updates coalesce, and identical final revisions
are not painted twice. Late full-quality maps still supersede queued fallback
work. Parent visibility has a passive, deduplicated scroll fallback when
IntersectionObserver is unavailable. All 264 checks pass; normal and fallback
map pixels match the baseline on both measured WebGL versions. See
[earth-preparation-20261206.md](earth-preparation-20261206.md).

## Field context-recovery preparation

Owned field scenes now coalesce reflection restoration while hidden and rebuild
before their next eligible mapped draw. Legacy synchronous callers and original
source maps remain supported. Pending-work eligibility has a bounds check without
adding layout reads to ordinary animation. All 274 checks pass, and real WebGL
context-loss/recovery probes preserved the baseline restored image on both APIs.
See [field-context-recovery-20261206.md](field-context-recovery-20261206.md).
