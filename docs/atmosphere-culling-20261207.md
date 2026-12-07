# Omit fully off-canvas snow drawing

Baseline `11f04cb5`. Candidate app `7a5d84e085e9`, unchanged Field `bb7184872b1b`, terrain worker `7449ce4cef42`, Earth `f6d45b907dcb`, static worker `5e680759de369c4b9613`.

## Exact work removed

The desktop atmosphere previously submitted every particle's paint operations, including particles fully beyond the canvas. The candidate skips only those paint operations. Powder uses its radius; rotated sprites use their full length as a conservative bound, larger than their rotated half-diagonal. Both retain a further two backing-store pixels of filtering/AA margin, converted through the actual backing DPR. The particle simulation, wrap, wind, time, density, sizes, alpha, visible draw order, frame budget, sprite construction and hero mask are unchanged. Offscreen particles continue moving normally before reentering the image.

Five source lines implement this gate. App delivery increases 152 raw / 80 gzip bytes, with no new runtime request, cache data, timer, loop or resource. No model, texture, UI, motion setting, pixel budget, mobile layout, observation or access rule changes.

Three CI tests restore only the added gate and check the complete original program's normalized SHA-256 `fe791423c28392832a84984eac6828398d6b53592d178c051d454c9e33e5e770`; compare every geometrically visible transformed draw plus state over 120 ticks at normal/4K/subpixel-DPR/static configurations; and retain visibility, strength, disposal and scheduling behavior. The geometry check derives actual rotated rectangle/circle bounds independently of the candidate gate. Full local suite: **422 passing tests**.

## Actual canvas fidelity

The loopback-only `scripts/serve-atmosphere-cull-probe.cjs` serves the real original/current modules and `tests/fixtures/atmosphere-cull-probe.js`. It uses the actual sprite painter on a real 2D canvas, a fixed original seed and the same deterministic animation timestamps. The normal site imports neither fixture. After 180 simulated 60 Hz callbacks (74 original accepted paints, final simulation time 2.983333333333325 s), complete RGBA buffers matched:

| CSS dimensions / requested DPR / mode | Actual backing size | Equal before/after RGBA SHA-256 |
| --- | --- | --- |
| 1440 x 900 / 1.5 / animated Network | 1788 x 1118 | `af54f5299f7cf905a56e1be0122309c4b4782e87ca1ddabaa21ba39538c5ceea` |
| 3840 x 2160 / 1.5 / animated Network | 1885 x 1060 | `2307a82498afca2bb19f00fc3ac59869052fe0a089a46a4306afd7292e4ee6df` |
| 840 x 600 / .8 / animated Records | 672 x 480 | `0291025a26cfeb254686bfdac5ad98062d97bcb539ec324c659555c4b7e3273c` |
| 1440 x 900 / 1.5 / static reduced motion | 1788 x 1118 | `2ebf47e060ec8ee5d6d4de973b08c0c45906be2cec3758f580c28f3dae59c69d` |

Backing DPR remains governed by the existing two-million-pixel budget. Particle counts and final time matched in each pair (514 / 643 / 387 / 514 particles respectively; static time remains zero).

## Work counts and CPU observations

With counting enabled, the normal 1440 x 900 pair submitted image paints **19,240 to 13,256**, powder arcs **19,240 to 12,756**, and each save/restore/translate/rotate **18,796 to 12,812** across the same 74 frames. Image calls fell about 31%; this is not a whole-website or FPS percentage. The 4K pair retained identical pixels with image calls 23,976 to 20,513. Reduced-motion still painted only once.

A separate alternating original/candidate/candidate/original/original/candidate series disabled per-operation counters, retaining only one equal clearRect paint marker on each side. Each visit collected 60 accepted callback samples after warmup. Native CPU means were original .4167 / .3650 / .3667 ms and candidate .2867 / .2867 / .2717 ms; medians were .4 ms in every original visit and .3 ms in every candidate visit. Image hashes remained equal throughout.

This is an isolated synchronous canvas-command/particle-step probe, not live 30 Hz presentation, isolated GPU time, frame-rate, load-time or domestic-ISP evidence. Graphics recording/raster scheduling and timer precision limit interpretation of these small times. The reliable result is fewer irrelevant native paint calls with identical image/state; the unchanged simulation still executes for every particle. No shader, 3D draw count or steady-state WebGL FPS improvement is claimed.

The temporary canvas probe process was stopped and its QA tab closed. The [existing domestic first-origin boundary](domestic-access-audit-20261206.md) is unchanged; no server/domain/proxy/VPN setting changed.

## Published acceptance

Feature `4d931e4b` merged the current observation update and was published as `c922a467a278720b64b810b318353cee07aa0d21`. Pages run `47777572822`, job `146488414702`, completed every verification, artifact and deployment step successfully. Public root/canonical entry, static worker and all four runtime files matched their complete local normalized hashes.

Live browser loaded app `7a5d84e085e9`. Network reached ready with an animated atmosphere, a visible aria-hidden canvas, the original pixel cap (1,998,100 backing pixels in this window) and current observations. Mission reached ready/full quality with prepared terrain; its background switched to the original hero mask. Returning to Network restored animated mode. Captured public errors were empty. The CUA session reset after inactivity before this check; the first attempted creation was explicitly not executed, and a fresh QA tab was created and verified. No public FPS or timing claim is derived from this smoke check. The tab was closed, and the local probe process was already stopped.
