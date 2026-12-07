# Attribution of the recurring source-less observer diagnostic

Read-only compatibility investigation at frontend `0b732b39`. The four browser/worker bundles remain unchanged; no application observer, DOM target, layout, image/model, network route, credential, browser security setting or user flow was modified.

The recurring message was: `MutationObserver.observe` received a first argument that was not a Node. Previous release acceptances recorded it without attributing it to the site because its console entry had no source URL. This investigation captured the actual browser execution context rather than adding guards or removing observers speculatively.

## Method and evidence

The local control server served a static document and a static same-origin iframe with no application scripts or observer code. Both controls had no observed error. This negative control alone does not identify the site error's source.

Using the documented browser CDP capability, Runtime.enable was enabled before navigating to the actual public Network entry. Runtime.executionContextCreated metadata was joined with Runtime.exceptionThrown by context ID. One matching exception was captured at **2026-12-07 14:04:44.942 UTC**:

- execution world name: **Electron Isolated Context**;
- `auxData.isDefault`: **false**;
- `auxData.type`: **isolated**;
- origin: the same public GitHub host as the page;
- anonymous top frame: zero-based line 114, column 63108;
- final stack frame: **onMicrotask**, `node:electron/js2c/sandbox_bundle`, zero-based line 1, column 76772.

The shared origin alone is not evidence that a default website script threw. Electron documents [context isolation](https://www.electronjs.org/docs/latest/tutorial/context-isolation) as separating the preload context from website JavaScript. This particular exception was emitted in the browser's isolated Electron world, not the site's default execution world. No isolated-world script source, internal implementation or authentication material was inspected.

Network had ready observation state and a ready Earth frame. Switching to Mission reached ready/full quality with loaded branding. The subsequent recorded event batch contained no exceptions, including none in a default world; no further event page was reported. This bounds the observation to the captured navigation/interaction period. It is not proof that every historical or future observer diagnostic has the same source, that the entire console was empty, or that all browsers are error-free.

## Result and reproduction

No website observer fix is justified by this capture. The modern action-decoration observer receives elements collected from the site DOM; the separate legacy shell observer watches its document element. Both are retained. Masking MutationObserver errors globally or removing the existing label/decoration repair behavior would hide a diagnostic and risk functionality.

The small [evidence record](diagnostics/observer-attribution-20261207.json) retains only the relevant context/stack metadata and outcome flags, not ephemeral context identifiers or private script text. The loopback controls are reproducible with `node scripts/serve-observer-attribution-probe.cjs` and `/blank.html` or `/frames.html`. The server binds only 127.0.0.1, serves two fixed pages, adds no runtime dependency and is not loaded by the website.

Runtime.disable was called after capture; the temporary tab was closed and the control server stopped. No takeover or probe task remains pending. This compatibility finding does not claim a loading-speed improvement or change the existing overseas first-origin/alternate-entry limitations.
