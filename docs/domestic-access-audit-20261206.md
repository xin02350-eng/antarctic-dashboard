# Domestic access evidence, 2026-12-06

The current public site is
`https://xin02350-eng.github.io/antarctic-dashboard/`. No domestic host, domain,
DNS/CDN destination or routing control has been supplied. No new host was bought,
no VPN/system proxy was changed, and the visible website was not redesigned.

## Partial external probe

[ChinaZ report](https://tool.chinaz.com/speedtest/https://xin02350-eng.github.io/antarctic-dashboard/)
displayed query time **2026-12-06 16:54:08**, 25 nodes: 19 telecom, 3 unicom and
3 multi-line nodes. It displayed no mobile-carrier coverage in this run.

| Report outcome | Nodes |
| --- | ---: |
| HTTP response, status 404 | 16 |
| Timeout, no HTTP status | 9 |

The non-timeout responses ranged from 0.523 s to 5.607 s, averaging 1.419 s.
These are provider HTTP response timings, not browser or 3D render timings.

Important scope limit: despite entering the complete project HTTPS URL, the
provider normalized its input and detailed output to **xin02350-eng.github.io**.
The details did not establish the scheme and project path used by the nodes.
The host root is different from `/antarctic-dashboard/` and returns 404. Therefore
the report is only partial host-link evidence: the 404s are not project-page
failures, the timeouts are not sufficient proof of project HTTPS failure, and
these figures are not the website's nationwide success rate.

ITDOG's full-URL HTTP test stopped at its CAPTCHA step, so no ITDOG measurement
is included. Its initial demo results are unrelated to this project. A complete
ITDOG HTTPS test remains pending. A later independent full-URL 17CE probe is
recorded below; it does not establish nationwide browser availability.

A local explicit `--noproxy '*'` request checks the current machine's direct
request path only. It does not turn off a VPN/tunnel and cannot prove access from
all domestic ISPs or computers.

## Verified software improvement alongside the probe

Three regressions in the previous static cache policy were reproduced before the
fix: old browser HTTP HTML was returned while a verified current scene cache was
removed; a revalidation failure did not protect that cache; and late unused new
HTML could invalidate assets after the cached shell was already displayed.

The policy now checks the origin with `cache: no-cache` only when HTML does not
match the verified release. Matching HTML keeps its existing one-request fast
path. Failed revalidation uses the complete cached shell. Cache retirement occurs
only for the response selected for display, so a losing late response cannot
remove visible assets. Observation requests remain outside this cache.

All 213 checks pass. A loopback browser fixture returned an obsolete 101-byte
compressed entry first and a current 2,167-byte compressed entry on conditional
revalidation. The current mission displayed correctly. With the static origin
then forced to HTTP 503, both mission and network reached `ready` and observation
data continued to load. The fixture's diagnostic request tag is not in production.

This improves cached weak-network presentations. It cannot make an unreachable
origin reachable before the first successful visit. An unconditional promise for
every network or computer remains unverified; this report does not claim one.

Reference for browser HTTP-cache and conditional-validation semantics:
[MDN Request.cache](https://developer.mozilla.org/en-US/docs/Web/API/Request/cache).

## Independent full-URL probes, 18:36 and 18:39 China time

The normal 17CE website-test form accepted these exact public HTTPS inputs:

- `https://xin02350-eng.github.io/antarctic-dashboard/`
- `https://xin02350-eng.github.io/antarctic-dashboard/network.html`

Domestic carrier groups, Hong Kong/Macau/Taiwan, and both IDC/household node
types were enabled; overseas groups were disabled. No sign-in, CAPTCHA solution,
network-setting change or certificate bypass was performed. The form created
two live tasks and later reported each complete. These are selected public
probes, not a representative census of domestic users or computers.

| Submitted entry | Scheduled | Returned | Completed without provider error | Provider error | Not returned |
| --- | ---: | ---: | ---: | ---: | ---: |
| Project home | 90 | 82 | 65 | 17 | 8 |
| Network bookmark | 90 | 86 | 67 | 19 | 4 |

The provider's public result deliberately displays only the hostname. To check
that this was not the earlier bare-host-root problem, one expanded response
header from each task was compared with an explicit direct request. The home
probe returned GitHub HTML, HTTP 200, gzip Content-Length 2,355; the network probe
returned GitHub HTML, HTTP 200, gzip Content-Length 2,377. The corresponding
direct project URLs returned the same two distinct compressed lengths. The
bare host root returned HTTP 404 and compressed length 5,142. This corroborates
that the submitted project paths were used; the public report does not expose a
full per-node request trace or body hash, so this is not a proof of every node's
exact request path.

Among error-free completed entries, home total response timings ranged from
350.882 to 8,955.987 ms (mean 1,722.124 ms); network ranged from 306.630 to
9,033.841 ms (mean 1,624.318 ms). Means exclude failures and missing nodes. These
are single-entry HTTP response measurements; no scene scripts, full textures,
WebGL rendering or route switches were measured by this probe. Some carrier
labels and returned ASN descriptions differ; no stronger claim about each
probe's physical connection or operator is inferred.

The CSV has a further distinction: four home rows and five network rows contain
HTTP 200 but also a provider error. They are counted as provider errors, not as
successful completed checks. The home errors comprise 15 reported failures and
two timeouts; network errors comprise 16 failures and three timeouts. Unreturned
nodes cannot be assumed to be target-site failures. These observations are
evidence of access variability, not a reliable nationwide success percentage or
proof that every reported failure originated at GitHub.

Unmodified CSV exports with SHA-256 and input/time metadata are retained in
`domestic-probes/20261206-17ce-summary.json` and the adjacent CSVs.
Task reports:
[home](https://www.17ce.com/?task_id=a4776089-1e19-4486-ac05-3b4e538d06cc#home-detection),
[network](https://www.17ce.com/?task_id=6c517c28-098d-43a7-a015-9b496c21f20d#home-detection).

## Goal boundary after released software work

The released improvements preserve the current UI, full scene assets, models,
camera behavior, data access and maintenance explanations. Local paired samples,
GPU output comparisons, automated checks and live acceptance are detailed in
`direct-access-performance-20261206.md`. They support specific improvements;
they do not prove smoothness on every computer or reliable first access on every
domestic connection.

The unresolved access requirement has persisted across the cache-policy,
compatibility-entry, GPU and domestic-probe iterations. No independent reachable
hosting destination, domestic server or domain has been supplied, and buying
one is outside the authorized scope. When an initial HTML connection cannot be
established, none of the existing origin's JavaScript, preloads or service worker
can run to repair that connection. Cached presentations help only after a
successful visit and while browser storage remains available. No domestic node
has been silently activated, and no broad availability guarantee is asserted.
