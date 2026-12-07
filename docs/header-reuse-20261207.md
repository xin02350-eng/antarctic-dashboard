# Preserve desktop navigation during observation refreshes

Baseline `370cded2`. Candidate app `a714e48ab3e3`; Field `bb7184872b1b`, terrain worker `7449ce4cef42` and Earth `f6d45b907dcb` remain unchanged. Generated static worker `4891670ee8bc38ff9ff3`, 23 resources, 7,771,092 bytes.

Desktop observation renders previously rebuilt the header and footer even when their contents were unchanged. The new guard retains these nodes while the view, station, language, client and container identity remain equal. Changes to these inputs still rebuild the original templates and their selector listener. Page metadata and mobile-navigation handling still execute on every render. Mobile deliberately retains its existing refresh behavior.

No CSS, text, navigation destination, model, image, rendering quality, data request, observation freshness or route lifecycle changes. The app grows by 324 raw bytes / 100 gzip bytes. This is reduced DOM work and preservation of interactive controls, not a measured first-load or GPU speedup.

## Verification

Three tests compare every original header/footer template and metadata across nine views, three stations, two languages and desktop/mobile. They also verify stable selection/focus/clock nodes and one listener during same-key refreshes; station, language, client and replaced-container invalidation; and unchanged mobile rebuild behavior. The complete local suite passes **434 tests**. Terrain source, runtime AST/bundles, home entry, legacy fonts, cache generation and whitespace checks pass.

The loopback startup probe adds an optional delayed latest-observation response and a test-only DOM counter. Both cohorts used identical 3000 ms observation delay. In an actual browser the original made three header and three footer writes before observations became ready; its focused selector was replaced and focus lost. The candidate made one write each, retained the selector and kept keyboard focus. These are node/write counts, not timing claims.

The same candidate browser changed to A02, switched English and Chinese, returned to A01 and opened Mission. Titles, station selection and language were correct; Mission reached ready/full quality, prepared terrain and loaded branding. The QA tab was closed and the loopback server stopped. Diagnostic instrumentation is not imported by production.

The existing domestic first-origin limitation remains: browser caching and reduced processing cannot guarantee an uncached first connection when the current overseas host itself is unreachable. No domestic host, domain, proxy setting or public mirror was added by this change.

## Published acceptance

Feature `4dc65e2c` merged the current observation data and was published as `90c8ed2fb4f568446e06c7f8092717a0d217e2da`. Pages run `47799581109`, job `146561889233`, passed all verification, build, artifact and deployment steps. Two status reads failed transiently; the same run was checked again without restarting deployment. The public entry, worker and all four runtime files match the complete normalized local SHA-256 hashes.

The public browser loaded ready Network with its precompiled surface, ready/full-quality Mission with prepared terrain and ready branding, then returned to the original Earth instance (first-draw marker remained `1005.8` ms). A02 selection, English/Chinese switching and return to A01 worked. These are acceptance markers, not an improved public latency benchmark. The captured error/warning log for this visit was empty. The temporary tab was closed and no browser overrides or manual takeover remain pending.
