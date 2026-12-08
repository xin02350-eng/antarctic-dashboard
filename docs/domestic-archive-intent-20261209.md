# Reserve full-history transfers for data intent

## Change

Baseline `168c335d`. Presentation warming no longer automatically downloads and parses the full observation archive after scene warming completes. Explicit archive navigation intent and non-100 trend intent retain their original warm path; actual full-range requests and password unlock retain the original foreground loading path. Latest-100 feeds, complete feed summaries, refresh validation, CSV/export, maintenance markers, permissions, markup, styles, images and all scene quality settings are unchanged.

This reduces optional traffic and parsing during a scene-only demonstration. It does not accelerate the original GitHub Pages TCP/TLS connection. The tradeoff is that visitors who immediately request full history without prior navigation intent may wait for that download then, rather than having it prepared speculatively.

## Browser verification

Loopback startup probe against the same data and scene assets, with fresh before21001/after21002 URL prefixes and no installed scene cache worker. The original scene-chain diagnostic observer reports completed native resource entries. At the existing checkpoint 7.5 seconds after Earth ready:

| Visit | Automatic full-archive requests | Archive encoded bytes | Leaflet resources |
| --- | ---: | ---: | ---: |
| Before | 1 | 324,118 | 2 |
| After | 0 | 0 | 2 |

The local `data.json` has 4,075,808 raw bytes; its level-9 gzip is 324,118 bytes. The default Node gzip level produces 355,607 bytes, so the raw file size must not be reported as compressed traffic. This is a request/byte comparison, not a measured nationwide latency or FPS improvement.

The candidate Earth reports ready. Navigating to Mission reaches full ready quality with branding, prepared terrain and the original 180-to-39 draw batching. Returning to the latest-100 environment trend still shows zero completed archive requests. Clicking All Trends triggers one archive request and displays 15,878 valid temperature samples. The original chart accessibility label still identifies sampling time and temperature units. The archive page initially shows 100 of 16,730 records; the existing password form unlocks all 16,730 records. Both operations share the same completed archive download.

App `8da27e3008b0`: 140,704 raw / 43,994 level-9 gzip bytes. Field `600cf68966e5`, terrain `ff8b5ecab457`, Earth `8bfeed8eea31` are byte-identical to baseline. Static cache `bc3ea6f5f05f86d59e05`: 23 files / 7,785,130 normalized bytes. All 479 tests pass; geography, terrain source, runtime/inline AST, home entry, legacy fonts, cache and whitespace checks pass. Existing scheduling tests now enforce absence of automatic history while retaining explicit intent, failed/degraded scene transitions, resume, hidden/constrained/mobile and cancellation coverage.

## Domestic entry check (separate from browser verification)

The completed [17CE job](https://www.17ce.com/?url=https%3A%2F%2Fxin02350-eng.github.io%2F&task_id=917ba81e-7f6c-4413-8e25-785909c9a4ac#home-detection), provider time 2026-12-09 03:42:59 +08, tested the existing public network entry with GET, mainland telecom/unicom/mobile groups and IDC/household nodes. 88 expected, 86 returned: 74 HTTP 200, 12 probe failures, 2 unreturned. Success-only medians were 829.476 / 970.9415 / 677.021 ms respectively; these exclude failed/unreturned nodes.

Original raw CSV and configuration/summary are in `docs/domestic-probes/20261209/`. CSV SHA-256 `b9f8084da4925c14b9018526bc7d9ee21085e46ee51b1124f12ef47990922dff`. Downloads original remains untouched. The provider publicly displays only hostname; the input retained the complete `/antarctic-dashboard/network.html` path. An expanded successful response reports HTTP 200, gzip and Content-Length 4696; a direct full-path control matches 4696 bytes, whereas the bare-host control returns HTTP 404 / 5142 bytes.

Provider carrier labels sometimes disagree with displayed ASNs, so physical ISP assignment is not independently verified. IDC/household probes do not establish campus or mobile-handset browser coverage. HTTP entry tests do not execute Three.js or measure animation. This single sample is evidence of incomplete access, not a nationwide availability promise or a diagnosis of each failure. No domain, server, alternate entry, third-party runtime CDN, VPN, DNS or proxy setting was added or changed.

## Published acceptance

Feature `b19e0a7a71dcf9dfacbcc7132c109c1e61fdb093` includes current data-only upstream commits. Pages run `48147952140`, job `147766958387`, completed successfully, including verification, feed generation, artifact upload and deployment. The public index, network, canonical entry, worker and four runtime files match complete normalized local SHA-256 hashes. Public app is `8da27e3008b0`; no local diagnostic script is included.

The public browser reaches ready precompiled Earth and full-quality Mission with loaded branding and prepared terrain. Returning to Network preserves Earth's original `2354.2` first-draw marker, confirming retained scene reuse in that visit. Mission reports `1253.5` first draw / `1254.3` full quality. These are acceptance markers from one visit, not a controlled speed comparison, FPS measurement or mainland carrier timing. Error/warning logs for this visit are empty. Publication generated fresh data feeds (16,732 records); functional archive checks above used the earlier 16,730-record input.

An unpublished library-size experiment removed unused exports from the local pinned r128 distribution and retained the original requested API names. Its 134,305 gzip bytes versus the original 149,570 saves only 15,265 bytes while introducing a separately maintained vendor transformation. It is not adopted; the complete original engine, all tracked compatibility files and runtime checks remain unchanged. No prototype is included in deployment.
