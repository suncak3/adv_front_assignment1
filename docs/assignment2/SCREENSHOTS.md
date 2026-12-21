# Assignment 2 — Performance profiling screenshots

Companion to [REPORT.md](REPORT.md). Baseline = branch `a2-baseline`, optimised = `main`; dataset of 5,000 evidence items.

## React DevTools Profiler

![devtools-profiler-baseline](images/devtools-profiler-baseline.png)

*Figure S1 — Baseline: typing "invoice". The commit shown takes 249.9 ms: 72.2 ms in EvidenceExplorerContainer itself (filtering, sorting and summarising inline) and 177.5 ms in EvidenceGrid, which re-renders every row. Nothing in the tree is memoised, so the whole subtree renders on each keystroke.*

![devtools-profiler-optimized](images/devtools-profiler-optimized.png)

*Figure S2 — Optimised: the same keystrokes. The commit shown takes 5.3 ms in total (EvidenceExplorerContainer 1.9 ms); under the virtualised List only the rows in the viewport render, and memoised parts of the tree are skipped (grey, hatched).*

## Chrome DevTools — Performance panel

![devtools-performance-baseline](images/devtools-performance-baseline.png)

*Figure S3 — Baseline: typing "invoice". The panel reports INP 1,425 ms; every keystroke is a long task (red corner) of several hundred milliseconds spent in React rendering (perf…Root / flush…) and layout of the full grid. Scripting 1,586 ms and rendering 665 ms in a 3.7 s recording.*

![devtools-performance-optimized](images/devtools-performance-optimized.png)

*Figure S4 — Optimised: the same input. INP 43 ms and no long tasks while typing; scripting 106 ms and rendering 62 ms in a 4.5 s recording. Captured in a regular Chrome profile, so extensions appear in the third-party list; they do not touch the page’s main-thread work shown here.*

## Lighthouse (mobile preset)

![lighthouse-baseline-explorer](images/lighthouse-baseline-explorer.png)

*Figure S5 — Baseline, /explorer: score 65, TBT 8,456 ms.*

![lighthouse-optimized-explorer](images/lighthouse-optimized-explorer.png)

*Figure S6 — Optimised, /explorer: score 93, TBT 173 ms, CLS 0.00.*

![lighthouse-baseline-login](images/lighthouse-baseline-login.png)

*Figure S7 — Baseline, /login: score 95; the single bundle carries 179 KB of JavaScript the page does not use.*

![lighthouse-optimized-login](images/lighthouse-optimized-login.png)

*Figure S8 — Optimised, /login: score 100, 62 KB of unused JavaScript.*

## Bundle analysis (rollup-plugin-visualizer)

![treemap-baseline](images/treemap-baseline.png)

*Figure S9 — Baseline: one 257.5 KB (gzip) chunk with the whole application, recharts, d3 and lodash included.*

![treemap-optimized](images/treemap-optimized.png)

*Figure S10 — Optimised: vendor chunks, an entry chunk with the app shell only, and one chunk per route; recharts sits in the chunk shared by the dashboard and the lazy insight charts.*

## The explorer, before and after

![explorer-baseline](images/explorer-baseline.png)

*Figure S11 — Baseline: the same UI, with every one of the 5,000 rows in the DOM (174,326 nodes).*

![explorer](images/explorer.png)

*Figure S12 — Optimised: virtualised grid, about 18 rows in the DOM (1,092 nodes).*
