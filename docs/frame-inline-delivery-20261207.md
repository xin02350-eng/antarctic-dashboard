# Smaller 3D frame documents with unchanged recovery

Baseline `972cdadf`. The existing inline compaction pipeline now also prints sceneRecovery from its unchanged readable js/scene-recovery.js source. All four runtime bundles remain identical: app `ae128a0c04d5`, Field `6bd0413a4808`, terrain `ff8b5ecab457`, Earth `1b4ad073c19d`. No frame URL, UI/CSS/model/image/shader, camera, renderer budget, data path or control changes. Static worker `4580993e91477dedf116`: 23 resources, 7,778,330 normalized bytes.

Terser still uses compress:false/mangle:false. Source and emitted recovery have the same syntax fingerprint, and both must parse as ES5. There is no new script request or dependency. Outside this one script body, both frame documents are identical to the original normalized HTML. Head-inline source tests now explicitly cover the three root documents and the two frame documents; the old frame source-format check is replaced by semantic syntax equality plus ES5 parsing and unchanged dependency order.

| UTF-8/LF entry | Before raw | After raw | Before gzip level9 | After gzip level9 |
| --- | ---: | ---: | ---: | ---: |
| field-frame.html | 7723 | 7354 | 3146 | 2989 |
| globe-frame.html | 7220 | 6851 | 3021 | 2869 |

This removes 369 raw bytes and about 5% of each small frame document's gzip body. It is not a 5% improvement in full 3D loading time. Before publication, actual GitHub gzip bodies were 3138 and 3007 bytes and matched the original committed documents. No claim is made that this repairs a blocked first connection or every provider timeout.

The full **455-test suite** passes. Runtime generation is idempotent; terrain source, root entry, legacy fonts, static cache and whitespace checks pass. Existing recovery tests retain one retry, library-before-runtime readiness, no replay of partially executed code, hidden/persisted ownership, original fallback strings and copied resource security attributes. The browser-source marker, geometry and shader programs remain unchanged.

Native loopback browser tests used the actual compact documents directly, avoiding parent preload requests masking a script failure. On one server, the first Three and corresponding runtime request each returned HTTP503. Both Field and Earth independently inserted one dmsThreeRuntimeRetry and one dmsSceneRuntimeRetry with the existing dms-scene-retry=1 key and reached full ready quality. On another server, both initial and retry requests failed; the frame reached unavailable, showed its existing fallback and disabled the original view controls with only the same bounded retry elements. No fault was injected into production.

Both local servers stopped and the temporary tab closed, with no emulation or takeover pending. The current overseas-host and alternate-entry limitations are unchanged; no server/domain, account, route, certificate or proxy/VPN setting was modified.
