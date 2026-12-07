# Preserve verified bytes across frontend updates

Baseline `f9987665`, unchanged app `7a5d84e085e9`, Field `bb7184872b1b`, terrain worker `7449ce4cef42`, Earth `f6d45b907dcb`. Candidate static worker `d568d1fe123c6134cd7e`. No entry, CSS, model, image or application runtime changes.

## Previous retirement gap

When a newly displayed entry is confirmed to differ from the active release, the existing policy deletes the active cache name so new HTML cannot use old cached styles/frames. This removes that release from the later installer's normal revision-key reuse scan. A preceding cache or native HTTP cache may still supply matching bytes, but neither is guaranteed to remain available.

The candidate preserves the required routing invalidation. It first removes the active name, then starts an optional bounded background copy from the already-held Cache handle to a `:retired` alias. Only the original configured static revision keys are copied, with two concurrent readers. Normal requests never consult this alias. A later installer can reuse an entry only through its existing complete URL/revision key; changed CSS, images or scripts therefore still require their new bytes. No observations, uploads or unknown entries are copied.

This uses CacheStorage's name-to-cache mapping and a retained Cache reference; the relevant mapping behavior is defined in the [Service Worker specification](https://w3c.github.io/ServiceWorker/spec/service_worker/#cache-storage-delete). Native controls below verify that the held Cache still supplies bytes after its name has been removed. `FetchEvent.waitUntil` retains the background task; the selected HTML does not await copying. Storage errors are optional and preserve the original network fallback. No new navigation timeout or foreground resource wait is introduced.

Activation groups ordinary/retired aliases as one release. It keeps the current release and at most the preceding release's pair, deletes its own obsolete alias on rollback, and leaves other scope/application caches untouched. Steady state can contain three physical caches instead of two; this trades bounded extra storage for future install reuse. A retirement copy also has transient storage/I/O cost and can fail under quota pressure. Existing integrity/revalidation and live-data rules remain unchanged.

## Verification

Six additional tests cover unchanged revision reuse; changed-style delivery before installation; changed-image download; HTML completing while retirement writes are deliberately stalled; quota failure; late-copy behavior; bounded generations and rollback aliases; and deliberate foreign observation entries never being copied. Existing late-response, failed revalidation, integrity, scope, timer and navigation controls continue to pass. Full local suite: **428 passing tests**.

`scripts/serve-cache-retirement-probe.cjs` and its fixture provide isolated native CacheStorage and real install/activate/fetch-worker controls. Open a fresh `before...`/`after...` prefix; add `?real=1` for the real worker lifecycle. Prefixes containing `available` keep the test asset available after the update; other prefixes intentionally return 503 for it. Every response has no-store so the browser HTTP cache cannot supply the repeated test download. The fixture is not imported by the site.

The release changes HTML and CSS bytes and retains the same 2,097,152-byte asset. In all cohorts, the old active cache name was removed and normal routing immediately returned the new CSS. With the asset unavailable after the update:

| Real worker cohort | New install | Asset retries | Result |
| --- | --- | ---: | --- |
| Original policy | Failed | 2 | Neither the old active name nor matching bytes remained available |
| Candidate | Succeeded | 0 | Complete matching asset read from the retired revision |

With normal asset availability:

| Real worker cohort | New install | Repeated asset requests | Asset bytes downloaded again |
| --- | --- | ---: | ---: |
| Original policy | Succeeded | 1 | 2,097,152 |
| Candidate | Succeeded | 0 | 0 |

Both successful installs returned the full asset and new CSS. Additional direct native-Cache controls confirmed the same retained-handle behavior after deletion. The initial start-copy-before-delete variant added unnecessary metadata ordering and was replaced by delete-first/background-copy. Selected-response times varied across small local samples; no page-load speedup is claimed from them. The stalled-write test proves the no-await contract more directly than those timings.

A separate fresh-scope test installed the actual generated 23-resource worker through the ordinary site's registration. With HTTP cache disabled and page network emulated offline, Network loaded its precompiled Earth and Mission reached full quality with prepared terrain/ready branding. This is functional presentation acceptance, not a migration bandwidth measurement or offline live-data promise. All app/model runtime hashes remained unchanged. Temporary tabs were closed, overrides reset and both local servers stopped.

The benefit applies to a later frontend release after this policy is active and a matching verified file was previously cached. This rollout itself changes only the worker policy, so existing clients must first receive the normal delayed worker update. It does not accelerate uncached first access or make an unreachable origin reachable. The [domestic first-origin boundary](domestic-access-audit-20261206.md) remains unchanged; no hosting/domain/proxy/VPN setting changed.

## Published acceptance

Feature `f956af03` merged current observations and was published as `a533769b388c37686d67f83fc619e8289e497ec8`. Pages run `47783785700`, job `146508862176`, completed every verification, artifact and deployment step successfully. The first head-status lookup was empty before the run became visible and a later read failed transiently; the same head was subsequently verified without restarting deployment.

Public generated worker and policy source matched complete normalized local hashes. The canonical entry and all four unchanged application/model runtime files also matched. Repository comparison against the baseline confirmed entries, runtime manifest and scene sources were unchanged. Live browser reported the existing cache-ready state, ready precompiled Earth, ready/full-quality Mission with prepared terrain, current observations and normal return navigation. A previously observed source-less MutationObserver diagnostic appeared; no clean-console claim or site attribution is inferred. Raw-CDP cache-name enumeration was unsupported and was not retried, so no public cache-version enumeration or live production migration is claimed. The real controlled worker migration above provides the feature evidence; this smoke check verifies unchanged presentation. The temporary public tab was closed.
