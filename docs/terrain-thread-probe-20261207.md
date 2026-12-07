# Terrain thread responsiveness: isolated evidence

Baseline `d1d071be`; published app `8f35e8f7e163`, Field `f588d95f35f3`, Earth `f6d45b907dcb`, worker `909a69bb66f3811f705f`. No production behavior or release changes in this experiment.

The loopback-only probe extracts the actual environment's pure height/noise prefix, without rewriting its arithmetic. Prefix SHA-256 `dcea1d4a45d77371ca10e81a53a35733396720d0c02641d6e3ee9722a25c2cb4`. The generated isolated Worker is 2105 raw bytes and receives the original Double axis samples from a real rotated Three r128 PlaneGeometry. It computes heights and transfers the Float64 buffer back, then closes; the main thread still applies positions/UVs and calls the unchanged normal algorithm. A 5-second deadline terminates a stalled worker. The probe imports no application data or WebGL renderer.

Run `node scripts/serve-terrain-thread-probe.cjs`, open a fresh prefix such as `http://127.0.0.1:8787/run1/?mode=main` or `...?mode=worker`, then select Run. Results are exposed as DOM JSON in `#terrainWorkerAudit`. Use fresh prefixes for cold script requests. The script and fixture are not imported by the normal site.

## Precision

All native and emulated samples produced equal complete buffers:

| Buffer | SHA-256 in this browser |
| --- | --- |
| Float64 heights | `3faaeecd304f57cc2e58f340c15a488f8f87a2e6eae37a1fa6f8ee686921a7f8` |
| Float32 positions | `f7910e771f1c3b3282a07e00a9ff039a69b544004e55d65f5480d03403cf3ef7` |
| Float32 normals | `ec25b6637d711c4396ab5ddbc07ff26bd49f704ca5cc01e720f3d22bb0b59731` |
| Float32 UVs | `67ee6b2fb977d9b64c2bab633ad6caf893f344e3a0dea8939faa887f8ea45dfe` |

This covers the ordinary 192-segment grid in the tested browser, not every future grid/browser or complete rendered scene. No model/render equivalence claim beyond these buffers is made.

## Response and startup tradeoff

Foreground in-app Chromium, no network throttle, three samples per mode in alternating main/worker/worker/main/main/worker order. Frame gaps use actual callback performance.now readings. An initial prototype used rAF-supplied timestamps, which understated delayed callbacks; those gap results were discarded and both cohorts were rerun with the corrected measurement. These are callback intervals, not physical monitor frame-rate measurements.

| CPU condition | Mode | Height wait samples (ms) | Complete CPU phase samples (ms) | Largest callback gap samples (ms) |
| --- | --- | --- | --- | --- |
| Native | Main | 14.1, 17.4, 15.1 | 31.6, 32.2, 30.2 | 34.6, 36.2, 33.8 |
| Native | Worker | 20.0, 21.9, 20.0 | 35.3, 35.5, 31.9 | 11.9, 10.4, 9.9 |
| CDP CPU 4x | Main | 63.2, 64.5, 66.3 | 100.5, 108.7, 102.2 | 103.9, 113.4, 106.7 |
| CDP CPU 4x | Worker | 20.2, 24.0, 24.1 | 57.5, 64.9, 58.2 | 24.0, 26.2, 23.8 |

On native CPU, callback-gap median improves from 34.6 to 10.4 ms, while total phase median increases from 31.6 to 35.3 ms. Worker compute stayed around 13.6-14.4 ms even under CDP's 4x main-thread setting; that setting did not emulate equally slowed worker execution. Its faster total is therefore not proof of a corresponding gain on physically weak CPUs. The unthrottled result is the relevant evidence of thread separation and its startup cost.

With native CPU, a fresh worker script request at 120 ms latency / 1,250,000 bytes/s produced main total 27.8 ms versus worker total 174.7 ms. Heights remained byte-identical; callback gaps were 29.4 versus 10.7 ms. One such pair is not a general network benchmark, but clearly exposes the new wait that an on-demand integration would introduce.

## Next acceptance target

Do not publish an unconditional on-demand worker or wait for a result during scene construction. The next candidate should prepare independently while existing assets load and consume only an already-ready, bounded result whose algorithm and exact axes match. Missing/late/blocked/unsupported preparation must use the current synchronous computation immediately. It then needs real whole-page loading, renderer pixel, lifecycle, failure and cache acceptance before publication. No UI, model, visual quality or current first-load contract has changed here.

Temporary tabs were closed, CPU/network overrides reset and the loopback server stopped. No domestic destination was activated; the [existing first-origin boundary](domestic-access-audit-20261206.md) still applies.
