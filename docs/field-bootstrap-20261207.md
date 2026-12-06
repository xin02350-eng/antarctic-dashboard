# Hidden field initialization

Baseline: `48e82f22`. No geometry, CSS, assets, camera, quality budgets or Earth renderer changes.

The field runtime can finish downloading after the user has already left Mission for Network. Previously it still synchronously constructed its WebGL renderer, model, environment and terrain. Initial hidden routes now wait for real visibility before performing that work. Foreground initialization remains synchronous. Waiting uses validated parent messages and lifecycle/intersection events, with no polling loop. Temporary listeners are removed on initialization or real navigation; persisted BFCache pages resume normally. The latest valid station event received while waiting is replayed after initialization.

## Controlled browser result

Local probe: `node scripts/serve-scene-startup-probe.cjs --before 48e82f22 --port 8781 --delay-field-runtime 1500`. In-app Chromium, foreground, 120 ms latency, 1,250,000 B/s throughput, CPU throttle 4. Start on Mission and switch to Network before field delivery completes. This deliberately exercises late scripts; it is not a normal-network benchmark.

| Measurement | Baseline | Candidate |
| --- | --- | --- |
| Renderer construction | 1608.6 ms; frame hidden | 15636 ms; frame displayed after return |
| Model initialization observed | 2072.7 ms; hidden | 16104.6 ms; displayed |
| Field construction long task | 473 ms while hidden | 479 ms on first return; no earlier field construction |
| Full-quality return | Ready | Ready, balanced tier, 39 model draws, station DMS–A03 |

Candidate field runtime response ended at 1472.4 ms and DOMContentLoaded at 1533.8 ms; initialization did not start until 15633.6 ms after the route was shown again. The existing preload lane continued downloading original textures while hidden. First-time return still pays construction cost: this change avoids competing with the active Network route, rather than eliminating that cost.

Once both scenes were ready, a second Network switch took 73.8 ms and Mission return 56 ms under the same throttles. These are single local samples, not universal latency guarantees. English view controls and Detail selection worked after return. Station A03 was retained across deferred initialization.

## Visual and functional checks

Reduced-motion fixed-pose readPixels comparison, original/candidate at 1885×1060:

| Context | Original and candidate SHA-256 |
| --- | --- |
| WebGL 2 | `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7` |
| WebGL 1 | `79fe9a8b30b92a2e60a988f0260b330d368ce1d926aa5faf6987cd47060b4702` |

Both contexts match byte for byte within their own path. 282 Node tests pass, including eight lifecycle tests executing the real bootstrap with only the expensive scene body substituted. All three generated-delivery checks and git whitespace checks pass. Browser throttles and reduced-motion overrides were reset after testing.

## Access boundary

No host, domain, DNS, proxy or routing change is included. Existing local dependencies and verified repeat-visit caching remain intact. See [domestic access audit](domestic-access-audit-20261206.md) for actual multi-node HTTP evidence and failures. Code cannot guarantee first access from every domestic carrier while the GitHub Pages origin is unreachable.

## Publication acceptance

Feature `2323b79b` was pushed after merging current data as `c57e4d3bcbcd9e2812bc03cb981f3e98248c496c`. Pages run `47672055173` completed successfully. Public browser acceptance loaded app `0f1c0e81e443` and field `a158eb658c04`, verified Mission full quality, Network ready, and Mission restoration at full quality. Captured page errors were empty. The normal site includes no diagnostic fixture. Temporary browser tabs were closed after acceptance.
