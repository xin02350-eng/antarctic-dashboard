# Ordered scene resource recovery

Baseline `52086558`. Candidate app `d83f4e42258e`, field `20d5a4e66f47`, Earth `193efac6bca9`, worker `f3d581f8afbe82c8ba15`. The frame revision is `20261207m`.

## Change and boundaries

The two scene frames now embed one shared ES5 recovery controller before their deferred scripts. Normal successful loading makes no extra request. If the Three.js resource or the scene payload fails to arrive as executable code, each receives at most one new same-path request with a fixed retry query. Recovery retains original query/fragment, integrity, crossorigin, referrer policy and nonce. The library is resolved before an unexecuted scene payload is retried.

Field and Earth bundles mark execution before their source chunks. Entered code is never downloaded or run twice. A payload already waiting on the missing library resumes its existing visibility-aware bootstrap instead; Earth refreshes its initially absent library reference. A partial vendor namespace is not replayed. Hidden, background or genuinely abandoned scenes cannot acquire a renderer through the recovery notification. Persisted page ownership can resume; a library that completes during pagehide is announced once after pageshow.

Persistent resource failures settle the existing unavailable presentation instead of leaving an unexecuted payload indefinitely loading. No new visible copy, button, layout, animation, material, model, texture, orbit speed, quality budget or vendor library is introduced. The existing fallback strings retain both languages. The inline controller source is generated into both frame documents by the existing runtime builder; CI checks source and emitted entries agree.

This does not resolve an unreachable initial HTML origin, indefinitely pending delivery, an already-entered script's logic error, a missing GPU feature or a permanently failed connection. There is no alternate host, proxy or VPN configuration. Domestic carrier/origin limits remain documented in the [access audit](domestic-access-audit-20261206.md); this change is not an all-ISP availability guarantee.

## Verification

The complete local suite passed **380 tests**. Ten controller tests cover healthy zero-request behavior, ordered and bounded recovery, partial execution, existing fallback, ES5 compatibility, pagehide/BFCache ownership, original resource policy attributes and generated frame order. Field/Earth lifecycle tests cover delayed libraries, one-time initialization, pending station selection, hidden/disposed ownership and terminal unavailable state. Runtime AST equivalence checks retain every source statement, with the explicit execution marker accounted for. Vendor bytes are unchanged.

Controlled Chromium cases on loopback:

| Condition | Baseline | Candidate |
| --- | --- | --- |
| First library request HTTP 503, Field or Earth | Unavailable, no renderer | One library retry, ready, one renderer |
| First payload request HTTP 503, Field or Earth | No ready state or renderer | One payload retry, ready, one renderer |
| First library and payload requests both HTTP 503 | No usable scene | Ordered library then payload retries, ready, one renderer |
| Permanent library or payload HTTP 503 | Unavailable/loading | Existing unavailable fallback, bounded one retry of failed resource, no renderer |
| Healthy delivery | Ready | Ready, no retry |

The first six candidate recovery cases also retained requested English copy. Four permanent-failure cases retained English fallback. During a delayed library retry, navigating from Mission to Network and back recorded one construction with `displayed: true`, no hidden construction, and a ready Mission on return. Directly evaluating a hidden child document was unavailable through the browser adapter; the return-side construction log and lifecycle tests are the evidence used.

At reduced motion / fixed pose / 1885 x 1060 WebGL2, baseline, healthy candidate and candidate with both resources retried had identical raw RGBA SHA-256:

- Field: `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7`
- Earth: `68db09e609a6eda1f8a5ad9e2d2f16b20314de0c4b59362632a4c233ea28d735`

Foreground Chromium, CPU 4x, 120 ms latency, 1,250,000 B/s, reduced motion, fresh prefixes and no worker; navigation to first mapped-ready draw:

| Scene | Baseline (ms) | Candidate (ms) |
| --- | --- | --- |
| Mission | 5616.6, 5673.3 | 5563.4, 5523.5 |
| Network | 1996.8, 1999.2 | 2037.7, 2020.6 |

Every healthy sample had zero retry scripts. No general normal-load speedup is claimed; the selected improvement is recovery from transient delivery failure without re-running partial initialization. The Network samples were slightly slower. Browser CPU/network/media overrides were reset and temporary tabs closed. Failure injection and measurement code remain local diagnostics and are not imported by the public app.

## Published acceptance

Feature `ebcfb7c8` merged the current observation update and was published as `fdb3c001ed98a6abb2a69bfae9d85411c486662f`. Pages run `47730837506`, job `146339588314`, completed every build, test, artifact and deployment step successfully. The live app, field and Earth responses matched their complete manifest SHA-256; both frame documents and the worker matched local release content. A transient TLS handshake failure while querying the GitHub API recovered through a bounded read-only retry; it did not trigger a second deployment.

Live Chromium loaded all three current runtime hashes, reached ready Network and Mission, and switched back to the already-ready Network. The shared controller was present once in the Earth frame; both healthy scenes had zero retry scripts. The actual active Network heading remained 观测网络. Captured public errors were empty. No public diagnostics were added. All loopback processes were stopped and temporary QA tabs closed.
