# Panorama upload and reflection orientation

Baseline `5cfad53f` includes the verified detail/Earth bitmap path. This iteration extends the same guarded path to the original panorama, without changing its file bytes, sampling, dimensions, sky UVs, reflection resolution, materials, lighting, camera or UI.

GPU bitmap sources are vertically inverted when the texture requires flipY. The existing CPU reflection downsampler needs the original orientation. The loader now privately tracks textures whose bitmap was actually inverted, and its paint method compensates only those sources using a saved canvas transform. Ordinary images and non-inverted bitmaps keep the original drawImage call. The canvas state is restored even if drawing fails. The orientation mark survives graphics-context loss and is cleared on genuine disposal. Existing unsupported/API-timeout/mobile/WebGL1/hidden-route and PNG recovery behavior is retained.

## Controlled browser observations

In-app Chromium, foreground, reduced motion, CPU 4×, latency 120 ms, 1,250,000 B/s download/upload. Fresh path per visit, no worker, order before/after/before/after/after/before. No experimental loader wrapper was enabled.

| Visit | Fully ready (ms) | Panorama upload (ms) | Scene self long tasks (ms) |
| --- | ---: | ---: | --- |
| Before 804 | 6106.1 | 224.0 | 596, 229, 253 |
| Before 806 | 5665.1 | 145.9 | 389, 148, 178 |
| Before 809 | 5799.1 | 164.0 | 397, 173, 193 |
| After 805 | 5783.3 | 17.2 | 557, 68 |
| After 807 | 5685.2 | 17.1 | 372, 65 |
| After 808 | 5799.9 | 18.2 | 378, 70 |

Median panorama upload: 164.0 → 17.2 ms. Median fully ready: 5799.1 → 5783.3 ms, a small difference within network/sample variation, not evidence of a substantial total-load improvement. Remaining long tasks fell from three to two; in these samples the preparation/first-render portion also shortened. These are CPU/driver wall observations, not isolated GPU timings or universal device guarantees. All candidate panorama Blob fetches reported transferSize=0, reusing the already requested 1,657,010-byte WebP.

## Visual and recovery checks

Raw RGBA hashes match baseline, using unchanged actual quality tiers:

| Profile | Size | Before and candidate SHA-256 |
| --- | --- | --- |
| Balanced WebGL 2 | 1885×1060 | `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7` |
| Low WebGL 2 | 1280×720 | `b839e29b6db8b3dd70e52e6f3651c586eb1bb62dd0253b253661422df21cc29f` |
| Economy WebGL 2 | 1024×576 | `edb4bb8631ebb43f717ac5fd435c3281d1d03f6ba9a595080ac9d8d5bcc9d279` |
| Balanced WebGL 1 | 1885×1060 | `79fe9a8b30b92a2e60a988f0260b330d368ce1d926aa5faf6987cd47060b4702` |

Low/economy were selected by the loopback fixture through the real existing render-budget factory, not by changing production quality rules. WebGL 2 captured three actual ImageBitmap uploads; WebGL 1 kept HTMLImageElement maps. Native context loss/restoration reproduced the same balanced WebGL 2 hash, including its environmental reflection. Temporary browser emulation was reset.

Two additional functional tests verify correct canvas-orientation handling and caller-state restoration on draw failure. Field integration tests now verify all three primary maps take the optional source and PNG recovery stays original. Public cache boundaries for both scene frames and standalone scripts are advanced together.

## Access boundary

No host/domain/DNS/routing changes. The existing [domestic access audit](domestic-access-audit-20261206.md) still describes observed access failures; this renderer change cannot guarantee first access from all domestic networks.

## Published acceptance

Feature `8bfbc811` was pushed after merging current remote state as `749b6caf27411bb83f223155e8a95a2c36e3e4e0`. Pages run `47678295896` succeeded. Full local suite: 307 passing tests; all three delivery verifiers and whitespace checks passed. Public runtime hashes: app `4e92a6e12a77`, field `e5c24432ced4`, Earth `46b25114cbb1`, worker `d3e275000289c6b7f0f5` (HTTP 200).

The first browser navigation retained the preceding valid cached shell. After automatic scene-cache update, a normal reload selected the new app and frame revision. New-version acceptance verified Mission full quality, Above view selection, Network ready, and return to Mission full quality with Above still selected. The tab's sole captured error was the previously observed source-less CUA MutationObserver message on initial old-shell opening, before the new-version reload; no additional error record appeared during the accepted new-version transitions. Standalone observatory also loaded the new `scene-textures.js?v=20261207d`, reached full quality and accepted Detail view selection. Temporary tabs, local probe server and browser emulation settings were cleaned up. No diagnostic fixture is imported by the production app.
