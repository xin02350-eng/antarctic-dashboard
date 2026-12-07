# Keep automatic bulk warming behind pending scene images

Baseline `d671fe13`, app `6b77cfd2e909`. Final app `47fc0ce76d06` (+371 raw / +108 gzip bytes). Field `e949c3ec73f9`, terrain `ff8b5ecab457`, Earth `f6d45b907dcb`, all models, images, UI templates, CSS, copy, quality settings and data-loading code remain unchanged. Static worker `21548137d734619853c1`, 23 resources, 7,779,498 bytes.

## Behavior

The existing presentation warmer gives the next 3D scene a six-second head start, then releases other automatic preparations. A slow scene download can still be in progress at that deadline. The new state tracks that in-flight lane: charts, scene links and small photos keep their existing behavior, while automatic map and full-history warming waits for the scene preload to settle. A fully ready foreground scene can also release its own lane if the preload event was lost. A degraded scene with still-pending images does not falsely release this gate.

Explicit map/history intent and actual navigation always retain their immediate loading path. Failed/rejected scene preparation releases the gate normally; hidden/mobile/data-saver eligibility, cancellation and the original six-second deadline remain. Late completion cannot requeue work after a foreground release or disposal. No current request is cancelled, no resource priority changes, and no new timer, renderer or network dependency is added.

The tradeoff is delayed speculative map/history preparation on a connection still downloading the next 3D scene. Visitors can request those views at any time. Their records, password restriction, full-history availability, map functionality and freshness behavior are unchanged.

## Native-browser evidence

An initial 120 ms / 250,000 B/s loopback reproduction captured native CDP Network events. After the six-second deadline, Leaflet CSS (High priority), Leaflet JS (Low) and data.json (Low) were requested while the three large Field images had not completed. The hardware photos and brand had already completed. The history file was approximately 4.05 MB before HTTP compression; it was not four megabytes of additional compressed transfer. This is a test-network reproduction, not a domestic ISP measurement.

The optional warmAudit fixture adds a DOM checkpoint 7.5 seconds after the real Earth-ready message. Each comparison uses a fresh URL prefix, 120 ms latency and 500,000 B/s throughput (about 4 Mbps), normal CPU and no installed scene worker. The script clicks Mission immediately at that checkpoint and waits for full quality. All images, scene runtimes, browser settings and observation inputs are equal. No long model-thinking gap intervenes between checkpoint and click. No production fault is injected.

| Visit | Map resource elements at checkpoint | Mission click to full-ready (ms) |
| --- | ---: | ---: |
| Before 11201 | 2 | 5889.2 |
| After 11202 | 0 | 4941.4 |
| After 11203 | 0 | 5134.1 |
| Before 11204 | 2 | 5644.1 |
| Before 11205 | 2 | 5629.7 |
| After 11206 | 0 | 4938.2 |

Median 5644.1 to 4941.4 ms, about 703 ms earlier in this specific slow-warming workload. Every visit reached ready quality and loaded branding. This is not a cold-root-load, cached-repeat-switch, all-device or nationwide access percentage. Measurement bundle `77920ae76c0d`; final `47fc0ce76d06` additionally keeps the degraded-state gate closed. All measured visits used the same fully-ready path.

A separate candidate visit showed zero Leaflet elements before explicit Location intent, two immediately after clicking it, and a visible initialized Leaflet container. Opening the environment trend's full-history range then reached ready with the original time/temperature axis description. This confirms that explicit requests bypass the automatic gate; it does not guarantee external map tiles on every network.

## Checks and boundaries

Three new tests and a strengthened deadline test cover immediate explicit intent, lost preload events, late completion, degraded-to-ready transition and automatic bulk ordering. Existing foreground-loading, hidden/constrained/mobile, shared-history and disposal tests remain active. Full suite: **442 passing tests**. Terrain source, runtime AST/bundles, home entry, legacy fonts, static cache and whitespace checks pass. The scheduling test is required by CI and now has an explicit workflow trigger.

The probe server was stopped; temporary tabs closed and network emulation reset. The fixture and expanded local-only measurement timeout are not imported by production. No domestic host, domain, mirror, VPN/proxy setting or access guarantee was added. The current overseas first-origin boundary remains unchanged.

## Published acceptance

Feature `104799b9` merged current observations and was published as `3080a57e754ceed454e3f3f7ee72d7a5988360d1`. Pages run `47809584799`, job `146596232273`, passed all verification, feed generation, artifact and deployment steps. The initial public API status read had repeated transient TLS failures; the same head/run was read through the existing release helper without changing or restarting deployment. The public index, network and canonical entries, static worker and all four runtime files match their complete normalized local hashes.

The public browser loaded app `47fc0ce76d06`, ready precompiled Earth and ready/full-quality Mission with prepared terrain and loaded branding. Return to Network retained Earth's exact `1037.6` ms first-draw marker. Explicit Location initialized its Leaflet container; the full-history environment trend became ready with the original time/temperature axis description. No diagnostic script was present in production, and the captured error/warning log for this visit was empty. These are functional acceptance markers, not a controlled public-origin latency benchmark. The temporary tab was closed and no probe process, browser override or manual takeover remains pending.
