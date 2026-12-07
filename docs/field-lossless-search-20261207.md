# Field lossless effort/method search: delivery unchanged

Baseline `ac43aa3c`, app `8f35e8f7e163`, Field `f588d95f35f3`, Earth `f6d45b907dcb`, worker `909a69bb66f3811f705f`. This experiment changes no production asset, source, entry, model, quality setting or cache release.

Using the same official cwebp 1.6.0 package and provenance recorded in the [Earth delivery optimization](earth-lossless-delivery-20261207.md), each of the three existing Field WebPs was encoded with all 24 combinations of methods 4/5/6 and effort values 40/60/75/85/90/95/98/100. Options `-lossless -exact -metadata all -mt` stayed enabled throughout. The effort setting operates inside lossless mode; no near-lossless preprocessing, resizing or pixel conversion was introduced. Every result's dimensions and full decoded RGBA byte buffer were compared with its original using Pillow. All 72 jobs succeeded with zero pixel mismatches.

The complete [result table](field-lossless-search-20261207.json) records file sizes, hashes, exact-pixel checks and elapsed encoder wall times. Two encoders ran concurrently; wall times are processing observations, not single-core CPU or browser-load benchmarks. Downloads, executables, output images and temporary scripts remain untracked and are not deployed.

| Image | Current bytes | Smallest candidate | Options | Saving |
| --- | ---: | ---: | --- | ---: |
| Original panorama | 1,657,010 | 1,656,618 | method 6, effort 90 | 392 bytes |
| Deposited crust | 2,023,426 | 2,023,192 | method 6, effort 95 | 234 bytes |
| Wind-carved surface | 2,149,220 | 2,149,220 | method 6, effort 100 | 0 bytes |

Combined theoretical saving is **626 bytes out of 5,829,656**, about **0.011%**, before considering URL/release metadata. That corresponds to about half a millisecond of payload time at the 1,250,000 bytes/s test rate, not a demonstrated whole-page improvement. Changing the two resources would also invalidate already prepared static copies. No candidate was selected or published.

The authoritative published image hashes, runtime and worker versions remain unchanged. No browser test or new timing gain is claimed for these files. Source review and the recorded compression results direct subsequent investigation toward initialization blocking and delivery infrastructure rather than further tiny effort-parameter changes. First-origin domestic limits remain [documented separately](domestic-access-audit-20261206.md).
