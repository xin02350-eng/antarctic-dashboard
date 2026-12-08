# Reuse versioned presentation URLs during cache installation

The first page requested versioned CSS, the client helper and Earth surface image. The static-cache installer requested their unversioned URLs, creating distinct HTTP-cache entries and downloading the same bytes again. Native browser/server request capture confirmed the difference; changing fetch mode was unnecessary.

The installer now chooses an existing nonempty, build-allowlisted search for assets. Documents and scene frames keep their original installation URLs. Content-hash CacheStorage keys, query admission, previous-release reuse, SHA-256 validation, stale-cache reload, observation exclusion and activation rules are unchanged. No HTML, styles, scene source, model, images, quality settings or runtime bundles changed.

## Verification

- Baseline: `9ce6069fc29f745c88487f1d253b164172ba327a`.
- Candidate worker version: `b1c98a4d4fd4af3af738`; 23 resources; unchanged normalized resource bytes: 7,782,157.
- Separate fresh loopback scopes, real service workers, unchanged entry bytes, no CPU/network throttle. Both snow-image responses were deliberately delayed 15 seconds to expose overlap with the automatic installer. The helper records actual request URLs and response bytes, including gzip encoding.
- For the seven affected resources: 14 requests / 1,250,800 encoded body bytes before; 7 requests / 625,400 bytes after. Each now transfers once. Earth surface alone changes from two 595,394-byte responses to one.
- Worker gzip increases from 4,051 to 4,174 bytes (+123). The affected-resource saving is 625,400 bytes; after this worker difference the corresponding net saving is 625,277 bytes. HTTP headers are excluded.
- Both installations reached `ready`. Candidate Earth used the original precompiled surface and buffered sphere; first draw marker 367.5 ms remained 367.5 ms after visiting Mission and returning. Mission reached full environment, branding and quality with prepared terrain. These markers verify reuse and readiness, not a controlled startup timing improvement.
- Both exact diagnostic-scope registrations and their single cache were removed after verification. The test server was stopped.
- 469 tests passed, including new coverage of versioned native-cache reuse, unversioned document fetching, canonical verified keys, unknown-version rejection, stale-byte reload and corrupt replacement rejection. All existing build checks and `git diff --check` passed.

Raw selected request records and observed DOM status: [cache-version-urls-20261208.json](diagnostics/cache-version-urls-20261208.json).

## Scope

This avoids redundant background traffic when building a fresh presentation cache. Cache registration still occurs after the visible scene settles and its existing eight-second delay. Existing matching verified generations can already be copied without network. This is not evidence of faster first HTML delivery or a guarantee that overseas hosting is reachable through every mainland connection. No backup access entry is added.

## Release

- Feature commit: `5e8c93b5`; synchronized release: `26c91be19fc547e5c865d69c2db28885d9cd8f42`. Incoming main-branch changes were inspected and contained only observation data (or empty bot commits).
- [GitHub Pages run 47976101794](https://github.com/xin02350-eng/antarctic-dashboard/actions/runs/47976101794), deploy job `147173723592`: every step completed successfully.
- Public canonical worker and the root/Field/Earth documents matched the current local normalized bytes. Worker SHA-256: `70d4422bca2c7044998412836d8e865c962ffde555fccfabbc113d639ec5d35d`.
- Independently parsed before/after worker manifests were deeply equal for all 23 resources, including hashes, byte sizes and admitted queries. Navigation timeout remains 1,000 ms. A Git comparison also confirmed unchanged page documents, CSS, scene source, imagery and runtime manifest.
- The public original site displayed the complete precompiled Earth and prepared-terrain Field scene, with environment, branding and full quality ready. Earth first-draw marker 427.9 ms was retained after Mission and return; Field first/full-quality markers were 655.7/656.6 ms. Cache status reached `ready`. These are readiness/reuse checks in one browser visit, not first-visit timings or cross-device FPS guarantees.
- Observation feeds were rebuilt from synchronized source data (A01: 16,682 total records, latest 100), and all seven observation-specific checks passed after synchronization.
- The tool log included one source-less `MutationObserver.observe` error. This visit did not capture its execution context, so it is neither attributed to application source nor represented as a clean-console proof. Earlier separately attributed isolated-context evidence remains in `observer-attribution-20261207.md`; it does not establish the context of every later message.
