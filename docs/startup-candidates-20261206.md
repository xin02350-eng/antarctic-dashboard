# Startup candidates not adopted

Baseline: `c2f67211`, with app `1896375c7b97`, field `91e23c500a55`, Earth
`80768ba71f35` and worker `53011ffad8d945abf9e9`. These experiments use the
same browser session, 120 ms added latency, 1,250,000 bytes/s download and
4× CPU throttling on loopback. All sampled first frames stayed balanced.
The observations do not establish results for all computers or domestic ISPs.

## HTML document warming

A local-only wrapper fetched the exact upcoming scene document with ordinary
HTTP caching, consumed the response, and retained normal iframe navigation.
For three fresh network entries, parent-navigation-to-Earth-ready times were:

| Before (ms) | Candidate (ms) |
| ---: | ---: |
| 2054.4 | 2077.8 |
| 2067.8 | 2059.8 |
| 2077.9 | 2164.7 |

The medians were 2067.8 and 2077.8 ms. Each candidate trace had both a fetch
and an iframe response transferring 3,288 bytes; the baseline had one iframe
response. The speculative fetch was still in progress when navigation began.
This does not prove that a completed earlier fetch could never benefit a later
switch. It does show no stable cold-entry benefit for the tested wrapper, so
that wrapper was not added to production.

One separately observed first network-to-mission switch took 2754.3 ms with
already-downloaded images and 4× CPU throttling. There was no matching candidate
measurement, so it is only an initialization-profiling lead, not a comparison.

## Explicit decode before the existing upload

A second candidate used the accepted image's `decode()` before the existing
ready-map callback, only on pinned r128 WebGL 2. A one-second timer bounded
that optional wait; missing support, errors and timeout retained normal use of
the original image. No image, format, sampler or model was changed.

| Before field-ready (ms) | Candidate field-ready (ms) |
| ---: | ---: |
| 5885.7 | 5884.6 |
| 5794.9 | 5897.9 |
| 5855.3 | 5901.9 |

The medians were 5855.3 and 5897.9 ms. Median wait after the final image response
was about 370.8 and 390.4 ms. These small overlapping samples did not establish
a useful speedup. The optional decode code and timer were removed rather than
published. The API's semantics are described by
[MDN decode()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode).

## Measurement and next audit

The nonvisual probe now exposes `data-field-assets="ready"` and
`data-route-ready` on `#sceneChainAudit`. Locator text matching excludes script
elements in this browser, so waiting on script text incorrectly timed out even
though the image resource had completed. Attribute selectors provide the actual
checkpoint, and the old route marker clears immediately on a new click.
This helper is loaded only by the loopback probe, never by production entries.
Its attribute checkpoints were verified in a browser after restoring the exact
published runtimes: the field-assets marker became ready and a network switch
completed with the matching route marker. Browser CPU/network overrides were
cleared and the current loopback server was stopped. Runtime, entry and worker
build checks again matched the baseline hashes, so neither rejected candidate
is included in the website release.

The next concrete audit is whether a scene left before its first completed
frame still performs optional GPU preparation while another route is visible.
The existing visibility gate stops its frame loop, but the image-ready upload
callback should be checked separately. No performance benefit for that change
is assumed in advance.
