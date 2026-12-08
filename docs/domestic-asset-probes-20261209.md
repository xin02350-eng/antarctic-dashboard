# Domestic large-asset probe boundary

These checks follow the entry check documented in `domestic-archive-intent-20261209.md`. They use the same selected mainland carrier groups, IDC/household node types, GET, automatic IP family, redirects 3, ordinary caching and no custom DNS/Host or request headers. Each job was submitted once; a UI click timeout was inspected for an actual pending job before any retry. The original Downloads CSV files are unchanged. Byte-for-byte copies and summaries are in `docs/domestic-probes/20261209/`.

## HTTP response observations

| Resource / provider time (+08) | Expected | Returned | HTTP 200 without error | Failed | Unreturned |
| --- | ---: | ---: | ---: | ---: | ---: |
| Network entry / 03:42:59 | 88 | 86 | 74 | 12 | 2 |
| Earth WebP / 03:59:03 | 88 | 84 | 74 | 10 | 4 |
| Original Three r128 / 04:00:32 | 88 | 87 | 76 | 11 | 1 |
| Wind-carved snow WebP / 04:02:54 | 88 | 86 | 77 | 9 | 2 |

Jobs: entry `917ba81e-7f6c-4413-8e25-785909c9a4ac`; Earth `ede053f9-faa8-4584-8a53-ae405945d54e`; Three `af7e0217-de35-40de-8e43-41d5e1ad0e50`; snow `b51e8458-5299-40fc-ba79-fe09fb0bce55`. Public report links follow `https://www.17ce.com/?url=https%3A%2F%2Fxin02350-eng.github.io%2F&task_id=JOB#home-detection`. Full submitted paths are recorded in `asset-comparison.json`; public target labels redact them to hostname.

## Critical limitation: partial bodies

The provider's exported `download size` differs from `file size`: Earth is 595,394 bytes and snow is 2,149,220 bytes, but every successful image probe downloads only **262,144 bytes**. Thus their reported ~1–1.6-second success-only medians are sampled response times, **not complete image download times**. Three declares 150,927 compressed bytes; two additional HTTP-200 rows download only 31,979 or 81,131 bytes and contain provider errors, so both are already counted as failures above. The 76 error-free script rows match declared/downloaded byte counts. HTTP 200 alone must not count as proven complete delivery, nor do matching sizes prove body identity. The summary explicitly counts matching/partial bodies and retains every failure and unreturned node.

The entry success rows declare and download 4696 bytes, matching the direct full-path control; bare hostname returns 404 / 5142 bytes. The original Three distribution is separately verified byte-identical to public after text-newline normalization, but that direct request is from this computer, not independent mainland proof. None of these HTTP probes executes JavaScript, decodes textures or runs WebGL. They cannot establish teacher demonstration FPS, all-campus reachability, full mobile-handset coverage, or future availability. Some provider carrier labels conflict with displayed ASNs; no independent physical ISP assignment is asserted.

All three requested carrier-labelled groups return some HTTP-200 responses for each tested target, and all jobs retain failed/unreturned observations. No per-failure censorship, DNS or TLS diagnosis is possible from the generic errors returned. No end-to-end mainland speedup is claimed from this evidence. A public browser acceptance of the released app is documented separately and must not be relabelled a mainland browser benchmark.

## Delivery decision

The verified optional archive-transfer reduction is published as `b19e0a7a`. Its UI and scene resources are unchanged. The complete pinned r128 library remains local to the existing origin. A 15,265-byte library-pruning candidate is unadopted: the small saving does not justify a new vendor transformation and compatibility surface. No third-party runtime CDN or alternate entrance is added. The current overseas entry can still fail before any application code runs; a service worker helps previously cached visits but cannot repair an unreachable first-ever HTML request. No server/domain purchase, account creation, network setting change or security downgrade is made.
