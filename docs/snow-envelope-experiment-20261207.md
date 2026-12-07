# Transparent snow-envelope candidate: not adopted

Baseline `935d4de6`. Published app `7a5d84e085e9`, Field `bb7184872b1b`, terrain worker `7449ce4cef42`, Earth `f6d45b907dcb`, static worker `d568d1fe123c6134cd7e` remain unchanged. No production shader or entry is modified by this experiment. The [unapplied candidate patch](snow-envelope-candidate-20261207.patch) preserves the tested alternative.

## Candidate and fidelity

The custom plume shader calculates three billow-noise octaves before its lower envelope. A high-precision candidate first calculates the lower envelope threshold and returns the original RGB/zero-alpha write where the envelope is already zero. It retains the old padded UV guard. The precision fallback keeps the original expression order. The actual pinned Three r128 precision-prefix generator was inspected: highp defines HIGH_PRECISION, mediump defines MEDIUM_PRECISION.

Variant A moved the bottom calculation ahead of billow while keeping q declared first. The isolated pixel test found 1,511 differing RGBA channel bytes out of 10,713,816 highp comparisons in each WebGL API, maximum difference one byte value; first difference was at time 3600, seed 0. Mediump samples matched. The cause was not established from these observations; no compiler-specific explanation is assumed. This variant was rejected.

Variant B places q after the threshold/early-return block and retains the complete original q/billow/bottom sequence in the precision fallback. Original/candidate outputs matched in the isolated real GPU probe:

| API / precision | Compared RGBA channel bytes | Differences |
| --- | ---: | ---: |
| WebGL 1 highp | 10,713,816 | 0 |
| WebGL 1 mediump | 5,952,120 | 0 |
| WebGL 2 highp | 10,713,816 | 0 |
| WebGL 2 mediump | 5,952,120 | 0 |

Controls include all three original seed/strength pairs, depth occlusion and unoccluded alpha compositing. Highp times include 0, .1, 1, 7.31, 19.4, 123.456, 3600, 54000 and 1000000; mediump uses the first five. This is sampled shader-output equivalence, not proof of every device/time or complete rendered-scene equality.

Reproduce with `node scripts/serve-snow-envelope-probe.cjs` and `http://127.0.0.1:8778/probe.html`. Default is variant B; set SNOW_ENVELOPE_VARIANT=q-before-bottom for A. The helper serves temporary shader variants and adds the same precision defines as the renderer; it is not imported by the site.

## Isolated versus complete GPU work

Seven alternating timer-query samples per shader/API, each covering twelve draws at 1024 x 512 with depth occlusion: median old/candidate 4.366718 / 3.927447 ms for WebGL 1, and 4.366406 / 3.927864 ms for WebGL 2. This is about 10% lower isolated shader cost, not a website FPS percentage.

The existing whole-scene GPU fixture was then extended with the explicit local-only snowEnvelope flag and a material counter. Actual Mission, native CPU, normal animation, fixed 1440 x 900 CSS viewport with device scale 1.5, balanced tier, 1779 x 1123 drawing buffer. Each visit skips twelve ready draws and accepts 48 valid GPU samples. All candidates reported exactly three transformed plume materials:

| Visit order | Candidate | Median complete GPU (ms) | Median rAF callback (ms) | Median accepted interval (ms) |
| --- | --- | ---: | ---: | ---: |
| 1 | No | 11.676353 | 1.7 | 20.8 |
| 2 | Yes | 11.996562 | 1.5 | 20.8 |
| 3 | Yes | 11.682708 | 1.6 | 17.3 |
| 4 | No | 11.714842 | 1.7 | 20.7 |
| 5 | No | 11.609374 | 1.5 | 16.9 |
| 6 | Yes | 11.608385 | 1.6 | 17.3 |

Median of visit GPU medians: 11.676353 versus 11.682708 ms. Complete-scene work is effectively unchanged within host/driver variation. Interval/callback fluctuations do not establish a shader-caused frame-rate improvement. A local shader microbenchmark alone is insufficient reason to add production branches, so variant B was also not selected.

Only the reusable diagnostic flag/helper, this record and unapplied patch are retained. Production shader, model, texture, quality budget, material, render loop and UI remain unchanged; no new deployment/timing gain is claimed. Temporary tabs were closed, viewport/media emulation reset and both loopback servers stopped. The [domestic first-origin boundary](domestic-access-audit-20261206.md) remains unchanged.
