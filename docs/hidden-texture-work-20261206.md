# Optional field uploads after switching away

The earlier ready-image optimization omitted scene visibility. The field's RAF
gate stopped drawing after a route switch, but its three texture-load callbacks
still called `renderer.initTexture()` while the route was hidden. In a loopback
run with 120 ms latency, 1,250,000 bytes/s download and 4× CPU throttling, the
recorded callbacks were:

| Image | runtimeActive | document visible | Call wall time (ms) |
| --- | --- | --- | ---: |
| Panorama | false | true | 140.3 |
| Crust | false | true | 141.4 |
| Wind-carved snow | false | true | 149.8 |

The combined 431.5 ms is measured wall time inside those preparation calls,
including CPU/driver work, not a native GPU-timer measurement or a whole-route
speedup. The baseline remained hidden longer for inspection; its eventual
absolute firstDrawMs is not compared with the candidate's navigation timing.

## Change

`PolarEnvironment.create` accepts an optional `canPreupload` predicate. It is
evaluated inside the existing optional-work try/catch. A false result skips only
`initTexture`, retaining the original ready image, texture version, material
references, sampler settings and resource-ready callbacks. Ordinary rendering
initializes any still-unuploaded map when the scene returns; no retry queue or
additional image request is introduced. Predicate failure follows the existing
normal-render retry path rather than stranding resource readiness.

The scene predicate requires initialization and the existing page/context/parent
visibility gate. For a same-origin embedding iframe it also checks positive
width/height and vertical viewport intersection. This closes the delay between
the parent's route change and delivery of its visibility message. Layout is
read only for optional image preparation, never in the regular RAF gate. Opacity
is deliberately ignored: the initial mission is transparent until its complete
first draw. Standalone pages retain their foreground eligibility.

## Verification

- In the candidate interrupted-load run, the optional-upload trace stayed empty
  after switching to network. Returning to mission still reached ready
  environment, brand and full quality, with balanced quality and 39 model draws.
  The source maps were retained and uploaded by ordinary rendering as needed.
- A foreground embedded run still recorded three optional uploads. Standalone
  WebGL 2 also retained three, and WebGL 1 retained zero as before.
- Fixed-pose raw RGBA captures at 1885×1060 matched before/after on both measured
  APIs. WebGL 2 SHA-256 was
  `72d0250aa3d7a19b5df547e3a0d8ead902041a653bc4a39ddf4627ff40e653d1`;
  WebGL 1 was
  `ed7262116006de75693d1a37696de59b4207f94776edc32c1f1154dda966d9ac`.
  These comparisons cover this browser/GPU and fixed pose, not every driver.
- All 235 tests pass, including false and changing predicates, exceptions,
  original PNG recovery, stale callbacks, initialization/context gates,
  stale-message geometry checks, standalone behavior and bounded layout reads.
- Browser acceptance also covered hardware 3D, above view, photograph/3D
  hide-and-restore, network and returning to the already-ready mission.

The local probe's `uploadAudit=1` mode records optional API calls and their
then-current activity state. For a rapid-switch case, it can be supplied on the
initial app URL; the field records its trace before the parent URL changes.
Return through the UI to inspect the retained trace. This avoids trying to
query an invisible iframe through the browser automation API.

## Scope and tradeoff

A field never rendered before being hidden now performs its still-needed GPU
setup on first return. This prioritizes the view currently being presented;
it is not a claim that total texture work disappears if the visitor returns.
Already-rendered scenes retain their existing GPU resources and resume normally.

The change gates only ordinary image-ready optional uploads. Immediate PMREM
rebuilding on context restoration, Earth startup compilation and hidden fallback
geography painting are separate paths requiring their own measured audits.
This report does not claim that every hidden GPU/CPU operation has been removed.
No UI, model, geometry, texture bytes, visual settings or render budgets changed.

## Release acceptance

Feature commit `5b882603` was merged/pushed as
`c8ec604eb044fdf4c2b96331c3cc31e5d01b7714`. Run `47651622492` passed validation,
feed generation, artifact upload and visibility checks; the Pages deployment
step returned the platform's generic "try again later" failure. A newer
observation-data commit `61a6c3f393e4ebf13ca40dc960476e3e221102a3`, containing the
same fix, succeeded in run `47651958772`. The older failed run was not rerun over
the newer data release.

Public entry checks verified app `3df59a27ba01`, field `6234728ed0a7`, unchanged
Earth `80768ba71f35` and worker `921e3a7de51a8cceea15`. Live browser acceptance
verified the exact field bundle with ready quality, network ready and mission
restoration, with no captured console errors. Current observations displayed
16,570 records and a 20:50 latest timestamp. Temporary CPU/network/media
overrides were cleared, and this turn's loopback probe server was stopped.
