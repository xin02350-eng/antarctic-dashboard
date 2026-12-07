# Preserve desktop navigation during observation refreshes

Baseline `370cded2`. Candidate app `a714e48ab3e3`; Field `bb7184872b1b`, terrain worker `7449ce4cef42` and Earth `f6d45b907dcb` remain unchanged. Generated static worker `4891670ee8bc38ff9ff3`, 23 resources, 7,771,092 bytes.

Desktop observation renders previously rebuilt the header and footer even when their contents were unchanged. The new guard retains these nodes while the view, station, language, client and container identity remain equal. Changes to these inputs still rebuild the original templates and their selector listener. Page metadata and mobile-navigation handling still execute on every render. Mobile deliberately retains its existing refresh behavior.

No CSS, text, navigation destination, model, image, rendering quality, data request, observation freshness or route lifecycle changes. The app grows by 324 raw bytes / 100 gzip bytes. This is reduced DOM work and preservation of interactive controls, not a measured first-load or GPU speedup.

## Verification

Three tests compare every original header/footer template and metadata across nine views, three stations, two languages and desktop/mobile. They also verify stable selection/focus/clock nodes and one listener during same-key refreshes; station, language, client and replaced-container invalidation; and unchanged mobile rebuild behavior. The complete local suite passes **434 tests**. Terrain source, runtime AST/bundles, home entry, legacy fonts, cache generation and whitespace checks pass.

The loopback startup probe adds an optional delayed latest-observation response and a test-only DOM counter. Both cohorts used identical 3000 ms observation delay. In an actual browser the original made three header and three footer writes before observations became ready; its focused selector was replaced and focus lost. The candidate made one write each, retained the selector and kept keyboard focus. These are node/write counts, not timing claims.

The same candidate browser changed to A02, switched English and Chinese, returned to A01 and opened Mission. Titles, station selection and language were correct; Mission reached ready/full quality, prepared terrain and loaded branding. The QA tab was closed and the loopback server stopped. Diagnostic instrumentation is not imported by production.

The existing domestic first-origin limitation remains: browser caching and reduced processing cannot guarantee an uncached first connection when the current overseas host itself is unreachable. No domestic host, domain, proxy setting or public mirror was added by this change.
