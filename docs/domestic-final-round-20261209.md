# Final domestic-access optimization round — 2026-12-09

## Delivered behavior

Explicit desktop focus or primary press on Mission/Network may prepare the original scene document even when a completed preload hint failed. Previously, a single failed hint made every later preparation in that visit return early. Ordinary hover still requires successful hints. Actual navigation, scene error notices, ordered script recovery, stale-intent cancellation and mobile behavior retain their existing paths.

There is no new retry timer, alternate entry, third-party runtime dependency or hidden WebGL renderer. A populated peer slot is reused, not rebuilt on repeated intent. A failed prepared document still goes through the existing one-time discard on actual selection. Model, CSS, imagery, shaders, Field/Earth/terrain runtime outputs and the Three.js library are unchanged. Only the app runtime changes: 144,538 → 144,607 raw bytes, 44,891 → 44,916 gzip bytes. Delivered entry gzip sizes remain 4,495 / 4,698 / 4,723 bytes for expedition / index / network; their 4,750-byte budget is unchanged.

## Controlled browser failure experiment

Run `node scripts/serve-scene-hint-retry-probe.cjs` from the release checkout. It binds loopback port 8786 and serves baseline `6413c997` under `/beforeN/` and current output under `/afterN/`. Each prefix fails the first Earth and Field script request with HTTP 503 and `Cache-Control: no-store`. Only diagnostic pages inject instrumentation. The public app does not load the probe.

Start with `expedition.html?view=sensors&station=a01&client=desktop&target=network` (or `target=dashboard`), allow the hints to settle, keyboard-focus the corresponding existing navigation link, then activate it. Diagnostics are inert JSON script elements `routeIntentAudit` and `hintRetryAudit`. They record actual resource load/error events, stable frame/document identity, hidden state, graphics-context creations and complete scene readiness.

| Observation | Baseline / before31 | Final / after33 Network, after34 Mission |
| --- | --- | --- |
| First target runtime hint | error | error |
| Explicit focus after failed hint | no prepared peer | original peer document loaded |
| Hidden peer WebGL contexts | no peer | 0 in both instrumented cases |
| Active route while preparing | Trends | Trends |
| Activation | ordinary construction remains available | same frame 1 / document 3 retained |
| Complete Earth | not measured in this baseline case | ready, balanced, precompiled geography, DPR 1.50 |
| Complete instrument | not measured in this baseline case | ready, balanced, quality ready, branding ready |
| Contexts after activation | not measured | 1 per tested scene |
| Duplicate active IDs | none observed | none observed |

Both final scenes were visually inspected after full readiness. No page reload was required. These are local fault-recovery observations, not mainland latency/FPS benchmarks. The baseline is not claimed to be permanently unable to render: ordinary selection already has its own recovery. The improvement restores early document preparation after a failed speculative hint.

An initial candidate that recreated a same-URL failed preload link was rejected: the browser reported a second error and no prepared peer. The final implementation uses the existing original scene path and does not add cache-busting links or change the head budget. Unused candidate runtime output is excluded from the release.

## Independent requested-CN browser attempt

One read-only TinyFish browser run requested `proxy_config.country_code=CN`, lite browser, no saved profile or vault:

https://agent.tinyfish.ai/runs/b6a6b4d4-a848-43d3-afab-2d1a2cb47b19

The run completed after 19 steps. It reported page/navigation availability with 30-second load-event timeouts, monitoring-data errors, and no visible instrument/globe. It did **not** confirm the actual exit country or return a HAR, individual failed-resource statuses, child-frame diagnostics or WebGL capability evidence. Its speculation about WebSockets, an unavailable backend, or missing WebGL is not a diagnosed cause. This static site uses local observation JSON and Three.js scene iframes; lack of a parent-page canvas alone cannot establish child-scene absence.

Therefore this attempt is retained as an incomplete end-to-end rendering result, not successful domestic acceptance and not proof of a specific network fault. It does not establish coverage of all three carriers. It was performed before the final app change; no before/after speedup is attributed to it.

Separate same-computer `curl --noproxy '*'` checks returned HTTP 200 for the original entry, actual latest feed `assets/observations/a01.latest.json`, and Earth runtime. The deliberately mistaken `/data/latest-a01.json` check returned 404; that path is not requested by the application and was corrected in the check, not in product code. Bypassing curl's explicit proxy setting does not independently establish the physical ISP or exclude transparent routing.

The earlier carrier-labelled HTTP probes and their incomplete-body limitations remain documented in `domestic-asset-probes-20261209.md`. They are not silently promoted to full browser acceptance.

## Validation and access boundary

493 automated tests pass, including explicit-intent failure recovery, hover behavior, mobile/save-data/2G/hidden gates, single peer reuse, source/output fingerprints and unchanged UI rendering. Geography, terrain source, runtime, home entry, local fonts and static-cache build checks pass.

The original GitHub Pages origin remains the only entry. Application code can improve loading after delivery; it cannot repair a failed first-ever HTML connection before the code has arrived. No guarantee of every carrier, campus, computer or future visit is asserted. No server/domain purchase, network setting change, native user-browser interaction or replacement hosting entry was made in this round.

## Published acceptance

Feature commit `163b942b253aa1a23e46961dd3bdd2d25e5a3156` deployed successfully in Pages run `48299250030`, job `148286817960`; all workflow steps succeeded. Twelve public entry/runtime/manifest/cache-worker files matched their release counterparts after CRLF normalization. The published app URL is `assets/runtime/app.3f4bb211aa2f.js`; cache version is `034c99b4d30276ed2a0f`.

A fresh isolated in-app browser visit to the original public URL loaded Mission with scene, full quality and branding all `ready`, displayed current latest-feed values and 16,780 records, switched to Network with Earth `ready` and `surfaceSource=precompiled`, and returned to Mission with full quality still `ready`. The Earth screenshot retained Nanjing and Northeast/Harbin geography. No console errors were collected in this final public visit. The temporary tab was closed; no native user-browser window was touched. This public acceptance is separate from, and does not override, the requested-CN attempt's limitations above.

Additional same-computer complete GET checks returned HTTP 200 for Three (603,445 bytes), Earth WebP (595,394 bytes) and wind-carved snow WebP (2,149,220 bytes). These were full bodies, unlike the earlier independent image probes' 262,144-byte sampling; they remain single-computer observations rather than carrier coverage evidence.
