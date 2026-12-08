# Prepare the instrument page after explicit structure intent

## Behavior and invariants

Baseline `637e165a`, app `8da27e3008b0`. Desktop pointer/keyboard intent on Hardware's existing Structure button can now create its original hidden instrument iframe and promote the existing scene preload lane. The unchanged child bootstrap waits for visibility, so this prepares HTML/library parsing without creating a renderer or model. Actual selection removes the hidden attribute through the existing in-place view patcher; an already prepared browsing document is not detached or navigated again.

Preparation does not set `instrumentSeen`: only actual selection retains that original behavior. Repeated intent deduplicates on the existing frame. Hidden/mobile/data-saving/2G contexts and non-hardware/non-photo views skip speculation; actual selection still uses its normal route. A WeakMap tracks only pending/completed preparation, without retaining child-window objects or permanent DOM markers. A completed failed or inaccessible preparation is discarded before actual selection; in-flight navigation is adopted rather than restarted. Previously visited instruments keep their original retry policy.

The complete `hardware`, `scene`, `network` and `dashboard` HTML-generator functions match baseline normalized source byte for byte. CSS, UI copy, buttons, photo assets, scene URLs, camera presets, geometry, shaders, lighting, densities, image quality and all data/access functions are unchanged. Field `600cf68966e5`, terrain `ff8b5ecab457` and Earth `8bfeed8eea31` match the full baseline runtime descriptors. No hidden GPU pre-render, renderer, animation loop, runtime library, timer or external origin is added by the product change. The only new product event listener is the prepared iframe's one-shot load listener.

## Foreground native-browser comparison

The existing Lenovo browser is used through native Windows UI, in one maximized temporary window and its existing profile. No browser cache, settings or version is changed. Each visit uses a fresh local path prefix. Original scene assets are warmed before the comparison. For prefixes 26xxx, the local server delays **only instrument iframe HTML by 600 ms**, identically in both variants; other resources use ordinary loopback delivery. CPU is not emulated. This is a controlled uncached-HTML scenario, not domestic carrier, cold whole-site or all-computer evidence.

A local-only button focuses the real Structure control, triggering the normal focus-intent listener. The focus checkpoint is sampled after one second. Native UI steps then select Structure after preparation has completed; human-controlled focus-to-click intervals vary and are not used as a speed metric. No GPU work or model construction occurs during that lead time. Timing starts at the actual Structure click event and ends at ready scene quality plus ready branding. The observer does not replace scene constructors, geometry or renderer methods. A child canvas-context wrapper counts WebGL context requests; zero means no such request during preparation. The diagnostic panel is confined to the local fixture and is absent from production.

| Visit order | Click to complete (ms) | Scene quality | Later observed scene FPS |
| --- | ---: | --- | ---: |
| before26001 | 1108.4 | ready / balanced | 31.2 |
| after26002 | 445.6 | ready / balanced | 30.6 |
| after26003 | 477.9 | ready / balanced | 28.8 |
| before26004 | 1110.1 | ready / balanced | 31.9 |
| before26005 | 1098.0 | ready / balanced | 30.7 |
| after26006 | 505.2 | ready / balanced | 29.3 |

Median **1108.4 to 477.9 ms**, 630.5 ms earlier in this specific prepared-intent / 600-ms HTML-delay workload. The later FPS values validate ordinary foreground cadence; they are not an FPS improvement claim. All three native pre-selection focus snapshots have zero WebGL requests and zero canvases; all preserve the same frame and document tokens after selection. All complete scenes retain branding, prepared terrain and the original 180-to-39 model batching. Child navigation-to-first-draw markers include time spent hidden and must not be mistaken for click latency.

The measured app is `0370652eb1be`; final `e24d7522615e` additionally handles a completed null `contentDocument` as a failed preparation. The successful prepared-document path used for timing is unchanged. Final app: 142,101 raw / 44,352 gzip bytes, +1397 / +358 versus baseline. Static cache `26a78ca8cd36606f872c`, 23 resources, 7,786,722 normalized bytes. The tradeoff is a small HTML/library parse and memory allocation after explicit intent; visitors who do not indicate Structure intent keep the original request path. Persistent-cache hits and very short hover intervals can yield smaller savings. This change does not reduce the original 5.8 MB of Field images or fix an unreachable first GitHub Pages request.

An earlier in-app timing series reported approximately 1 FPS, including a visible-tab check. Its integer-second timing variation is **discarded as speed evidence**. Only its hidden/no-GPU and browsing-document preservation observations are retained. No cause of that environment's low cadence is asserted.

## Failure and verification

The local fault prefix `after24999` rejects the first three Field-runtime requests (parent warm request, child original request and ordered retry). The hidden prepared scene reaches unavailable with zero WebGL requests. Actual selection discards frame/document tokens 1/3, creates a fresh frame/document 4/6, and reaches full ready quality and branding. The hidden frame locator could not expose that failed frame, but the own-page DOM report provided the terminal state; the same test was continued, not restarted after the observation timeout. Its approximately 3-second in-app completion is functional evidence only.

The final-build rapid-selection check `after26099` focuses and presses Enter without waiting for HTML preparation. Its pre-click report has a hidden frame 1 and initial about-blank document 2 with zero WebGL requests; the complete result keeps frame 1 and reaches target document 3 with ready quality/branding. This confirms in-flight navigation is retained rather than cancelled and replaced. Its in-app duration is not used as speed evidence.

Six tests cover deduplication, hidden preparation without marking seen, adoption of in-flight about-blank navigation, failed/null/inaccessible documents, constrained and mobile contexts, insertion failure, and the original post-visit policy. Existing lazy-start and visibility tests remain in force. Full suite: **485 passing**; geography, terrain, runtime/inline AST, home entry, retained fonts, static cache and whitespace checks pass. The new test is admitted by Pages workflow path and execution gates.

Native closing stability was not established: the browser reported an abnormal exit during timing-window cleanup. The prior session was recovered using the browser's built-in recovery. No attribution to this parent-only change or the unchanged 3D runtime is established. The report does not claim coverage of browser shutdown stability, original private form state or nationwide first-access availability. Unrelated window content and screenshots are excluded from this public report.

## Published acceptance

Feature `d5136942` merged inspected data-only updates and was published as `0d7831946584aa226fc9470f0a78c6d90d3e2a99`. Pages run `48179849252`, deploy job `147879723403`, passed all checks, feed generation, artifact and deployment steps. Six public HTML entries, static worker, runtime manifest and all four runtime files match complete normalized local hashes (12 files). The public app is `e24d7522615e`; no local diagnostic scripts are present.

Public Hardware starts with zero instrument iframes. Keyboard intent inserts the original hidden frame with zero width/height and the unchanged instrument URL. Actual selection reaches ready/full quality, loaded branding and prepared terrain. Mission subsequently reaches ready quality with its hero profile; Network reaches ready with the precompiled Earth. The captured warning/error log for this acceptance visit is empty. These are functional acceptance results, not public-origin latency or FPS benchmarks. Temporary tabs and the loopback server are closed; no CPU/network override remains.
