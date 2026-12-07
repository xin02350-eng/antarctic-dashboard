# Bounded recovery before app execution

Baseline `51d295d8`. Candidate app `2efd51b82e2a`, unchanged field `98f8fc72ff36` / Earth `5e1413b66cff`, worker `92e345b1a44603607a69`.

## Problem and behavior

An initial main-app resource failure leaves the modern shell without its navigation/content and with no scene iframe. Controlled first-request HTTP 503 reproduced that behavior in the baseline (empty header, no iframe, one failed app resource). This tests a known delivery failure; the cause of the earlier before2033 anomaly remains unproven and is not retrospectively diagnosed as HTTP 503.

A small isolated ES5 head controller observes only the managed main-app script. When it fails or finishes loading without starting execution, the controller waits for DOMContentLoaded and the successful classic client, then makes at most one new script request. A fixed retry query preserves the same asset path and existing query/fragment while avoiding an empty/bad browser cache entry. Integrity, crossorigin, referrer policy and nonce are retained. No eval, alternate host or older runtime fallback is used.

The app bundle now sets one execution marker before its original source chunks. This is the only intentional extra bundle statement; all original per-file and combined AST equivalence checks remain. Once any app execution has started, automatic re-execution is forbidden, including after a partial runtime exception. Incompatible/missing classic clients retain existing behavior. Genuine navigation discards pending recovery, persisted pages can recover on return, and repeated errors never create a loop. Healthy loads make no retry request. The bootstrap follows critical scene preload discovery, so it adds no earlier critical-lane dependency request.

The controller adds no visible message or layout. It does not recover an unreachable initial HTML origin, a missing classic client, an indefinitely pending request or an already-started application's logic failure. These boundaries avoid double-binding/partial initialization and do not provide an all-carrier availability guarantee.

## Tests and browser cases

Seven added tests cover ES5 syntax, DOM/client execution order, original asset/policy attributes, retry query preservation, once-only behavior, successful/partial execution suppression, empty/unparsed delivery, unrelated events, incompatible/missing clients and pagehide/BFCache ownership. Full suite: 366 passing tests. The new file is included in CI; runtime source-order/license/AST tests remain active with the explicit marker in their expected program.

Real Chromium with loopback failure injection:

| Delivery condition | Observed result |
| --- | --- |
| Original app gets first HTTP 503 | Baseline header empty, no iframe; no automatic recovery |
| Candidate app gets first HTTP 503 | One retry, ready Earth, then ready Mission and Analysis; one access form |
| First HTTP 200 has empty body and cache lifetime | Fresh query retry loads 43,206 gzip bytes; ready Earth, one retry |
| First HTTP 200 has truncated syntax | One retry, ready Mission, one access form |
| Controlled script marks execution begun then throws | Partial-execution DOM marker retained; zero retries and one script |
| Persistent HTTP 503 | One retry element, two script elements total, no further attempt |
| Healthy deliveries | Zero retries, one access form, normal ready scenes |

The controlled failure modes and resource response-status reporting exist only in the loopback helper/fixture. Intentional 503/syntax/runtime errors are test conditions, not production errors. Diagnostics are not imported by the public app.

## Healthy-path timing and output

Foreground Chromium, CPU 4x, latency 120 ms, 1,250,000 B/s, reduced motion, fresh prefixes, no scene worker. Parent navigation to mapped-ready draw:

| Scene | Before (ms) | Candidate (ms) |
| --- | --- | --- |
| Mission | 5581.0, 5577.9 | 5563.5, 5561.6 |
| Network | 1937.4, 2017.1 | 2016.8, 2038.9 |

No normal-load speedup is claimed; Network samples were modestly slower within the observed variation. The selected improvement is automatic recovery from a bounded transient resource failure. All healthy visits had zero retry scripts. No source/layout/model/texture/shader change is made by the app marker.

Fixed-pose raw RGBA was identical for baseline, healthy candidate and actual empty-response recovery: root Mission `9397871db9e87d1a93c2d6c4c4b95a29fdd6ed4e54214d10c97e43fd6cfa3283`; root Earth `070bca6e5ff52246a84b222f6270e7801cb5a2c69d5e55e70a69de4d7b04bd8d`. The unfiltered first h1 is a hidden compatibility notice, so it is not used as a visible-heading check. Browser emulation overrides were reset and temporary tabs closed.

No server/domain/routing, data access, observation cache, purchase or proxy/VPN setting changed. Domestic initial-origin limits remain documented in the [access audit](domestic-access-audit-20261206.md).

## Published acceptance

Feature `8aab2ac4` merged current observations and was published as `60d1ee4c401bedf3f5658a5311be0eaebc4aa68d`. Pages run `47727580268`, job `146329296171`, completed every verification/artifact/deployment step successfully. Public entry/worker/app returned HTTP 200; the app response matched its complete manifest SHA-256.

Live browser loaded app `2efd51b82e2a`, reached ready Network, had zero retry scripts, one access form, the compatibility notice hidden and the actual active heading 观测网络. Mission reached full quality and its English/Chinese controls worked, still with zero retry scripts. Captured public errors were empty. No diagnostics are imported by production; all local servers stopped, browser overrides reset and temporary tabs closed.
