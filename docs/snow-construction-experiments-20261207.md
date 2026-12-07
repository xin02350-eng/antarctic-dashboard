# Rejected additional snow construction experiments

Baseline `7fa6ee938fa9b75a72dba25b3f1ee1824f5bab2a`. Neither candidate is adopted. Production source, root/frame documents, manifest, all four runtime identities and static worker are restored to that baseline. Existing app `41cc4f6cf6b0`, Field `cf32dddf0ce1`, terrain `ff8b5ecab457`, Earth `1b4ad073c19d` and worker `c1401e58bd69f4278cdc` remain authoritative. No new website speedup or publication of an experimental runtime is claimed.

The two exact unapplied source patches, baseline and patch hashes are retained as JSON strings in [the experiment artifact](diagnostics/snow-construction-candidates-20261207.json). Extract a selected patch to a temporary file and apply only in an isolated checkout at the recorded baseline before reproducing. Generated candidate bundles remain untracked. The report, artifact and local-only probe are the only repository changes.

## Explicit normal accumulation

A pinned-r128 helper accumulated indexed face normals directly into native Float32 buffers, preserving triangle order, rounding per vertex addition, reciprocal-length normalization and BufferAttribute class/version. Other runtimes retained computeVertexNormals. The original rectangular/triangular/expanded full-attribute comparisons passed, including all normals and metadata. Node used equivalent VM factories with the same Math and Three, eight warmups and 32 alternating samples per side. Median original 9.14555 ms (8.4347-9.5409), candidate 9.00840 (8.1796-9.8349). The tiny overlapping difference does not justify another normal implementation and added delivery code. It was restored before browser work; no browser performance, framebuffer or publication evidence is claimed for it.

## Reused surface scratch vectors

The second candidate reused two factory-private vectors for surface sampling and replaced roof clone/lerp chains with copy/lerp on those scratch vectors. All actual output position, normal, UV, color and index bytes, constructors, usage/version and unsupported-revision paths passed the existing three geometry tests. Candidate Field `25b7438a2dbe` added 87 raw / 27 gzip bytes; it was never published. Equivalent warm Node VM sampling gave original median 8.8695 ms versus candidate 8.9745, with overlapping ranges. Fewer source-level constructor calls alone are not evidence of lower actual heap pressure: an optimizing engine can eliminate transient allocations.

Native scene runs used CPU4, reduced motion, a shared loopback HTTP asset base, fresh parent/iframe navigation, no installed worker, and one warmup per side. Both always used native terrain and balanced quality. The real factory wrapper, not tool wait duration, measures snow work:

| Visit | Snow construction ms | Root to full quality ms |
| --- | ---: | ---: |
| Before 19101 | 25.0 | 1150.1 |
| After 19102 | 18.9 | 1120.2 |
| After 19202 | 22.2 | 1075.2 |
| Before 19201 | 24.9 | 1051.5 |
| Before 19301 | 27.3 | 1211.2 |
| After 19302 | 31.6 | 1309.1 |

Snow median 25.0 versus 22.2 ms, with a slower candidate outlier; full-presentation medians are 1150.1 versus 1120.2, with substantially overlapping samples. These alone do not establish a stable scene-load benefit.

The new [local native-browser probe](../scripts/serve-snow-construction-probe.cjs) compares both actual factories within one browser document, sharing the pinned Three and ordinary native Math. It creates real project models outside the timed region, removes each deposit after its timed construction and warms each factory eight times. Every batch measures 32 alternating samples per side; there is no WebGL renderer, source replacement in production, private-app evaluation or mocked geometry arithmetic.

| Native batch | Original median ms | Candidate median ms |
| --- | ---: | ---: |
| CPU1 batch 1 | 1.90 | 1.90 |
| CPU1 batch 2 | 1.90 | 1.85 |
| CPU1 batch 3 | 1.90 | 1.90 |
| CPU4 batch 1 | 9.30 | 9.00 |
| CPU4 batch 2 | 9.05 | 8.95 |
| CPU4 batch 3 | 8.80 | 8.70 |

The small 0-0.3 ms median difference is insufficient for the loading goal and does not validate the larger scene-run variation as a causal improvement. The reuse candidate was restored. No actual framebuffer comparison or browser pixel claim is made for this rejected candidate.

To reproduce, apply its archived source patch, run node scripts/serve-snow-construction-probe.cjs 7fa6ee93 8782, open the printed loopback URL and use its measure button. The server snapshots both factories at startup, binds only 127.0.0.1 and serves an explicit in-memory allowlist; restart only after deliberately changing a candidate source. Stop it after testing. With restored current source the probe is a self-control, not a retained candidate benchmark.

## Restoration and scope

Git restoration produced CRLF delivery files, so the existing strict raw-byte generation check initially rejected those local line endings. Re-running the unchanged builders restored expected LF files and the exact committed hashes. Runtime, home-entry and cache checks pass; an independent comparison confirms all experiment source/delivery edits equal the committed baseline after normalization. No verifier was weakened and no runtime change remains. The prior accepted 462-test release is unchanged; this report does not claim a new full-suite run.

Both local servers stopped, temporary tabs closed, CPU/media overrides reset and no manual takeover is pending. Nothing was edited in the user's primary checkout. No host, domain, alternate public origin, credentials, proxy/VPN setting or domestic availability guarantee was added. The evidence directs the next investigation away from further tiny snow arithmetic substitutions. The long-term goal remains active.
