# Patch completed view drafts without a second parse

Baseline `9b86da00`. App `a714e48ab3e3` becomes `f320134ea367` (+364 raw / +75 gzip bytes). Field `bb7184872b1b`, terrain `7449ce4cef42`, Earth `f6d45b907dcb`, all images, CSS, text, quality settings and scene documents remain unchanged. Candidate static worker `13335931653231a3f3a7`: 23 resources, 7,771,456 bytes.

The application already creates and finishes a detached DOM draft before each view update. It previously serialized that draft with innerHTML, then parsed the same contents into a template inside ExpeditionView.render. The new renderDraft entry passes that completed same-document element directly to the existing patcher. The original string render API remains available unchanged. The draft remains detached and unconsumed; new nodes are still cloned, and compatible live nodes are still patched in place. Data requests, route suspension, iframe readiness/reuse, chart preservation and error behavior are unchanged.

## Verification and limits

Three added tests cover both real scene-bridge reuse paths and their unavailable/rejected replacement behavior, retained canvas identity, cloning without a second parser or consumption of the draft, and rejection of foreign/self/text drafts before mutation. Existing string-render tests remain active. All **437 local tests pass**. Terrain-source, runtime AST/bundles, home-entry, legacy-font, cache-generation and whitespace checks pass.

The optional loopback `draftAudit=compare` fixture compares every draft's full child structure against the old serialize-and-template-parse result before patching. All **24 comparisons matched**, covering nine views in Chinese and English, data arrival, hardware photo changes and the hardware concept scene. It is not imported by production. Field reached ready/full-quality with branding and both scenes retained working navigation. CPU throttling was reset; tabs closed and probe stopped.

An isolated no-change update benchmark on clones of the real Network DOM made 40 updates per batch. Both methods use the same production patcher; the old path includes serialization and template parsing. Native samples, in alternating order:

| Method | Batch totals (ms) | Iterations per batch |
| --- | --- | ---: |
| Direct draft | 21.6, 21.2, 19.1 | 40 |
| String render | 42.1, 42.1, 36.6 | 40 |

This is about 0.49 ms less work per repeated update in that isolated sample, not a claim that the site loads twice as fast. CPU-throttled first batches had JIT/scheduling outliers: Network draft 51.1/21.4/23.2 vs string 41.2/43.8/50.2 ms; Mission draft 70.6/27.4/28.5 vs string 44.7/41.2/54.5 ms. No general weak-device percentage is inferred.

A separate real Network → Mission → Network loop without the benchmark observed Mission ready at original 738.1 vs candidate 759.0 ms after the click, and Network return at 20.2 vs 18.9 ms. These single loopback samples show no stable whole-load improvement. Native first Network patch was 6.0 vs 6.2 ms; later Network patches 1.0/0.7 vs 1.1/0.4 ms. The accepted benefit is avoiding demonstrably redundant processing during refresh/switching while preserving the exact drafts, not solving the remaining image-transfer or 3D-initialization cost.

The candidate visit again logged the previously seen source-less MutationObserver.observe non-Node error. It is not attributed to production code without a source. No empty-console claim is made. Domestic first-origin reachability remains bounded by the current overseas host; this change introduces no mirror, domestic infrastructure or access guarantee.

## Published acceptance

Feature `de880688` merged current main and was published as `6e3c74669d9320308b45d3a6bfef621f98133382`. Pages run `47801520912`, job `146568522806`, completed all checks, feed generation, artifact and deployment steps successfully. An initial public API TLS read retried successfully without changing or restarting the deployment. The public index, network and canonical entries, static worker and all four runtime files match their complete normalized local hashes.

The live canonical page loaded app `f320134ea367`, ready precompiled Network and ready/full-quality Mission with prepared terrain, ready branding and the unchanged balanced profile. The environment chart and its full-history range worked with the original time/temperature axis description. Returning to Network retained the exact `1054.3` ms Earth first-draw marker. No diagnostic benchmark button was present in production; the captured error/warning log for this public visit was empty. These are functional acceptance markers, not an improved public latency benchmark. The temporary QA tab was closed; the loopback server and all command sessions were already stopped.
