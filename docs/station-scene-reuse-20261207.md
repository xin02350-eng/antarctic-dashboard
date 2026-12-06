# Reuse a ready shared field scene across station selection

Baseline `d214c691`. The current A01/A02/A03 field frames build the same instrument and original four-face artwork. Previously the station query alone caused iframe replacement, renderer/model construction and texture preparation on every node selection.

## Behavior and compatibility

The view patcher can retain a fully ready field iframe when the only meaningful URL difference is its valid station. A versioned, same-origin synchronous child API changes metadata, updates the child's actual history URL without navigating, and resets the camera to the original Wide preset. The original parent data read, controls, navigation links, history and archive authorization logic remain unchanged. Animation phase remains continuous in an animated retained scene; fixed reduced-motion captures match the fresh Wide scene.

Reuse requires the preferred WebGL 2 renderer, ready environment and original artwork, the same initial/current quality tier and unchanged data-saver setting. Mobile, GL1, missing/older API, loading/degraded/unavailable scenes, quality changes and different language/profile/client/release/origin keep the original recreation path. A setter/history failure replaces the iframe and clears the retained ready class so incomplete materials are not exposed. Ordinary refresh of the already selected reused node continues to retain its context, including while waiting for context recovery.

The child API relies on ordinary browser same-origin access; it opens no cross-origin messaging or external data access. Only a01/a02/a03 are accepted. The actual child URL is updated with replaceState, preserving history state. The iframe's original src attribute remains unchanged to avoid navigation; the patcher privately tracks the successfully requested station. Browser Back/Forward were verified in the real parent/child history, not inferred from unit tests.

## Controlled results

In-app Chromium, foreground, CPU 4×, latency 120 ms, bandwidth 1,250,000 B/s, reduced motion. Start A01 and wait until the original brand is actually rendered; select A02, A03, A01. Measurements run from parent selection to a real mapped child draw carrying the new station and ready original brand. They do not measure completion of every backend data request.

| Series | Baseline (A02/A03/A01), ms | Reuse (A02/A03/A01), ms |
| --- | --- | --- |
| Pixel-verified first series | 1212.4 / 1029.6 / 963.3 | 138.7 / 147.1 / 138.8 |
| Replication without pixel readback, 1 | 1078.8 / 987.8 / 841.1 | 56.8 / 110.0 / 56.5 |
| Replication without pixel readback, 2 | 1176.5 / 996.5 / 882.7 | 46.2 / 47.0 / 67.2 |

The two no-readback replications have six selections per side: median 992.15 → 56.65 ms. Original child performance.timeOrigin changed after each selection; candidate timeOrigin stayed identical, confirming no document/context rebuild. These are local controlled examples for a ready eligible scene, not universal hardware/network latency or cold-entry guarantees. First-ever scene loading remains on the original path.

## Visual, history and fallback evidence

The original fresh selected-node Wide frame and all retained-node Wide frames shared raw RGBA SHA-256 `9397871db9e87d1a93c2d6c4c4b95a29fdd6ed4e54214d10c97e43fd6cfa3283`. Starting from Detail, the new node still reset to Wide and matched the original hash. The low-tier GL2 comparison also matched (`7cdb2124e8982125be61c8df5a5533b5e214da12bcdbbd6e6b36acad15559867`). Render profiles and image bytes were not changed.

A GL1 experiment retained the initial image but did not reproduce the old freshly reconstructed node's exact pixels. The baseline itself changed between A01 and its fresh A02 while paused, despite equal camera positions/projection matrices. This was not assumed harmless: the final implementation retains GL1 reconstruction. Final GL1 acceptance confirmed a new child document and the exact original fresh-node hash `2c05f66f80e3e415245a4e746f02ef310e94ea044fcee01dbabbdc3ec7dead4c`.

Back to A03 and Forward to A01 updated parent selector, URL and model metadata while retaining the child document. Language change created a fresh frame with the correct zh-CN controls. Selecting A03 on Network and returning to Mission produced A03 metadata and full quality. Unit tests cover source identity, ready-class preservation, failed setters, history failures, invalid nodes, origin/version/configuration changes, mobile/quality/save-data guards and Wide reset without an extra idle render loop.

No CSS, visible wording, model, materials, texture bytes, camera presets or Earth implementation changed. Temporary browser emulation was reset and test tabs closed. Diagnostic flags/markers are local fixtures, never imported by the public app.

## Domestic access boundary

This removes redundant local/GPU work and request pressure during eligible selections. It cannot make an unreachable GitHub Pages origin universally reachable. No server, domain or routing changes were made; the [existing domestic access audit](domestic-access-audit-20261206.md) still applies.

## Published acceptance

Feature `0326913c` was pushed after merging current data as `4e6872ccebfd307ffe6ee5ad28cda2c2c81b6668`. Pages run `47693627772` succeeded. Full local suite: 319 passing tests; all three generated-delivery checks and whitespace checks passed. Public app `d50dfb1e599d`, field `927a13a72ed6`, unchanged Earth `46b25114cbb1`, and worker `9478e169c5f441a72dc7` were verified (worker HTTP 200).

Live acceptance started on balanced/full-quality A01, selected Detail, then selected A02. The iframe src stayed unchanged, runtimeStartMs remained 591.7, actual child URL changed to station=a02, visible selector and model metadata were A02, and Wide was selected with full quality retained. Network opened ready and returning to Mission remained full quality; captured page errors were empty. Diagnostic fixture code is not imported by the normal app. Local probe server was stopped, temporary tabs closed and all browser emulation overrides cleared.
