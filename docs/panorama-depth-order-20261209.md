# Draw the opaque panorama after foreground depth

Baseline `8c6975c92380d5de802788fedb1d31e69c426dcc`. The opaque panoramic sphere previously drew first with depthWrite=false. Drawing it at opaque renderOrder 1000 lets existing foreground depth reject covered panorama samples. Its material, geometry, UVs, depth test, no-depth-write behavior and all transparent storm layers are unchanged. No quality, shader, model, density or resolution reduction.

## Paired native pixels

Same reduced-motion canvas, 1874x1066. Complete before/after RGBA hashes match for every tested view:

| API / view | Equal SHA-256 |
| --- | --- |
| GL2 wide | `30d7f2b041e4757da47906dd0995a464a283bac00e2a10e36b7ce4544cb0f1e2` |
| GL2 close | `a29b451917e9bb395f3fc30d2f0202c9f50ce0b5177d4096d2c3df6a183d8834` |
| GL2 top | `6b2ffcc78a0c785017ee37acd7a25654cd2d1eeca4d7e6259f44eb4e1f409be5` |
| GL1 wide | `444fb1e59eb075623464c7c527b665ce7ed03b4ca61fd12b12d6c8b6c002afca` |
| GL1 close | `f57528b418b923f01561ac9842434b4ebaabf9b1f465fd60776ca2c71023f923` |
| GL1 top | `7788b2d5291220fd791472964a47d2b9518800d4248348480135a289eca2d49e` |

## GPU experiment

Actual WebGL2 EXT_disjoint_timer_query_webgl2, 48 valid frames after warmup per visit; fixed original balanced quality and 1874x1066 backing size. The local fixture gained budgetAudit=balanced to disable adaptive tier changes only for this controlled experiment. It is not imported by the site.

Wide-view interleaved visit medians (before/after/after/before), GPU ms: 14.895833 / 14.819218 / 14.772499 / 14.951614. Variant medians about 14.924 -> 14.796 ms (~0.9%).

Top-view interleaved medians: 15.636822 / 15.306145 / 15.275989 / 15.650833; about 15.644 -> 15.291 ms (~2.3%). Each top pose was selected under reduced motion and its exact top pixel hash awaited before enabling animation/query collection. Initial readback work remains in warmup, not the 48 samples.

CPU render submission medians overlap at 0.6–0.8 ms. Accepted frame intervals stayed about 33.4 ms in this environment. These are small GPU savings without a demonstrated overall FPS increase, not loading-time or cross-device speedup guarantees.

Reproduce with `node scripts/serve-scene-startup-probe.cjs --before 8c6975c92380d5de802788fedb1d31e69c426dcc --port 8781`, before/after fresh prefixes and pixelAudit or gpuAudit&budgetAudit=balanced. WebGL1 pixel cases also use webgl1.

## Build

479 tests passed; existing 26 environment/texture checks passed. Runtime, entry, static cache, terrain and geography verifiers and whitespace checks pass. Field `b3c5b6fb7301` -> `600cf68966e5` retains 95878 raw / 27664 gzip bytes. App `93550b16e7ba` -> `801445d045fb` retains 140724 raw bytes and increases gzip 43998->43999 only for iframe URL `v=20261209b`. Earth `8bfeed8eea31` and terrain `ff8b5ecab457` unchanged. Static worker `007b62196008bb67f8c6`; no new request or runtime loop.

## Public verification

Release `9fe5eeb093064d8d1e7a669d36c01714c5c7586f`; [Pages run 48141110007](https://github.com/xin02350-eng/antarctic-dashboard/actions/runs/48141110007), deploy job `147742683489`: all steps succeeded. Public canonical entry, frame HTML, app/field bundles, manifest and worker matched normalized local bytes. Field SHA-256 `600cf68966e592e96ba9b9946857c1a2f1063e79602bfc55bfa817c1e017379a`; app `801445d045fb804511fb075dde59c2c66d680b9b252bc5edec97fd49c16d88ab`; worker `6349b1e416785fd52179de3ec08acfe5c2ccc1c234178beea7f564ef79b91372`.

The public browser selected both new hashes. Environment, branding and quality reached ready; close/top/wide controls updated pressed state. Earth remained precompiled/ready with first-draw marker 309.4 ms, and the returning field retained its original 1640.2 ms marker. These are functional/reuse checks, not comparative startup measurements. This visit's captured warning/error list was empty. Updated-data checks passed after synchronization.

The original site remains the sole entry; hosting, domains, mobile packaging, data and interface layout are unchanged. No overall FPS improvement is claimed.
