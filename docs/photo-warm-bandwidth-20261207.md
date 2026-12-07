# Keep automatic hardware photos behind the next 3D transfer

Baseline `6350ce96`. App `41cc4f6cf6b0` becomes `95d3a88d8a91`: 140,249 to 140,248 raw bytes and 43,867 to 43,866 gzip bytes. Field `cf32dddf0ce1`, terrain `ff8b5ecab457`, Earth `1b4ad073c19d`, all scene documents and observatory remain identical. Worker `8060f9f6f9ecac428a00`: the same 23 resources, 7,781,973 normalized bytes. No CSS, layout, copy, model, shader, texture/photo bytes, quality budget, controls, observation behavior, password restriction, cache policy or cache-registration change.

## Behavior and tradeoff

The presentation warmer previously downloaded both hardware photos alongside the next 3D scene. They total 365,884 bytes (218,959 and 146,925), enough to delay the 3D transfer on a weak connection. Automatic hardware-photo warming now uses the existing pending-scene gate already protecting map/history warming. It runs when that scene's preload settles, or its fully ready foreground state releases a lost-event gate. The current chart/small-scene paths and original six-second deadline remain. There is no new timer, request, API, renderer, cancellation or priority setting.

The explicit hardware intent path is unchanged: pointer/keyboard intent and actual navigation can request the original photos immediately, deduplicated as before. The tradeoff is later passive hardware prewarming while another scene is still downloading; opening Hardware still requires its ordinary photo download if it has not warmed. This is a deliberate priority for the two requested 3D views, not a promise that all pages become instant. Missing/failed preparation, hidden/mobile/data-saver rules, disposal and existing ready/unavailable recovery remain.

One added test checks immediate, deduplicated hardware intent while the automatic lane remains pending. Existing normal-completion, six-second-deadline and fully-ready/lost-event tests now assert the new photo order. All **463 tests pass**, along with terrain source, runtime AST/bundles, root entry, legacy fonts, static cache and whitespace checks. Root markup differs only in the app runtime hash; the three scene runtimes, all scene documents, cache policy and cache registration match baseline.

## Native weak-network comparisons

Loopback Chromium, normal CPU, reduced motion, fresh URL prefix per visit, 120 ms latency and 500,000 B/s upload/download (about 4 Mbps). No production fault or altered renderer is involved. The probe rejects optional scene-worker registration equally in both cohorts; no installed scene worker masks cold HTTP requests. All original resources and scene code remain equal. Timings translate the child's actual full-quality/first-mapped-draw marker to the root time origin, then subtract the real click-event start; they are not tool wait durations.

For Network to Mission, the unchanged warmAudit checkpoint fires 7.5 seconds after the actual Earth-ready message. The same tool call observes that checkpoint and clicks Mission immediately, without an intervening reasoning pause. The original root resource entries show two completed photo downloads before the click; candidate entries show none. Every resulting Mission reached full quality with branding.

| Visit | Network to full Mission, ms | Photo resource entries at checkpoint |
| --- | ---: | ---: |
| Before 20101 | 4172.6 | 2 |
| After 20102 | 3358.9 | 0 |
| After 20202 | 3409.5 | 0 |
| Before 20201 | 4055.5 | 2 |
| Before 20301 | 4102.8 | 2 |
| After 20302 | 3354.6 | 0 |

Median 4,102.8 to 3,358.9 ms, approximately 744 ms earlier in this workload.

For Mission to Network, the new local-only earthWarmAudit checkpoint fires 250 ms after the actual Field-ready message. It simulates a quick reverse switch while the next map is warming. Native CDP request events, filtered to each fresh prefix before the click, show the two photo requests in every original and zero in every candidate. All event reads had hasMore=false. Every Earth reached ready using its original precompiled surface.

| Visit | Mission to ready Earth, ms | Photo requests before click |
| --- | ---: | ---: |
| Before 21101 | 2033.6 | 2 |
| After 21102 | 1321.6 | 0 |
| After 21202 | 1212.8 | 0 |
| Before 21201 | 2025.9 | 2 |
| Before 21301 | 2037.6 | 2 |
| After 21302 | 1210.1 | 0 |

Median 2,033.6 to 1,212.8 ms, approximately 821 ms earlier. These are two specific partially warmed weak-network transitions, not cold-root-load, cached-return, all-ISP, GPU or frame-rate percentages.

In a separate after20499 visit, no photo resource entry existed at the same Network checkpoint. Opening Hardware started both original photos at approximately 7.3/7.2 ms before the click marker (pointer intent), despite pending scene preparation. Both completed with their original byte counts and 1279-pixel natural widths; the Next button changed the displayed photo successfully. This proves the automatic gate does not block an explicit request, not that photo download takes zero time.

The local checkpoint is not imported by production. Probe servers stopped, temporary tabs closed and network/media overrides reset. No purchased server/domain, alternate public entry, credentials, network/proxy/VPN setting or nationwide availability guarantee was introduced. An unreachable overseas first origin remains outside what this resource-ordering change can repair. The long-term goal stays active; published acceptance follows below.

## Published acceptance

Feature `755275da` merged current observations, then encountered a normal non-fast-forward push race with the scheduled 23:55 data-bot commit. After fetching and inspecting that update, it was merged without force and published as `abd8b620f7e9b5fc9ba18c2486be1d4f51599ca1`. Pages run `47860096002`, job `146771548799`, completed every verification, feed, artifact and deployment step successfully. Several Node/public API status reads had transient TLS failures; the same head/run was followed with bounded curl retries, without restarting deployment or changing TLS/network settings.

The public three entry documents, worker, runtime manifest, four runtime files and readable preloading source match their complete normalized local hashes. Native public acceptance selected app `95d3a88d8a91`, ready buffered/precompiled Earth and ready/full-quality Mission with prepared terrain and branding at the original balanced tier. Returning to Network retained Earth's exact `617.0` ms first-draw marker. Hardware displayed both complete 1279-pixel original photos, and Next changed the selected photo. The captured error/warning list for this visit was empty; this is not a claim about every browser or visit. These are functional acceptance markers, not public-origin latency/FPS comparisons.

The temporary acceptance tab closed; no probe, browser override, authentication or manual takeover remains pending. The long-term performance/access goal remains active.
