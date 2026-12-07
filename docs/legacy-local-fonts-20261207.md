# Same-origin font delivery for the retained compatibility home

Baseline `1063b33f`. Modern app `cf4477289365`, Field `3e6b4b6d3e5f`, Earth `d0829cf13d15` and worker `f4a749b0bf4067cf5f2e` are unchanged. This work affects only `index-legacy.html`'s font-delivery block and its new pinned font package, not the modern homepage or its 3D loading paths.

## Original dependency and preservation

The retained home still preconnected to fonts.googleapis.com/fonts.gstatic.com and requested five Google Fonts families. Its stylesheet uses 781 faces/subsets. Current Google responses were captured for the original complete family/weight query with desktop Chrome 120 and Chrome 58 user agents. The face definitions match exactly after removing resource URLs, while resource variants differ. Both sets are retained so static-font clients do not silently receive variable-font-only bytes.

The original unmodified WOFF2 files now resolve on the site's own origin. The package contains 983 unique provider URLs/files totaling 33,527,320 bytes; clients request only applicable subsets, not this complete repository payload. A small isolated ES5 selector loads one local stylesheet according to the existing font-variation feature query, retaining the original print-media asynchronous activation. Missing/throwing feature queries choose static compatibility faces. The original no-script option remains as a local conditional stylesheet.

Every family, weight, style, display mode and Unicode range remains byte-identical after reversing URL substitutions. No glyphs, font names, font binaries, local LXGW files, fallback stacks, page layout/copy, original library fallback, language handler or entrance policy were changed. Restoring only this font-delivery block reproduces the complete original legacy HTML SHA-256 `0e1a45edd21e420be8b872117b31dc5eafea8e12c5beb843a2dd99108818afd7`.

Both source CSS snapshots, original URLs, source hashes, per-font hashes/lengths/families, five original OFL copies and font-binary copyright notices are retained. The unmodified fonts' licenses come from the Google Fonts repository: [Noto Sans SC](https://github.com/google/fonts/blob/main/ofl/notosanssc/OFL.txt), [Noto Serif SC](https://github.com/google/fonts/blob/main/ofl/notoserifsc/OFL.txt), [Ma Shan Zheng](https://github.com/google/fonts/blob/main/ofl/mashanzheng/OFL.txt), [Zhi Mang Xing](https://github.com/google/fonts/blob/main/ofl/zhimangxing/OFL.txt), [Liu Jian Mao Cao](https://github.com/google/fonts/blob/main/ofl/liujianmaocao/OFL.txt). No font conversion/subsetting is performed by this change.

## Verification

`node scripts/build-legacy-home-fonts.cjs --check` validates every WOFF2 header/length/hash, source snapshots, generated stylesheets, license text and copyright notices without network access. `--input` imports a fully downloaded source set, checking destination names/origins before copying. WOFF2 is marked binary for Windows/Linux parity. Three new tests cover the exact page restoration, unchanged face definitions/local paths, and ES5 selector behavior, including absent/throwing support APIs and original media activation. CI includes the checker/tests. Full local suite: **406 passing tests**; all modern runtime/home/worker checks still reproduce the published hashes.

The first download pass had 36 certificate-revocation-provider offline errors. A bounded retry of the missing files succeeded with normal TLS/revocation checking intact. No certificate validation, proxy or other network setting was weakened. The successful import validates all 983 files; no failed/partial payload is shipped.

## Rendered controls

The loopback-only probe serves the captured original provider CSS/binary bytes as a healthy reference, or the candidate's real font selector. A same-origin CSP blocks actual external styles/fonts. The audit renders the page's visible text into a nonvisual canvas using its actual computed font/style/weight/size/spacing, and records glyph pixels plus element width/height. It can explicitly load fallback faces, so its font count/transfer is not a normal-entry bandwidth benchmark. No diagnostic canvas is shown in the site or imported by production.

| Viewport / mode | English text RGBA SHA-256 | Chinese text RGBA SHA-256 |
| --- | --- | --- |
| Wide, variable or static reference/candidate | `5b7417510fe578e12552a78e8a312b6c33606f9d995da14eaf562091d08d20dc` | `00bc8833ad5611f53b68e5e4b18db7ffc367e7f983bc485c3468d7d0cdabb830` |
| 640 x 900 desktop, variable reference/candidate | `68b52c30bec4eeb7476ca06aba1317892427daeee21cf015dc8b79b5c581d3f4` | `1fab4914290b9c0946dbe8d0a009bedc1555f3eb55e242f8dae47c73f3fe3c7d` |
| 640 x 900 desktop, forced static reference/candidate | `599159cf602d9e704f0b76a5138c020bff1bfadd2a672495d1fd418446e9706d` | `1fab4914290b9c0946dbe8d0a009bedc1555f3eb55e242f8dae47c73f3fe3c7d` |

All paired text entries had equal family, weight, size, spacing, width and height. The wide design system overrides the retained heading with system fonts, so the narrow check is necessary: narrow English actually uses Noto Sans SC/Noto Serif SC. Static/variable reference glyph metrics differ slightly from one another, and the candidate preserves each respective provider set rather than forcing a common replacement. Static selection was simulated in the current browser; it is not a physical Chrome 58 test.

With the original Google stylesheet genuinely CSP-blocked, narrow English instead rendered hash `0e57675fd97395608e44e6fbf8e637654ce7ec25b9f80db8c36debe0749a14ce` with no loaded Noto faces. The candidate still rendered the healthy variable reference hash and loaded its local Noto faces under the same policy. This demonstrates removal of the font-provider dependency; it is not a nationwide source-origin access test.

No normal-load time or 3D FPS improvement is claimed. The local active CSS is 815,122 raw / about 259 KB gzip, compared with captured modern provider CSS 885,325 raw / about 250 KB gzip at the same local compressor setting; the benefit is same-origin access, not compressed-byte reduction. Only one active CSS variant is requested. The combined no-script stylesheet is not downloaded by normal JavaScript-enabled visits. Browser device/media overrides were reset and temporary tabs closed.

The retained emergency jsDelivr library fallback and original external map tiles remain explicit separate boundaries. No domestic node, domain or alternate host was activated. Initial site reachability remains bounded by the [domestic-access audit](domestic-access-audit-20261206.md).

## Published acceptance

Feature `91d36a1b9068e73ead66871a62a5914e67a5a9a4` was published with follow-up `1fd82cdfcf36d4bed64982b5a6f2bcf3329df6ee`, which preserves upstream OFL whitespace through a narrowly scoped vendor-license Git attribute. The original license bytes remain unchanged. The follow-up's Pages run was cancelled by the newer observation update, not retried. Descendant `0864bcea5be173dd49e9a471ccdfbec77cdcee6f` deployed successfully in Pages run `47756799071`, job `146421997965`; every verification, artifact and deployment step succeeded.

Public HTTP checks matched the local legacy entry, both active CSS variants and package manifest (normalizing text line endings), plus the full binary SHA-256 of ten sampled WOFF2 files, two from each family. In the live 640 x 900 desktop window, the real selector requested the same-origin `modern.css` and activated `media=all`. Actual English/Chinese language buttons remained functional. Loaded English heading widths matched the healthy local reference: 228.45834350585935 and 405.8020935058594 CSS pixels, using the unchanged Noto families/weights; Chinese retained the LXGW stack.

The live modern Mission page reached its visible scene state and showed current observations. Navigating through the actual Network link and back preserved the existing frame URLs (`v=20261207q`), headers, chart and station data. The app still loaded `app.cf4477289365.js`. This is a navigation smoke check, not a new FPS benchmark or rendered-model pixel comparison. One source-less MutationObserver diagnostic also seen in earlier browser controls remained recorded; this check does not establish its origin or claim an empty browser console.

The loopback probe process was stopped, temporary viewport overrides reset and QA tabs closed. No production diagnostics, data changes, mobile/APK changes or alternate hosting settings were introduced.
