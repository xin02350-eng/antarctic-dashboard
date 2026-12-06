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
national HTTPS test remains pending.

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
