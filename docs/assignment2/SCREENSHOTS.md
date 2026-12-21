# Assignment 2 — Performance profiling screenshots

Companion to [REPORT.md](REPORT.md). Baseline = branch `a2-baseline`, optimised = `main`; dataset of 5,000 evidence items.

## Lighthouse (mobile preset)

![lighthouse-baseline-explorer](images/lighthouse-baseline-explorer.png)

*Figure S1 — Baseline, /explorer: score 65, TBT 8,456 ms.*

![lighthouse-optimized-explorer](images/lighthouse-optimized-explorer.png)

*Figure S2 — Optimised, /explorer: score 93, TBT 173 ms, CLS 0.00.*

![lighthouse-baseline-login](images/lighthouse-baseline-login.png)

*Figure S3 — Baseline, /login: score 95; the single bundle carries 179 KB of JavaScript the page does not use.*

![lighthouse-optimized-login](images/lighthouse-optimized-login.png)

*Figure S4 — Optimised, /login: score 100, 62 KB of unused JavaScript.*

## Bundle analysis (rollup-plugin-visualizer)

![treemap-baseline](images/treemap-baseline.png)

*Figure S5 — Baseline: one 257.5 KB (gzip) chunk with the whole application, recharts, d3 and lodash included.*

![treemap-optimized](images/treemap-optimized.png)

*Figure S6 — Optimised: vendor chunks, an entry chunk with the app shell only, and one chunk per route; recharts sits in the chunk shared by the dashboard and the lazy insight charts.*

## The explorer, before and after

![explorer-baseline](images/explorer-baseline.png)

*Figure S7 — Baseline: the same UI, with every one of the 5,000 rows in the DOM (174,326 nodes).*

![explorer](images/explorer.png)

*Figure S8 — Optimised: virtualised grid, about 18 rows in the DOM (1,092 nodes).*
