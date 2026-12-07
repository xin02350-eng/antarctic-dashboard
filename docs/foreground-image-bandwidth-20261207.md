# Protect current-scene image transfers before automatic warming

Baseline `0d0b91553ce9d253124e5aec514b001f951def11`. App `ae128a0c04d5` becomes `9b71eddcfad1` (139,492 to 140,249 raw bytes; 43,689 to 43,867 gzip bytes). Field `6bd0413a4808`, terrain `ff8b5ecab457` and Earth `1b4ad073c19d` remain identical. No models, textures, shaders, camera paths, quality budgets, visible markup, CSS, copy, controls, observation paths or authentication rules change.

## Scheduling change

An existing degraded scene can already be visible while its original large maps are still transferring. Previously this terminal state allowed automatic Earth, hardware-photo, chart/map/history warming, and optional static-cache registration. On a very slow connection those requests compete with the current scene's full-quality completion.

The existing shared preload registry now exposes optional pending/settled hints for resources already requested by each scene. It adds no requests, polling, timers, priority changes or cancellation. Success and failure both release ownership. The presentation warmer waits only while the visible scene is degraded and its own registered resources remain pending; fully ready and unavailable scenes retain their original paths. Each optional completion is subscribed once, bounded against stale/rejected hints and ignored after disposal. Completion resumes normal scheduling and rechecks cache eligibility.

Static-cache registration also rechecks this foreground-transfer condition at its existing initial, eight-second and idle stages. Explicit navigation and intent continue to request their destination immediately. Missing optional APIs preserve previous behavior. The tradeoff is later speculative preparation of other pages on a connection still downloading the current page. This does not solve every PNG recovery transfer or a blocked first HTML request.

Readable head source adds 538 raw bytes. Canonical gzip becomes 4,284 from 4,125; index 4,482 from 4,330; network 4,506 from 4,354 (normalized LF, gzip level 9). The narrowly revised entry budget is 4,550 rather than 4,500 bytes; the 4,506-byte network entry would exceed the previous cap by six bytes. This is an explicit approximately 150-byte head / 178-byte app tradeoff for removing about a megabyte of competing speculative transfers from the measured cold-scene interval. It remains below the pre-compaction entry sizes. Syntax fingerprints, ES5 recovery checks and frame budgets are unchanged.

## Native weak-network evidence

Loopback native browser, fresh URL prefix each visit, 120 ms latency, 200,000 B/s download/upload (about 1.6 Mbps), normal CPU, original complete resources. The diagnostic server rejects optional scene-worker registration with HTTP 503 in both cohorts, so no installed worker masks cold HTTP requests or adds actual installation downloads. Full-quality time is the child's recorded fullQualityMs translated to the root time origin; it is not first draw, tool wait duration or a public ISP measurement.

| Cohort | Root navigation to full-quality marker, ms |
| --- | ---: |
| Before 16001 | 38679.9 |
| After 16102 | 31768.7 |
| Before 16201 | 39248.5 |
| After 16202 | 32080.4 |
| After 16302 | 31726.2 |
| Before 16301 | 38842.8 |

Median 38,842.8 to 31,768.7 ms: approximately 7,074 ms / 18.2% earlier in this constrained cold-Mission workload. Every visit reached ready/full-quality and loaded branding. Existing adaptive renderer tiers varied between low/economy with browser load; initial tier was balanced and its policy is unchanged. These timings establish a bandwidth-ordering benefit, not a frame-rate, healthy-network, cached-switch or universal speed guarantee.

At the nine-seconds-after-degraded checkpoint, before 16301 already had three Earth preload elements and had attempted cache registration. After 16302 had zero Earth preload elements and no cache registration state while the current scene was still degraded. After 16102 also showed zero/no registration. The second candidate checkpoint was read after full quality and is not used to claim absence of speculation at that later moment. Root observation loads remained available throughout.

A separate weak-network visit after 16402 clicked Network while Mission was degraded. The three Earth-specific links and its iframe were inserted immediately; Earth subsequently reached ready with buffered sphere construction. A transient unavailable state occurred during that stressed visit before ready; no claim of uninterrupted readiness is inferred. There were no captured error/warning log entries in that local interaction. Network conditions were reset and the temporary tab closed.

## Verification and access boundary

Five new tests cover shared pending ownership/load/error, current-scene automatic waiting versus immediate intent, ready/unavailable/lost-event behavior, stale/rejected/disposed callbacks and all cache registration stages. Existing hidden/mobile/data-saver, six-second next-scene budget, missing optional support and bounded recovery cases remain active. All **460 tests pass**. Terrain source, runtime bundles/syntax, home entry, legacy fonts, static cache and whitespace checks pass. After removing only the changed scenePreload body and app content hash, all three root documents exactly match baseline markup; both 3D frame documents are byte-identical after LF normalization.

No mainland host, domain, alternate public origin, proxy/VPN setting or security setting is added. Existing public domestic-node measurements still contain failures and timeouts. Frontend resource scheduling cannot make an unreachable overseas first origin reachable. UI changes and mobile-client work remain outside this optimization.

## Published acceptance

Feature `b50b162f` merged the data bot's current observations and was published as `ff2d1e0d2e73bb004374ecc638105ea4b90ea2ef`. Pages run `47845663491`, job `146720641321`, completed every verification, feed, artifact and deployment step successfully. The first helper status read had a transient TLS failure; the same run was checked again without restarting deployment or weakening TLS. All three public entries, worker, manifest and four runtime files match their complete normalized local hashes.

An existing public Network tab initially had the preceding coherent app; an ordinary reload after deployment used `9b71eddcfad1`. Earth reached ready with buffered geometry, precompiled surface and balanced tier. Mission reached ready/full-quality with branding and balanced tier; this visit used the original native terrain fallback rather than waiting on worker preparation. Returning to Network retained Earth's exact `1507.7` ms first-draw marker. The original south-polar and network view buttons both operated and restored their pressed states. These are functional acceptance markers, not a controlled public-origin timing or frame-rate comparison.

The tab log included one source-less MutationObserver message timestamped during its initial preceding-version visit. The separately documented isolated-world attribution capture remains in `observer-attribution-20261207.md`; this message alone is not new evidence of a site exception or an empty console. No warning was hidden or observer removed. The probe server stopped, temporary tabs closed, network overrides reset, and no manual takeover is pending. The long-term optimization goal remains active.
