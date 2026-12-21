# Performance toolkit (Assignment 2)

Scripts that produce every number in the Assignment 2 report. They run headless Google Chrome
through `puppeteer-core` (set `CHROME_PATH` if Chrome is not in a standard location) against a
production build served by a small gzip-enabled static server (`lib/server.mjs`).

| Script | What it measures | Output |
|---|---|---|
| `bench.mjs` | Explorer rendering and interactions: Event Timing latency (INP), long tasks / TBT, React `<Profiler>` commit times, render counts per component, DOM size, JS heap, scroll frame times | `results/bench-<label>-<size>.json` |
| `lighthouse.mjs` | Lighthouse performance category for `/login` (cold, public) and `/explorer` (signed in, cold cache) | `results/lighthouse-<label>.json`, `reports/lighthouse-<label>-<page>.html` |
| `bundle.mjs` | Chunks of a build, initial vs on-demand JS, raw and gzip sizes | `results/bundle-<label>.json` |
| `compare.mjs` | Before/after Markdown tables with improvement percentages | `results/SUMMARY.md` |

`npm run build:analyze` additionally writes an interactive treemap of the bundle to `reports/bundle-treemap.html`.

## Reproducing the measurements

```bash
# 1. build each version (the profiling build enables React <Profiler> timings in production mode)
git checkout a2-baseline
npx vite build --outDir perf/.tmp/baseline
npx vite build --mode profiling --outDir perf/.tmp/baseline-profile
git checkout main
npx vite build --outDir perf/.tmp/optimized
npx vite build --mode profiling --outDir perf/.tmp/optimized-profile

# 2. measure (5 runs per configuration, medians are reported)
node perf/bench.mjs --dist perf/.tmp/baseline-profile --label baseline --size 5000 --runs 5
node perf/bench.mjs --dist perf/.tmp/optimized-profile --label optimized --size 5000 --runs 5
node perf/lighthouse.mjs --dist perf/.tmp/baseline --label baseline --runs 3
node perf/lighthouse.mjs --dist perf/.tmp/optimized --label optimized --runs 3
node perf/bundle.mjs --dist perf/.tmp/baseline --label baseline
node perf/bundle.mjs --dist perf/.tmp/optimized --label optimized

# 3. tables
node perf/compare.mjs --labels baseline,s1-memo,s2-virtual,optimized
```

The intermediate steps (`s1-memo`, `s2-virtual`) are the commits of the individual optimisations on `main`;
build them the same way from a `git worktree` to reproduce the per-technique breakdown.

## Notes on method

- Close other heavy applications; every configuration is measured on the same machine in the same session.
- `bench.mjs` uses the unthrottled CPU by default (`--cpu 4` applies DevTools CPU throttling).
- The mock API adds 270–630 ms of simulated latency, so "table painted" includes one network round trip.
- Lighthouse uses its default mobile preset (simulated Slow 4G and 4× CPU slowdown).
