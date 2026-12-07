# Reuse a completed native bitmap proof within one application page

Baseline `a8cc890e`. Candidate app `64916ccb8809`, Field `bc31145f80ad`, Earth `6b49522af9f0`, worker `4d87d3877d2b00896d12`. Both frame revisions and the raw observatory texture-helper revision advance to `20261207o`.

## Selected behavior and ownership

The original helper verifies PNG decoding and both `none`/`flipY` orientations using an opaque red/blue 1 x 2 image. It previously repeated that check in every newly constructed scene iframe. The first scene still performs exactly that original check, with its original encoding, expected pixels, timeout, cleanup and loader fallback.

Only a completed positive proof can be reused by another eligible scene under the same application parent. The parent must be same-origin and expose the existing application view API; the API string must identify the named browser-native `createImageBitmap` function, and its complete signature and probe version must match. Standalone, unrelated, foreign, wrapped/unknown-native and negative/pending cases retain local verification. Original pinned-runtime, WebGL2, desktop, visibility and custom-loader guards run before proof lookup. Actual image failures still follow the original bounded fallback.

The parent holds only a primitive proof-key string for this page's lifetime. It holds no child object, decoded bitmap, canvas, promise or callback, avoiding retention of an abandoned child realm. No local/session storage, cookie, network request, message handler or renderer is added. Reloading the application verifies again. Images, samplers, flip flags, materials, geometry, rendering budgets, motion and UI remain unchanged.

Seven added tests cover successful same-parent reuse; failed checks and changed signatures; standalone/foreign/unrelated/nonnative callers; inaccessible proof storage; cached-path image failure recovery; anonymous wrappers/old proof versions; and original runtime/GL1/mobile/visibility/custom-loader exclusions even when a valid proof exists. Full suite: **397 passing tests**. Existing real-orientation, timeout, late bitmap closure, disposal, native recovery and reflection-paint tests remain in force.

## Browser switching measurements

Foreground Chromium, CPU 4x, reduced motion, native HTTP cache warm, no scene worker. Begin in one ready scene, let the existing background preload finish, and use the actual navigation link to construct the other scene. The end is the mapped render completion, including original ready branding for Mission. Root/child timestamps are aligned; no periodically sampled ready timestamp is used as the end.

| Direction | Before draw from click (ms) | Candidate draw from click (ms) | Median change |
| --- | --- | --- | --- |
| Mission to Network | 520.4, 497.6, 486.2 | 457.0, 454.7, 455.0 | 497.6 to 455.0 ms |
| Network to Mission | 789.9, 807.1, 793.6 | 785.3, 764.7, 775.2 | 793.6 to 775.2 ms |

Every visit performed one original encode/probe in its first scene. Each reference performed another in its second scene; each candidate second scene performed zero. The final candidate uses a primitive key, with an additional named-native guard checked separately in the browser. These small local samples support avoiding repeated preparation; they do not establish a cold first-visit speedup, all-hardware FPS result or domestic-carrier timing.

The loopback fixture can trace only probe encodes without wrapping `createImageBitmap`, so measurement does not invalidate the native guard. Its optional shared-asset mode now maps root preloads/styles and child assets to the same local asset URLs, while preserving distinct before/after frame documents. No diagnostic code is imported by production.

## Output and fallback

On the measured WebGL2 browser, before/after first and second scenes matched raw RGBA in both navigation directions:

- Mission, 1874 x 1066: `9397871db9e87d1a93c2d6c4c4b95a29fdd6ed4e54214d10c97e43fd6cfa3283`
- Network, 1713 x 790: `070bca6e5ff52246a84b222f6270e7801cb5a2c69d5e55e70a69de4d7b04bd8d`

The shared-path scene still used ImageBitmap sources. Forcing both snow WebPs to HTTP 503 retained original PNG recovery: both versions reached full quality and the same Mission hash, with the candidate performing zero second-scene probes. Native context loss/restoration after reuse returned that same Mission hash. The final named-native/primitive-key version separately reached full quality, zero repeated encodes and the identical Mission hash.

WebGL1 never enters this sharing path. Its Network hash matched the value above. Field controls exhibited a baseline variation: reference runs produced both `a5268d57aa5bc9f984af18cec4a45fd13638b6eaf4d6235477a03f27b353a0bb` and `2c05f66f80e3e415245a4e746f02ef310e94ea044fcee01dbabbdc3ec7dead4c` with matching camera/projection, while repeat candidate/reference controls both produced the latter. Repainting retained each image. This variation also occurs between original-runtime controls; it is not claimed fixed or attributed to the new GL2-only path. No universal stable GL1 pixel hash is asserted. The original native-loader branch is unchanged and separately tested with a positive parent proof present.

Browser emulation overrides were reset and temporary QA tabs closed. Intentional WebP failures are test conditions; no clean-console claim is inferred from that failure fixture.

## Rejected encoded-probe experiments

The original canvas encoder took about 221-489 ms in initial throttled cached Field samples, overlapping construction. A valid 74-byte static PNG with exactly the same pixels was tested in place of the native 93-byte canvas output. Neither deferred nor immediate decode-start variants established a stable end-to-end gain: cached Field/Earth samples overlapped and some candidates were slower. Those static PNG/Blob changes were fully restored. The released first-scene probe remains the original ImageData/canvas/toBlob path; only a prior positive result can avoid repetition.

No server, domain, alternate host, proxy/VPN setting, visible copy or observation policy changed. First-origin domestic limits remain documented in the [access audit](domestic-access-audit-20261206.md).

## Published acceptance

Feature `924dd95b` merged current observations and was published as `e410880efc8521635eb1a6f0dc8f4c5b0eb424c7`. Pages run `47739845243`, job `146368293929`, completed every verification, feed, artifact and deployment step successfully. Public app, Field and Earth responses matched their complete manifest SHA-256; entry, both frame documents and worker matched local normalized release content.

Live Chromium loaded all three current runtime hashes, reached ready Network and ready/full-quality Mission with ready branding and modern-context eligibility, then returned to ready Network. Captured public-page errors were empty. All local probe processes stopped, browser emulation overrides were reset and temporary QA tabs closed. No diagnostic code or shared test-asset rewrite is present in production.
