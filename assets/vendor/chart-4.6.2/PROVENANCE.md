Chart.js 4.6.2, unchanged files from the official npm distribution:
https://registry.npmjs.org/chart.js/-/chart.js-4.6.2.tgz

npm distribution integrity verified before reading archive members:
sha512-xachB+pPHjp0syJi7llUBA1w3kMYl6NF3o7eVrvjnWCT+IB2zMaF2pX5UYDiwbbfsioFEIRnAjreNOMsGj5TIA==

chart.umd.min.js SHA-256:
3f288f4f26882c26b58931fb586a9b4f30370b5de38d69dc005b0bd05b08e113

This is byte-identical to the legacy sensor pages' existing floating CDN response
at https://cdn.jsdelivr.net/npm/chart.js on 2026-12-06. Only those legacy HTML
references use this pinned copy. The modern app's assets/chart.umd.min.js is
unchanged. The original MIT notice and license are retained in LICENSE.md.
