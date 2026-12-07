# Smaller pixel-identical PNG recovery images

Baseline `4aa86db08e03211e79fa4dd0b737b2812e02f864`. This changes only the three fallback PNG deliveries, their provenance/integrity manifest, CI checks and local diagnostics. All HTML, CSS, JS source and four runtime files remain unchanged. Normal WebP loading, models, materials, mipmaps, renderer budgets, cameras, environment reflections, controls, observation freshness and password behavior remain unchanged. The static worker does not cache these recovery PNGs and its contents remain identical.

| PNG | Original bytes | Delivery bytes | Saving |
| --- | ---: | ---: | ---: |
| antarctic-glacier-storm-v4.png | 2387963 | 2270934 | 117029 |
| compacted-snow-crust-v2.png | 3077805 | 2931603 | 146202 |
| wind-carved-snow-v1.png | 3339006 | 3161636 | 177370 |
| Total | 8804774 | 8364173 | 440601 (5.0%) |

## Fidelity and provenance

Pillow 12.3.0 encodes the existing RGB8 files as PNG with optimize=True and compress_level=9. Dimensions and every decoded RGBA byte match the originals, independently verified with Pillow and a bounded Node PNG decoder. No resampling, palette conversion, quantization, near-lossless encoding or color-profile conversion occurs. Original input files have no color/profile metadata. Their caBX content-authenticity containers are not copied onto re-encoded derivatives, where the original signed-file hash would no longer validate. This is a delivery derivative, not a newly signed original. The manifest records the complete original/output file hashes, original source commit, full RGBA hash, dimensions, encoder and options. Original signed files remain available in that Git commit.

Reproduction uses the original PNGs from sourceCommit in assets/polar/png-recovery.manifest.json, Pillow Image.open on those inputs, then image.save(destination,format='PNG',optimize=True,compress_level=9). Encode into a separate temporary directory; compare full converted RGBA before replacing delivery files. Python/Pillow is an offline asset-authoring dependency only, not a browser or CI runtime dependency. The Node check verifies PNG chunk CRCs, dimensions/RGB8/non-interlaced encoding, decoded source-pixel hashes and complete output file integrity. CI runs it and is explicitly triggered by the PNGs/manifest/helper/test.

## Controlled recovery performance

Native Chromium loopback, fresh path per visit, normal CPU, reduced motion, 120 ms latency and 500,000 B/s throughput (about 4 Mbps). The diagnostic server deliberately rejects all three primary Field WebPs in both cohorts, causing the real existing PNG recovery path. Before requests return the original committed PNG bytes; after requests return the new deliveries. No production fault or experimental image-loader wrapper is used. The server rejects optional scene-worker registration equally, avoiding a cached-worker advantage. Record the actual child fullQualityMs translated to the root time origin, not tool waits or first draw.

| Visit | Root navigation to full quality, ms |
| --- | ---: |
| Before 17101 | 22230.6 |
| After 17102 | 21284.1 |
| After 17202 | 21178.7 |
| Before 17201 | 22294.6 |
| Before 17301 | 22117.1 |
| After 17302 | 21374.2 |

Median 22,230.6 to 21,284.1 ms: approximately 947 ms earlier in this forced-recovery workload. All visits reached full quality, ready branding and the original balanced tier. The first before/after pair's native resource entries confirm all three actual PNG byte counts above. This is not a normal WebP, healthy-connection, Earth or all-device loading improvement. Reduced motion intentionally stops continuous rendering, so its sparse renderFps counters are not frame-rate measurements.

Actual first full-quality framebuffer at the same viewport matches before and after:

- WebGL2: `9397871db9e87d1a93c2d6c4c4b95a29fdd6ed4e54214d10c97e43fd6cfa3283`.
- WebGL1: `a5268d57aa5bc9f984af18cec4a45fd13638b6eaf4d6235477a03f27b353a0bb`.

The local-only server now snapshots the three original PNGs and accepts failPolarWebp:true. Reproduce with node -e "require('./scripts/serve-scene-startup-probe.cjs').createServer({before:'4aa86db0',port:8781,failPolarWebp:true}).listen()" and the before/after path prefixes. No diagnostic import or new dependency is added to production.

## Additional investigation and access boundary

A current baseline Earth trace (before17001, CPU4, 120 ms, 1,250,000 B/s, reduced motion) recorded runtime start 418.9 ms, shader warm 528.7 ms, ready 1390.7 ms; renderer construction 23.4 ms, the two buffered spheres 5.4/2.3 ms, compile 29.1 ms and a 4096x2048 ImageBitmap source upload 74.2 ms. These are one local CPU/driver sample, not an isolated GPU benchmark or a comparison showing a new speedup. They support leaving already optimized sphere/route code unchanged rather than adding an unproven construction cache. Panorama bitmap preparation and reflection-orientation compensation were already shipped, as recorded in panorama-upload-20261207.md; the older first-bitmap report is historical, not current behavior.

The latest existing Cloudflare check run 146721315745 for ff2d1e0d completed successfully, build 92bcd332-7265-40db-a672-1a7b192c98ba, version a572eae6-8efc-4c18-bf4b-d98611cb801b. Its public output still provides only authenticated dashboard links, no public Worker hostname. A read-only Sites capability review and account listing found zero Sites; no Site, audience, credential, hosting configuration or separate mirror was created. Current first-origin mainland reachability remains unproven for all networks. This change does not claim to repair a blocked first connection, and no host/domain/proxy/VPN setting was changed.

All **461 tests pass**. Terrain source, runtime syntax/bundles, home entry, legacy fonts, static-cache generation and whitespace checks pass. All entry documents, both 3D frames, the runtime manifest/four bundles and worker independently match baseline after LF normalization. The local probe stopped, temporary tabs closed, and all network/media overrides were reset. Published acceptance is recorded below. The long-term performance goal remains active.

## Published acceptance

Feature `b56769cd` merged current observations and was published as `9e74f68d42e4809cdf1d635e9cc6a652a2f8ee90`. Pages run `47849024286`, job `146732429720`, completed every verification, observation-feed, artifact and deployment step successfully. Public downloads of all three PNGs match their full output hashes and independently decoded RGBA hashes. The public PNG manifest, three entry documents, runtime manifest and static worker match local bytes after text normalization. All four runtime identities remain unchanged.

Native public-browser acceptance loaded app `9b71eddcfad1`, ready precompiled/buffered Earth and ready/full-quality Mission with prepared terrain and branding, both at the original balanced tier. Returning to Network retained Earth's exact `256.5` ms first-draw marker; the foreground observation state was ready. These cached-visit markers verify functionality and reuse, not a new cold-load or frame-rate improvement. The captured log again contained one source-less MutationObserver diagnostic; no empty-console claim or new attribution is inferred from that log alone. The separately verified isolated-world capture remains documented in observer-attribution-20261207.md. The temporary tab was closed; no test process, override, authentication or manual takeover remains pending.
