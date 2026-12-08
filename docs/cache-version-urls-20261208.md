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

Pending publication and verification on the original site.
