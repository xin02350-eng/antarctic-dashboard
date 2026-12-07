# Smaller entry HTML with the same inline programs

Baseline `91b799d0`. App `ae128a0c04d5`, Field `6bd0413a4808`, terrain `ff8b5ecab457` and Earth `1b4ad073c19d` remain byte-identical. No UI markup, CSS, image, model, shader, camera, renderer budget, data path, user control or browser runtime bundle changes. Static worker `6e1a762e7dc8e0a2dacd`: 23 resources, 7,779,068 normalized bytes.

## Delivery and source ownership

The head still executes the same three inline programs, in the same order: terrainPreparation, scenePreload and appRecovery. The existing terrain source remains js/terrain-preparation.js; readable preload/recovery bodies now live in js/scene-preload.js and js/app-recovery.js. They are build inputs, not new fetched scripts. Marked runtime placeholders are resolved from the current bundle manifest before printing.

The pinned Terser printer removes ordinary comments and whitespace with **compress:false and mangle:false**. Every resolved source and delivered output must have equal parsed syntax fingerprints, using the existing __proto__-aware property normalization. Classic app recovery is additionally parsed as ES5 before and after printing. Closing-script delimiters are rejected; surrounding script/security attributes and all markup are preserved. The manifest records source, resolved and output hashes/bytes. Readable-source changes invalidate --check, and generation remains idempotent. --no-minify retains its existing explicit debug behavior.

Independent comparison with the original Git HTML confirms equal syntax fingerprints for all nine script instances (three heads × three programs). Replacing only those three bodies with empty bodies leaves before/after HTML identical after line-ending normalization. Other head scripts, including the original home/network compatibility entry, are unchanged. Recovery source for standalone 3D frame documents remains on its prior delivery path.

## Bytes

UTF-8/LF HTML and Node gzip level9, same build environment:

| Entry | Before raw bytes | After raw bytes | Before gzip | After gzip |
| --- | ---: | ---: | ---: | ---: |
| expedition.html | 11936 | 10211 | 4728 | 4125 |
| index.html | 12506 | 10781 | 4886 | 4330 |
| network.html | 12576 | 10851 | 4906 | 4354 |

This removes 1,725 raw bytes per entry and approximately 11–13% of its gzip transfer in this environment. It is not an 11–13% reduction in full-site or complete 3D load time; original textures remain much larger. GitHub's compression settings may produce different wire lengths. The prior probe's partial/error responses motivated checking the entry payload, but this change does not prove those same paths would now succeed, nor repair an unreachable first origin.

## Verification

Four new tests cover original resolved syntax and metadata hashes, ES5 compatibility, no new source-script request, output-size budgets, idempotence/source-staleness checks, surrounding markup/nonce preservation and rejection of unsafe delimiters or modern classic-source syntax. The existing terrain string-format equality check now verifies exact parsed syntax instead; its actual preload order and shared-data tests remain. The test's initial expected error wording was corrected to assert the actual SyntaxError type. Full suite: **455 passing tests**. Runtime AST/bundles, terrain source, home entry, legacy fonts, static cache and whitespace checks pass.

Real loopback browser opened the generated home and reached full-quality Field with branding, then ready buffered/precompiled Network. The direct fast Field startup used the existing native geometry fallback; a separate Network → Field path consumed prepared geometry and reached full quality, demonstrating unchanged nonblocking optional behavior. Station A02 and English/Chinese switching remained functional and A01 was restored. No readable source file became an external head script.

A separate server failed the first app bundle request once. The compact classic controller waited for its existing DOM/client conditions, inserted exactly one dmsAppRuntimeRetry with the original hash and dms-app-retry=1, and recovered to ready Network. No failure was injected into production. Browser tools logged platform Statsig warnings during local use; they are not attributed to the site. The diagnostic kernel reset before the first tab creation (the failed call explicitly did not execute), then normal setup was retried.

Both loopback servers stopped and temporary tabs closed, with no browser override or takeover pending. No provider account, host/domain, mirror, certificate or network/proxy setting changed. Existing domestic first-origin limitations and the missing verified alternate public entry remain recorded in domestic-access-recheck-20261207.md.
