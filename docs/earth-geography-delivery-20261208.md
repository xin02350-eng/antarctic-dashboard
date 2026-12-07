# Smaller identical fallback geography for Earth

Baseline `ae9e5900`. The ordinary lossless WebP, its 4096x2048 pixels and URL, the real Earth painter, original GeoJSON datasets, all Field/terrain code, models, shaders, quality settings, controls, markup/CSS/copy and observation behavior remain unchanged. The only runtime behavior change is the source of fallback geography after the primary image fails or times out. No extra geography request occurs on normal successful image loading.

Earth `1b4ad073c19d` becomes `8bfeed8eea31`: +184 raw / +65 gzip bytes. App `95d3a88d8a91` becomes `09bd77dc939c` only to advance the Earth document query from 20261207w to 20261208a; raw size unchanged, gzip +1 byte. Field `cf32dddf0ce1` and terrain `ff8b5ecab457` are identical. Worker `e0f544e546a63bf1e0f1` retains 23 resources, 7,782,157 normalized bytes. The fallback JSONs are not added to its cache allowlist; live-data and cache-registration rules stay unchanged.

## Generated transport copies

The new builder writes surface-countries.json, surface-geolines.json and surface-rivers.json from the original datasets. It removes only unused feature properties, retains every geometry value/feature order, top-level and non-property feature fields, country ADM0_A3 fill codes, and source/license/copyright/attribution properties. Original full files remain available and unchanged. The manifest records complete normalized source/output hashes, counts, sizes and the unmodified painter hash. Generation is deterministic and checked in CI.

| Dataset | Source gzip bytes (normalized LF, level9) | Compact gzip bytes |
| --- | ---: | ---: |
| Countries | 208316 | 93351 |
| Reference lines | 15082 | 11861 |
| Rivers | 15117 | 11502 |
| Total | 238515 | 116714 |

This removes about 51.1% of fallback transfer bytes without simplifying any coordinate or redrawing any imagery. The actual local HTTP source responses had 238,526 encoded bytes because of their local line endings; candidate responses had 116,714. This is not a 51% improvement in ordinary website loading.

Compact-data network, HTTP and JSON-parse errors retry the corresponding original dataset once. Existing parallel fetching, partial-data deadline, late completion, hidden preparation, context recovery and primary-map precedence remain. Disposal/cancellation prevents a new original retry, including when AbortController is absent. A failure of both copies retains the existing honest bounded fallback rather than an endless retry.

Four new tests verify full geometry/metadata invariants and bytes; compare every actual Canvas command emitted by the unmodified painter for original versus compact inputs; cover network/HTTP/JSON recovery; and cover disposal without AbortController. The existing runtime harness treats whole-dataset unavailability as failure of both sources, while dedicated tests inspect individual requests. All **467 tests pass**, including the existing partial/hidden/late/original recovery tests. Geography generation, terrain source, runtime syntax/bundles, home entry, fonts, static cache and whitespace checks pass. Entry markup matches baseline except runtime delivery hashes. Field/observatory, source datasets/painter and primary WebP independently match baseline.

## Native recovery evidence

Loopback Chromium, normal CPU, reduced motion, fresh URL prefix per visit, latency120ms and500,000B/s download/upload. The primary surface deliberately returns HTTP503 equally in both cohorts, invoking the existing actual runtime-geography path. No fault is injected into production. The probe rejects optional cache-worker registration in both cohorts. Child first-mapped-draw markers are translated to root navigation time, not measured from tool waits. Every draw contains countries, lines and rivers and reports surfaceSource=runtime.

| Visit | Root to mapped Earth, ms |
| --- | ---: |
| Before22101 | 3168.3 |
| After22102 | 2236.5 |
| After22202 | 2194.6 |
| Before22201 | 3122.1 |
| Before22301 | 3167.1 |
| After22302 | 2216.0 |

Median 3,167.1 to 2,216.0ms, about951ms earlier in this forced-failure emulation. Paint times varied across both groups; no separate drawing-CPU, normal-WebP, public-origin, all-device or FPS speedup is claimed. Network emulation timings are not a physical-bandwidth or nationwide-access guarantee.

Actual first-frame RGBA at the same viewport matched before/after in both WebGL2 and WebGL1: `cf9841ab75dc934f9ccfb46f50bdcbb030f0992d932bb238fc7806fad6ad5cbd`. This is the runtime-recovery picture, not the ordinary precompiled-map hash. In a separate native visit, all three compact files also returned503; all three original files then returned200, and the same ready frame/hash was restored. The new local-only failCompactGeography option reproduces this compound failure; it is not imported into production.

## Rejected vector alternative

A prior offline SVG transport experiment reduced gzip size to318,589bytes, or229,090 with coordinates serialized to equivalent native float32 precision. A direct-alpha variant was228,839bytes. All three rendered identically to one another but differed from the original WebP:3,384,774 pixels, maximum channel difference8/255 and RMSE0.49982. The WebP control exactly matched canonical decoded hash `9118f63065fcfcc007a0bf2c1a064b52c0b14f679ddf81365b93af329040dc04`; the SVG hash was `616eeb28d113e9af4b399d978179eedf1d129bf3bf814f77ebd4257d2c055f38`. A current native-Canvas control also differed, so the precise renderer step causing differences is not attributed. No SVG replaces a production image.

The local-only generator/probe scripts retain this investigation without storing or publishing generated SVGs. Reproduce with node scripts/generate-earth-vector-probe.cjs tmp/earth-vector-probe, then node scripts/serve-earth-vector-probe.cjs tmp/earth-vector-probe and the printed measure button. Probe durations include readback/comparison/hash work and are not decoder benchmarks. This alternative was rejected in favor of equivalent input data with unchanged painting.

All local servers stopped, temporary tabs closed and network/media overrides reset. No primary-checkout edits, purchased host/domain, alternate public origin, account/credential or proxy/VPN setting change occurred. The existing overseas-first-origin access boundary remains; the long-term goal stays active. Published acceptance follows below.

## Published acceptance

Feature `4076c99f` merged current observations and published as `4597e62f078454f97cd02ce22e75d872dfdc8dc4`. Pages run `47868137385`, job `146799945872`, completed every verification, feed, artifact and deployment step successfully, including the new geography generation/Canvas-equivalence checks. Initial public API TLS reads retried successfully against the same head/run; no deployment restart or security/network setting change was used.

The public three compact datasets, geography manifest, three root documents, Earth frame, static worker, runtime manifest and four runtime files match complete normalized local hashes. Separate public HTTP gzip requests verified the largest dataset's actual encoded body: original countries.json **215,418bytes**, compact **95,452bytes**; both decoded to their exact source texts. The server's compression settings differ from the local level9 table, so these are separate wire measurements, not a public latency benchmark.

Native public acceptance selected app `09bd77dc939c`, Earth frame 20261208a and runtime `8bfeed8eea31`. Earth reached ready with buffered geometry, its unchanged precompiled surface and balanced tier. Polar/network view controls worked; Mission reached ready/full quality with prepared terrain, branding and balanced tier. Returning to Network retained Earth's exact `1272.6`ms first-draw marker. Nanjing, Northeast/Harbin and Antarctica labels and the ready observation state were present. The captured error/warning list for this visit was empty. These are functional/reuse markers, not a public cold-load/FPS claim.

The temporary acceptance tab closed. All probes remain stopped, with no browser override, authentication or takeover pending. The long-term optimization goal remains active.
