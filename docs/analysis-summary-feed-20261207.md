# Complete analysis statistics from the small observation feed

Baseline `bf10885b`. Candidate app `d4aa8ca0b882`; field `64d2abea99bc` and Earth `46b25114cbb1` unchanged; worker `0cfe59250e5f4f57299b`.

The Analysis view shows statistics, coverage and chronology derived from all observations. It previously downloaded and scanned the full source on entry despite most complete summary values already being in the latest-100 feed. The feed builder now also computes the original eight group coverage counts using the original station-dependent channel definitions and any-valid-value rule. Zero remains valid; missing values remain excluded. Group definitions live in one shared helper. The browser uses the full-data metadata, never estimates coverage from the newest 100 samples.

The renderer consumes the same summary values and keeps its original labels, template, percentage formatting, styles, battery estimate and chronology. Analysis intent no longer starts an unnecessary speculative full download. Password-unlocked archive and extended trends still request complete history. Existing old feeds missing coverage metadata upgrade to the full endpoint before rendering Analysis; malformed count arrays fall back to that endpoint. Normal feed validation/revalidation and source-revision checks remain; observations are excluded from the static scene cache. Mobile/native full-source paths remain intact.

## Verification

Four new analysis tests cover all three station mappings; exact complete group counts and summary values; zero/missing measurements; first S/E and GPS observations outside the newest 100; defensive copies; old/malformed metadata recovery; changed historical coverage with unchanged newest records. An additional scheduler test verifies that analysis intent avoids full-history speculation while archive intent retains it. Full suite: 343 passing tests. New tests are included in CI.

Controlled foreground Chromium: CPU 4x, 180 ms latency, 500,000 B/s, reduced motion, fresh path on each visit, scene worker unavailable. Time ends when the statistics DOM and surface mounting are ready, not when every background image is downloaded.

| Visit | Complete statistics ready (ms) | Observation transfer (gzip bytes) |
| --- | ---: | ---: |
| Before 1611 | 2198.5 | 320802 |
| After 1612 | 1018.1 | 3880 |
| After 1613 | 989.2 | 3880 |
| Before 1614 | 2314.5 | 320802 |
| Before 1615 | 2321.9 | 320802 |
| After 1616 | 1003.3 | 3880 |

Median 2314.5 to 1003.3 ms. Canonical active-route innerHTML matched across all visits (SVG/transient surface finish markers excluded). This is a local statistics-readiness gain, not a universal whole-page-load claim.

Normal-animation local smoke: Network ready to Analysis displayed all 16,595 observations' statistics without a full-source download. Eight counts were 16580, 15743, 15743, 16583, 24, 15743, 15743, 15743; English labels remained original; A02 remained empty with eight 0/0 entries. A previously observed source-less MutationObserver non-Node error appeared in this local browser session; no application fix or clean-console claim is inferred from it. Browser CPU/network/media overrides were reset and temporary tabs closed. The added observation timing hook is loopback-only.

No UI, model, texture, lighting, render-budget, server, domain or routing changes. Domestic first-origin reachability remains bounded by the [existing hosting audit](domestic-access-audit-20261206.md).

## Rejected candidates investigated in this iteration

Lossless AVIF: [official libavif v1.4.2](https://github.com/AOMediaCodec/libavif/releases/tag/v1.4.2), Windows artifact SHA-256 `cb2d9fea43dcbab1d0707e3b37eb7b08070ad2fb60a2c188c39ec12382c0484a`. Encoder `--lossless --cicp 1/13/0 --codec aom --speed 6 --jobs 2 --ignore-exif --ignore-xmp --ignore-icc` retained every decoded RGB byte of the 1254x1254 wind-carved map, but increased size from 2,149,220 WebP bytes to 3,415,562 AVIF bytes. Pillow's ordinary quality-100 4:4:4 sample conversion had errors up to two byte values. Neither format experiment was adopted; original texture files are untouched. The official encoder and temporary output remain untracked local experiment artifacts, absent from the deployed artifact.

Foreground full-fetch priority: Chromium confirmed Low to High, but four cold Analysis samples showed no stable gain (before 2187.6/2384.0 ms, after 2262.4/2361.2 ms; transfer duration about 1307 ms in both). The source/test changes for that candidate were restored before the selected implementation. No in-flight shared request is cancelled or restarted for a priority change.

## Published acceptance

Feature `7610ab16` merged current observations and was published as `9b4b4e937becb84279b5b7e05f6ac496f892fefd`. Pages run `47705588372`, job `146259275682`, completed all verification/artifact/deployment steps successfully. Public entry, worker and feed returned HTTP 200 with the expected app/worker versions. Published feed total was 16,596; its source SHA matched the merged full source, and all eight group counts matched direct full-source computation.

Live browser loaded app `d4aa8ca0b882`, displayed 16,596 total and counts 16581, 15744, 15744, 16584, 24, 15744, 15744, 15744. Network reached ready, Mission reached full quality, and return to Analysis retained the correct total. Captured public-page errors were empty. Temporary tabs closed; local probe stopped; no diagnostics or encoder artifacts were staged or published.
