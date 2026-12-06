# Field reflection preparation after context restoration

Baseline: `b54c5a76`. The renderer's context-restored handler called
`environment.restore()` immediately, independently of the field's activity
gate. A real WEBGL_lose_context test recorded a second reflection generation
while the field iframe was hidden (`runtimeActive=false`, no displayed bounds),
with 32.7 ms wall time inside fromEquirectangular on this browser. This is not
a native GPU timer or a route-latency saving claim.

## Change and recovery contract

- No panorama means no synthetic reflection task; normal arrival/fallback still
  owns resource readiness.
- A restore request retains the existing target, maps, versions and resource
  states, marking reflection pending. With no eligibility predicate, legacy
  callers still rebuild synchronously. Eligible explicit callers also retain
  their synchronous behavior.
- Owned hidden or temporarily ineligible scenes defer and coalesce restoration.
  Predicate exceptions leave recovery pending rather than stranding the handler.
- The field frame checks live bounds only while environment work is pending.
  Once eligible, existing afterFrame preparation rebuilds before readiness and
  the actual draw. Ordinary animation performs no added layout reads. Missing
  measurement hints fall back to necessary rendering after normal gates pass.
- Actual reconstruction retains original disposal/failure handling. Failure
  clears pending work and preserves usable degraded lighting, without a busy
  frame retry. A later explicit restore may recover normally.

The existing context-restored handler calls restore before clearing contextLost;
therefore visible recovery through that handler now prepares on its next active
RAF. Old invalid render-target contents cannot reach a successful mapped draw
before the required reconstruction.

## Real browser evidence

The loopback probe adds test-only loss/restore buttons under `contextAudit=1`.
It caches the WEBGL_lose_context extension before loss and records reflection
generation through the existing public PMREM API. These controls/listeners are
never imported by production pages.

After initial rendering, the candidate was switched to network and its field
context was lost/restored twice. Reflection generation count remained one during
both hidden restores. Returning to mission generated one replacement (total
two), with displayed bounds and ready full quality. Initial materials and maps
were retained. The baseline generated immediately during its hidden restore.

Frozen-pose RGBA comparisons used reduced motion and 1885×1060 buffers. The
original and candidate cold captures matched for each API, as did their restored
captures:

| Context | Original and candidate cold SHA-256 | Original and candidate restored SHA-256 |
| --- | --- | --- |
| WebGL 2 | `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7` | `512900922e78457035b8b2189a917c9e294efe2c2d8eefa17c6bd8f33fc964b7` |
| WebGL 1 | `79fe9a8b30b92a2e60a988f0260b330d368ce1d926aa5faf6987cd47060b4702` | `79436e49591561aa656b6f9701a60ab0227c1d141c61e737ababe04d64f86b48` |

WebGL 1's original cold/restored difference is also present in the candidate;
this change does not claim to repair it. The comparisons are within this
browser/GPU session, not universal golden hashes across sessions or drivers.

All 274 tests pass. New cases cover repeated hidden restores, legacy/visible
callers, missing panorama, predicate errors, PMREM failure/retry, PNG and WebGL 1,
unchanged image requests/versions, actual-frame preparation ordering, zero layout
reads without pending work and stale visibility-message bounds.

Preparation moves to first eligible use; it is not eliminated if the visitor
returns. Context creation/reinitialization itself remains browser/driver work.
No model, geometry, texture bytes, lighting, camera, render budget, UI text or
data path changed. No screenshots were committed.

## Release acceptance

Feature `b5e54cf9` was pushed after its data merge as
`f274e112436898d49640cd501b2cb2bfc4ce58ce`; Pages run `47669994927` succeeded.
Public checks verified app `102eb0573f3a`, field `742cad19054f`, unchanged Earth
`e300447217bd` and worker `0f44160456caa9aaf75c`. Live acceptance confirmed
that field bundle at ready quality, network ready and mission restoration, with
no captured console errors and zero test-context buttons in the normal page.
Temporary media overrides were cleared and the current loopback server stopped.
