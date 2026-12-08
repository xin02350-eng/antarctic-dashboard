# Hosted terrain preparation diagnostics

Baseline `d586a7cdd1aed0c41472ad6d49859399196699a3`. Public worker `terrain.ff8b5ecab457.js` returned 200/application-javascript and matched all 5235 local bytes (SHA-256 `ff8b5ecab457533a84ada4f136589dbdf0cc057313228be159c2ec99ad8c741b`). Root request tracing observed its script request at VeryLow priority, but the available browser protocol did not expose its response/termination and does not support Target.setAutoAttach. Neither network starvation nor a runtime failure is established by that observation alone.

Add invisible root data attributes for diagnosis: `terrainPreparation` tracks loading/partial/ready/error/timeout/invalid/skipped/url; `terrainPreparationRead` records missing/signature/geometry/height-only lookup results. Error text is capped at 160 characters. Metadata writes are optional and cannot throw into preparation. This introduces no visible UI, app data upload or new request.

The original eligibility rules, 2000 ms lifetime, complete packet/geometry checks, exact signature comparison, synchronous read return values, cancellation and native fallback remain. All four executable app/field/terrain/Earth bundles are deeply equal to the baseline manifest. No renderer, model, material, image, budget or interaction code changes.

479 tests passed, including lifecycle/lookup reporting, timeouts/errors/invalid packets and readonly/missing diagnostic metadata. Existing pure-source/minified identity and complete terrain-buffer comparisons remain. Runtime, entry and static-cache verification pass.

Root gzip changes: expedition 4283->4490, index 4482->4687, network 4506->4711 bytes. The explicit entry cap changes 4550->4750 to cover this measured diagnostic cost, retaining 39 bytes above the largest entry. This is an observability tradeoff, not a loading-speed claim. Static worker version `25c2f9fbfbca4f0d3c34`; 23 unchanged presentation resources apart from the three generated entry documents.

Publication and hosted-cause verification pending. The original site remains the only entry; no server/domain purchase or backup access entry is introduced.
