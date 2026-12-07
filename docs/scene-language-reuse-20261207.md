# Reuse ready 3D scenes for language changes

Baseline `b4bf51fa`. Candidate app `6572043ada1c`, field `98f8fc72ff36`, Earth `5e1413b66cff`, worker `9cd8443a7dfa005fc0ab`. Both iframe revisions are `20261207l`.

## Resulting behavior

Changing the parent language previously replaced the field/Earth iframe, recreating geometry, images, WebGL resources and programs even though only UI copy changed. Ready desktop WebGL 2 frames now update localized copy in place. Field's version-1 bridge keeps setStation and adds atomic station/language presentation updates. Earth exposes a bounded version-1 language bridge. The parent retains the real iframe and tracks its active presentation because assigning even the same src can navigate it.

The existing Wide reset remains for field presentation changes. Earth restores the original initial network pose, zoom and stream phase. Field's existing simulation clock continues. Labels, controls, ARIA, hidden loading/fallback copy and legacy motion icon labels retain their original wording. Earth label dimensions are invalidated so English/Chinese positioning is measured correctly. History state is preserved with replaceState; no extra history entry is pushed.

Only station/language may differ for field, or language for Earth. Origin, path, profile, client, release and other query parameters must still match. Unknown/older language bridges and unsupported configurations use ordinary replacement. Mobile, WebGL 1, changed quality/save-data state and unready/lost scenes retain normal recreation. Earth additionally requires the preferred renderer and a complete precompiled surface; fallback geography retains fresh loading/retry behavior. Ordinary refresh of a tracked presentation does not recreate a context awaiting recovery.

No UI layout, typography, imagery, geometry, material, shader, orbit speed, render budget, data access or observation caching changed.

## Controlled timing

Foreground Chromium, CPU 4x, 120 ms latency, 1,250,000 B/s, reduced motion, worker unavailable. Start with a fully mapped scene and ready branding, select English, and end only after an actual mapped draw in the new language. Restore Chinese between visits. The local fixture records child performance origin, so retained versus newly constructed documents are observable.

| Scene / cohort | English switch samples (ms) | Median (ms) | Child context |
| --- | --- | ---: | --- |
| Field before | 961.7, 1021.9, 918.8 | 961.7 | Recreated |
| Field after | 55.4, 54.7, 58.2 | 55.4 | Retained |
| Earth before | 564.5, 611.7, 574.7 | 574.7 | Recreated |
| Earth after | 78.9, 73.7, 84.3 | 78.9 | Retained |

The field series was interrupted after its first three valid visits by an incomplete baseline navigation before2033: parent app ResourceTiming reported zero encoded bytes and no app UI appeared, so no language result was recorded or counted. The local server remained running, returned the original app HTTP 200 / 136,147 bytes with matching SHA, and a fresh-tab retry worked. Cause remains unproven; no production code failure or hosting diagnosis is inferred. Remaining comparisons used fresh paths. An initial separate series measured field 996.5/938.0 to 194.5/55.5 ms and Earth 562.0/586.3 to 88.0/77.5 ms; the table uses the final valid comparisons.

This improves switching language after scene readiness, not initial-origin reachability or cold texture transfer time. Nine new tests cover localized controls/status, preserved motion icons, atomic updates/history failure, combined parent station/language tracking, Earth map/geometry/program identity, original reset behavior, eligibility, invalid values and localized context recovery. Full suite: 359 passing tests; the new Earth file and existing field file are in CI.

## Browser fidelity and resilience

From Detail/Antarctica views, switch to English and compare with original fresh English scenes. Raw RGBA and localized DOM snapshots matched, including selected/disabled controls, fallback/status text, all project labels and visible-label inline leader positions:

| Scene | Before and after RGBA SHA-256 |
| --- | --- |
| Root field, returned Wide | `9397871db9e87d1a93c2d6c4c4b95a29fdd6ed4e54214d10c97e43fd6cfa3283` |
| Root Earth, returned Network | `070bca6e5ff52246a84b222f6270e7801cb5a2c69d5e55e70a69de4d7b04bd8d` |

Actual WebGL 1 field/Earth cases recreated normally; desktop low and economy cases retained their respective contexts. After full readiness, network-disabled switches completed in 21.2 ms for field and 16.2 ms for Earth, with the same child origin; this is not a claim that the website can first open offline or fetch new data offline.

Mixed normal UI flow passed English, A02, Back to A01, Forward to A02, Network and both language directions. Native Earth context loss showed the English interruption message and restoration showed the English ready message. Field context loss followed by English selection correctly recreated the document and reached full quality; it did not retain a lost context. Chinese was restored after testing.

The local fixture adds language-ready markers and Earth-specific context controls without altering the earlier field-context controls. It is never imported by production. Browser emulation was reset and temporary tabs closed. A previously observed source-less MutationObserver non-Node message occurred in the local session; no clean-local-console claim is made. Intentional network/context failures are test conditions.

No server, domain, routing, purchase or proxy/VPN setting changed. Domestic first-origin limits remain those in the [access audit](domestic-access-audit-20261206.md).

## Published acceptance

Feature `f1dac58e` merged fresh observations and was published as `eeb936b434aec095b3a2580ebf0616ad53f1f099`. Pages run `47723853600`, job `146317472058`, completed every verification/artifact/deployment step successfully. Public entry/worker returned HTTP 200 with the expected versions; delivered field and Earth files matched their complete manifest SHA-256 values.

Live browser loaded app `6572043ada1c`, field `98f8fc72ff36` and Earth `5e1413b66cff`. Field and Earth retained their existing iframe src while changing document language to English, with original control labels and all three project marker names including Northeast/Harbin. Hardware 3D also retained its source for English; changing back to Chinese while viewing photos and returning to 3D retained its first-draw timestamp and correct Chinese controls. Captured public errors were empty. Temporary tabs closed and the local probe server stopped.
