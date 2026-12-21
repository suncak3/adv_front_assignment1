# Technical Report — Performance Profiling and Optimization of a Data-Intensive Frontend

**Course:** Advanced Frontend Development · **Assignment 2:** Performance profiling and optimization of a data-intensive frontend application\
**Project:** Evidentia — Multi-Agent Investigation Workbench (React 19, TypeScript, Redux Toolkit, Vite)\
**Repository:** https://github.com/suncak3/adv_front_assignment1 — branch `a2-baseline` (initial version) and `main` (optimized version)

---

## 1. Introduction

Assignment 1 produced Evidentia, a modular single-page application for evidence-based investigations carried out by a team of LLM agents. Its screens were light: a few cases with a few dozen evidence items each. A real investigation unit, however, collects thousands of evidence items over the years, and an analyst needs to search them across all cases, for example to check whether a vendor or an IP address already appeared in an earlier investigation.

For this assignment the application received a new data-intensive screen, the **Evidence explorer**. It shows the organisation-wide evidence archive (2,000, 5,000 or 10,000 records) in a data grid with search, filters, sorting, flags, a details panel and charts. The screen was first written in a straightforward way without any optimisation. It was then profiled, optimised in three separate steps, and measured again after every step. This report describes the bottlenecks (Section 3), the rendering optimisations (Section 4), the loading optimisations (Section 5), the experimental results (Section 6) and the trade-offs (Section 7).

## 2. Application, dataset and method

### 2.1 The Evidence explorer

The mock REST backend gained an endpoint `GET /evidence/archive?size=N`. It returns `N` evidence items and the cases they belong to in a normalised form (items reference cases by id), as a real API would. The archive is produced by a seeded pseudo-random generator, so every run of the application and every benchmark sees exactly the same records. Each record has eleven fields: id, case, title, type, source, excerpt, reliability, stance towards the case hypothesis, topic and collection date.

![Evidence explorer](images/explorer.png)

*Figure 1 — The Evidence explorer (optimised version, 5,000 records): filters, live summary, virtualised grid and details panel.*

The screen supports: full-text search over six fields, filters by type, stance and minimum reliability, a "flagged only" filter, sorting by six columns, selection with a details panel, per-row flags, live summary statistics of the matching rows, and two charts ("Insights") over the matching rows. The dataset size is switched with the `2k / 5k / 10k` control (or `?size=`); 5,000 records are the default and the main test case.

### 2.2 Versions

| Version | Where | What it adds |
|---|---|---|
| **Baseline** | branch `a2-baseline` | The explorer written without optimisations; all routes imported eagerly |
| **S1 — memoisation** | commit `cfc26e5` | Efficient data pipeline, `useMemo`, `React.memo`, `useCallback`, `useDeferredValue` |
| **S2 — virtualisation** | commit `2c13fce` | `react-window` list virtualisation |
| **Optimised** | branch `main` | Route- and component-level lazy loading, vendor chunks, pure annotations, two regression fixes |

Every step is a separate commit, so the contribution of each technique can be measured on its own.

### 2.3 Tools and procedure

All three tools named in the assignment were used: interactively to explore, and through scripts to produce the reported numbers, so that every number can be reproduced (`perf/README.md`).

- **React Profiler.** The data that React DevTools Profiler shows (commit duration per subtree) is collected through React's `<Profiler>` API in a *profiling build*: a production build in which `react-dom/client` is aliased to `react-dom/profiling` (`npm run build:profile`). In addition, every explorer component increments a render counter. In normal builds the instrumentation is a compile-time `false` and the minifier removes it.
- **Browser developer tools.** `perf/bench.mjs` drives headless Chrome through the DevTools Protocol (Puppeteer) and replays the same script on every version: open the explorer, type a seven-letter query key by key, clear it, select a row, flag a row, sort by reliability, scroll the grid and open the charts. It records interaction latency from the **Event Timing API** (the basis of the Core Web Vital INP), **long tasks** and Total Blocking Time (TBT), React commit times, render counts, the number of **DOM nodes**, the **JS heap after garbage collection** and frame times while scrolling.
- **Lighthouse 13** (`perf/lighthouse.mjs`) audits `/login` (first visit) and `/explorer` (signed in, cold cache) with its default mobile preset (simulated Slow 4G, 4× CPU slowdown).
- **Bundle analysis.** `rollup-plugin-visualizer` draws a treemap of each build, and `perf/bundle.mjs` separates the JavaScript that must be downloaded before the app can start from the chunks loaded on demand.

All measurements were taken on one machine in one session (AMD Ryzen 7 4800H, 16 GB RAM, Windows 11, Chrome 159, Node 20), with the builds served by a gzip-enabled static server. The interaction benchmark runs 5 times per version at 5,000 rows and 3 times at 2,000 and 10,000 rows; Lighthouse runs 3 times per page. **Medians** are reported. The mock API adds a simulated latency of 270–630 ms per request, which is included in "table painted" but in no other metric.

During the evaluation the benchmark itself had to be corrected: it treated the page as idle when no long task occurred, but `useDeferredValue` renders in 5 ms slices that never form a long task, so in S1 a background render spilled into the next scenario. The idle check now also waits until React's render counters stop changing (commit `ce4de13`). Baseline (5,000 rows) and S1 were re-measured with the corrected script. The other runs were not repeated, because the error cannot affect them: the baseline renders synchronously (no slices at all), and the S2 and optimised grids render about 20 rows, which finishes within one slice.

## 3. Initial performance analysis

### 3.1 Initial indicators

| Indicator (baseline, 5,000 rows) | Value |
|---|---:|
| Table painted after navigation | {{b5.load.tablePaintedMs}} ms |
| React render of the table (Profiler) | {{b5.load.mountRenderMs}} ms |
| Total Blocking Time while the page loads | {{b5.load.tbtMs}} ms |
| DOM nodes / JS heap after GC | {{b5.load.domNodes}} / {{b5.load.jsHeapMB|1}} MB |
| Worst keystroke latency while typing a search query | {{b5.typing.worstInteractionMs}} ms |
| Latency of selecting a row / flagging a row / sorting | {{b5.selectRow.worstInteractionMs}} / {{b5.toggleFlag.worstInteractionMs}} / {{b5.sort.worstInteractionMs}} ms |
| Frames longer than 50 ms while scrolling (of 120) | {{b5.scroll.jankyFrames}} |
| Lighthouse performance score, `/login` / `/explorer` | {{lb.login.score}} / {{lb.explorer.score}} |
| Lighthouse TBT on `/explorer` | {{lb.explorer.tbtMs}} ms |
| Initial JavaScript (gzip), chunks | {{bb.initialJsGzipKB|1}} KB in {{bb.jsChunks}} chunk |

Google treats an INP above 500 ms as *poor*. Every interaction with the grid took more than a second; clearing the search froze the page for {{b5.clearSearch.worstInteractionMs}} ms and sorting for {{b5.sort.worstInteractionMs}} ms.

### 3.2 Unnecessary rendering (React Profiler)

The Profiler shows the same picture for every interaction: one commit in which the whole `EvidenceExplorer` tree re-renders. All filter, sort, selection and flag state lives in `EvidenceExplorerContainer`, so any change re-renders the container and, because no child is memoised, **every one of the 5,000 `EvidenceGridRow` components**. Typing the seven letters of "invoice" rendered rows {{b5.typing.renders.EvidenceGridRow}} times. Selecting one row or flagging one row, which changes the look of one or two rows, rendered all {{b5.selectRow.renders.EvidenceGridRow}}. Memoising the rows alone would not have helped, because the container created new callbacks for every row on every render (`onSelect={() => onSelect(row.id)}`). Those inline functions change identity each time and defeat `React.memo`.

The components responsible were, in order of cost: `EvidenceGridRow` (×5,000 per update), the badges and reliability meters inside it, `EvidenceExplorerContainer` (which recomputed all derived data, see 3.3), and `InsightsPanel` (aggregation with ten `filter` passes per render).

### 3.3 Inefficient data processing

The derived data was computed inside the render function, so it ran again on every render, including renders caused by an unrelated state change such as selecting a row:

- **Join** of items with cases through `cases.find` for every item: O(n·m), about 680,000 comparisons for 5,000 items and 136 cases.
- **Filtering** called `toLowerCase()` on six fields of every row for every keystroke.
- **Sorting** used `String.prototype.localeCompare` and parsed `new Date(...)` inside the comparator, i.e. about 2·n·log n date parses per sort.
- **Summary** statistics took four passes over the rows, and the charts ten more.

### 3.4 Browser: DOM size, layout and paint

React's own render time ({{b5.load.mountRenderMs}} ms) explains only a small part of the {{b5.load.tablePaintedMs}} ms until the table was painted. The Performance panel shows that most of the time is *style, layout and paint* for **{{b5.load.domNodes}} DOM nodes** (about 35 per row). The same cost comes back on every update that changes many rows, and while scrolling: {{b5.scroll.jankyFrames}} of 120 scroll frames took longer than 50 ms. This bottleneck can only be fixed by rendering fewer rows.

### 3.5 Loading (Lighthouse, bundle analysis)

The baseline imports every page statically, so the build is **one {{bb.initialJsRawKB|0}} KB chunk ({{bb.initialJsGzipKB|1}} KB gzip)** (Figure 2, left). It includes recharts (about 100 KB gzip), the dashboard, the case workspace and the explorer, and it is downloaded and parsed even on the sign-in page, where Lighthouse reports {{lb.login.unusedJsKB|0}} KB of unused JavaScript. On `/explorer` the Lighthouse score is {{lb.explorer.score}}, with {{lb.explorer.tbtMs}} ms of TBT and {{lb.explorer.mainThreadMs}} ms of main-thread work under the mobile profile.

## 4. Rendering optimisation

### 4.1 An efficient, memoised data pipeline (`useMemo`)

The derived data became a pipeline of pure functions (`model/derive.ts`), and each step is memoised on its own inputs:

```tsx
const joined   = useMemo(() => joinCases(data.items, data.cases), [data]);        // once per dataset
const filtered = useMemo(() => filterRows(joined, deferredFilters, flagFilter), [joined, deferredFilters, flagFilter]);
const rows     = useMemo(() => sortRows(filtered, sort), [filtered, sort]);       // sorting never re-filters
const summary  = useMemo(() => summarize(filtered), [filtered]);                 // a new sort never re-summarises
```

The steps themselves became cheaper. The join uses a `Map` index (O(n + m)) and precomputes a lower-cased search string and a numeric timestamp for each row, so filtering is a single `includes` and the date comparator is a subtraction. Text comparison uses one shared `Intl.Collator`. The summary and the charts take one pass each. The flag set is a dependency of the filter only when "flagged only" is on, so flagging a row never re-filters 5,000 rows.

### 4.2 `React.memo` and `useCallback`

`EvidenceGridRow`, the grid, header, toolbar, summary bar, details panel and charts are wrapped in `React.memo`. For memoisation to work, the props must keep their identity. Rows now receive **plain booleans** (`selected`, `flagged`) instead of the whole selection state, and **shared callbacks that take the row id**. The callbacks are stabilised with `useCallback` and functional state updates, so they have no dependencies:

```tsx
const toggleFlag = useCallback((id: string) =>
  setFlagged((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; }), []);
// row: <EvidenceGridRow row={row} selected={row.id === selectedId} flagged={flagged.has(row.id)} onToggleFlag={toggleFlag} … />
```

After this change, selecting or flagging a row re-renders exactly the affected rows (the counter shows {{o5.selectRow.renders.EvidenceGridRow}} and {{o5.toggleFlag.renders.EvidenceGridRow}}).

### 4.3 Concurrent rendering for the search box (`useDeferredValue`)

Filters pass through `useDeferredValue`. The input re-renders immediately with each keystroke. The expensive grid update runs at a lower priority in 5 ms slices and is abandoned when the next key arrives. In step S1 this alone lowered the worst typing latency from {{b5.typing.worstInteractionMs}} ms to {{s1.typing.worstInteractionMs}} ms, while the full 5,000-row list was still in the DOM.

### 4.4 List virtualisation (`react-window`)

S1 removed unnecessary *React* work, but the DOM still had {{s1.load.domNodes}} nodes, and the initial paint ({{s1.load.tablePaintedMs}} ms) did not improve at all. The grid body became a `react-window` `List` that mounts only the rows inside the viewport plus six overscan rows (`ui/EvidenceGrid.tsx`):

```tsx
<List className="egrid__body" rowComponent={VirtualRow} rowCount={rows.length} rowHeight={56}
      rowKey={rowKey} rowProps={{ rows, selectedId, flagged, onSelect, onToggleFlag }} overscanCount={6} />
```

Two details keep memoisation effective inside the virtual list. `react-window` passes a new `style` object to every row on every render, so the style goes on a thin positioned wrapper and the memoised row never sees it. Rows are keyed by evidence id rather than by index, so a row keeps its component instance when sorting moves it. The DOM now holds about {{o5.load.rowsInDom}} rows whatever the dataset size.

## 5. Loading optimisation

### 5.1 Route-level and component-level lazy loading

Every route page except sign-in is loaded with `React.lazy` and wrapped in `Suspense` (`app/router.tsx`). Inside the explorer, the **Insights** charts are a lazy component. recharts is downloaded only when the user opens them, and the download starts already on hover or focus of the button:

```tsx
const loadInsights = () => import('../ui/InsightsPanel');
const InsightsPanel = /* @__PURE__ */ lazy(loadInsights);
<Button onClick={toggleInsights} onPointerEnter={() => void loadInsights()} …>
{showInsights && <Suspense fallback={<LoadingState label="Loading charts…" />}><InsightsPanel rows={filtered} /></Suspense>}
```

React, the router and Redux are emitted as separate vendor chunks (`build.rollupOptions.output.manualChunks`). Framework code changes far less often than application code, so these chunks keep their hash, and the browser cache, across deploys.

### 5.2 Bundle analysis: what the treemap revealed

<table><tr><td><img src="images/treemap-baseline.png" alt="Bundle treemap, baseline"></td><td><img src="images/treemap-optimized.png" alt="Bundle treemap, optimised"></td></tr></table>

*Figure 2 — Bundle treemap before (left: one chunk with everything; recharts, lodash and d3 in the middle) and after (right: vendor chunks, recharts only in the chunk shared by the dashboard and the lazy chart panel).*

The first build with lazy routes still showed the whole explorer, including `react-window`, inside the **entry** chunk. The cause: the app shell imports the explorer's public `index.ts` to register its API in the DI container. Rollup has to keep any module whose top-level code calls a function, and `memo(...)` and `lazy(...)` are such calls. Marking them `/* @__PURE__ */` let the feature tree-shake into its own `ExplorerPage` chunk and reduced the entry chunk from 30.8 to 22.2 KB gzip.

### 5.3 Two regressions found by measuring

1. **Lazy sign-in page.** With every route lazy, Lighthouse showed LCP on `/login` growing from {{lb.login.lcpMs}} ms to {{llazy.login.lcpMs}} ms: the browser had to fetch the entry chunk, then the page chunk, then its dependencies, one after another. The sign-in page weighs about 1 KB and is the first screen of every new visitor, so it is imported eagerly again. LCP returned to {{lo.login.lcpMs}} ms.
2. **Layout shift.** On mobile, `/explorer` scored CLS 0.18. While the lazy page showed its fallback, the one-column shell grid shared the spare height between the sidebar and the content, and the sidebar shrank when the page arrived. `grid-template-rows: auto 1fr` fixed it (CLS {{lo.explorer.cls|2}}). The bug already existed in Assignment 1 and was hidden by the eager imports of the baseline.

## 6. Experimental evaluation

### 6.1 Before and after (5,000 rows)

| Metric | Baseline | Optimised | Improvement |
|---|---:|---:|---:|
| Table painted after navigation, ms | {{b5.load.tablePaintedMs}} | {{o5.load.tablePaintedMs}} | {{pct b5.load.tablePaintedMs o5.load.tablePaintedMs}} |
| React render of the table, ms | {{b5.load.mountRenderMs}} | {{o5.load.mountRenderMs|1}} | {{pct b5.load.mountRenderMs o5.load.mountRenderMs}} |
| TBT while loading the page, ms | {{b5.load.tbtMs}} | {{o5.load.tbtMs}} | {{pct b5.load.tbtMs o5.load.tbtMs}} |
| DOM nodes | {{b5.load.domNodes}} | {{o5.load.domNodes}} | {{pct b5.load.domNodes o5.load.domNodes}} |
| JS heap after GC, MB | {{b5.load.jsHeapMB|1}} | {{o5.load.jsHeapMB|1}} | {{pct b5.load.jsHeapMB o5.load.jsHeapMB}} |
| Typing: worst keystroke latency (INP), ms | {{b5.typing.worstInteractionMs}} | {{o5.typing.worstInteractionMs}} | {{pct b5.typing.worstInteractionMs o5.typing.worstInteractionMs}} |
| Typing: row renders | {{b5.typing.renders.EvidenceGridRow}} | {{o5.typing.renders.EvidenceGridRow}} | {{pct b5.typing.renders.EvidenceGridRow o5.typing.renders.EvidenceGridRow}} |
| Clear search: latency, ms | {{b5.clearSearch.worstInteractionMs}} | {{o5.clearSearch.worstInteractionMs}} | {{pct b5.clearSearch.worstInteractionMs o5.clearSearch.worstInteractionMs}} |
| Select a row: latency, ms | {{b5.selectRow.worstInteractionMs}} | {{o5.selectRow.worstInteractionMs}} | {{pct b5.selectRow.worstInteractionMs o5.selectRow.worstInteractionMs}} |
| Flag a row: latency, ms | {{b5.toggleFlag.worstInteractionMs}} | {{o5.toggleFlag.worstInteractionMs}} | {{pct b5.toggleFlag.worstInteractionMs o5.toggleFlag.worstInteractionMs}} |
| Sort: latency, ms | {{b5.sort.worstInteractionMs}} | {{o5.sort.worstInteractionMs}} | {{pct b5.sort.worstInteractionMs o5.sort.worstInteractionMs}} |
| Scroll: average frame time, ms | {{b5.scroll.avgFrameMs|1}} | {{o5.scroll.avgFrameMs|1}} | {{pct b5.scroll.avgFrameMs o5.scroll.avgFrameMs}} |
| Scroll: frames > 50 ms (of 120) | {{b5.scroll.jankyFrames}} | {{o5.scroll.jankyFrames}} | {{pct b5.scroll.jankyFrames o5.scroll.jankyFrames}} |
| Open charts: latency, ms | {{b5.insights.worstInteractionMs}} | {{o5.insights.worstInteractionMs}} | {{pct b5.insights.worstInteractionMs o5.insights.worstInteractionMs}} |
| Lighthouse score `/login` | {{lb.login.score}} | {{lo.login.score}} | +{{diff lb.login.score lo.login.score}} pts |
| Lighthouse score `/explorer` | {{lb.explorer.score}} | {{lo.explorer.score}} | +{{diff lb.explorer.score lo.explorer.score}} pts |
| Lighthouse TBT `/explorer`, ms | {{lb.explorer.tbtMs}} | {{lo.explorer.tbtMs}} | {{pct lb.explorer.tbtMs lo.explorer.tbtMs}} |
| JavaScript before first render (gzip), KB | {{bb.initialJsGzipKB|1}} | {{bo.initialJsGzipKB|1}} | {{pct bb.initialJsGzipKB bo.initialJsGzipKB}} |
| Unused JS on `/login`, KB | {{lb.login.unusedJsKB|1}} | {{lo.login.unusedJsKB|1}} | {{pct lb.login.unusedJsKB lo.login.unusedJsKB}} |

Improvement = (baseline − optimised) / baseline. Event Timing reports durations in 8 ms steps and the benchmark records only events of 16 ms or more, so 16 ms means "within one frame" and 0 means that no event reached 16 ms.

### 6.2 Contribution of each technique

| Metric (5,000 rows) | Baseline | S1 memo | S2 + virtual | Optimised |
|---|---:|---:|---:|---:|
| Typing: worst latency, ms | {{b5.typing.worstInteractionMs}} | {{s1.typing.worstInteractionMs}} | {{s2.typing.worstInteractionMs}} | {{o5.typing.worstInteractionMs}} |
| Typing: TBT, ms | {{b5.typing.tbtMs}} | {{s1.typing.tbtMs}} | {{s2.typing.tbtMs}} | {{o5.typing.tbtMs}} |
| Select a row: latency, ms | {{b5.selectRow.worstInteractionMs}} | {{s1.selectRow.worstInteractionMs}} | {{s2.selectRow.worstInteractionMs}} | {{o5.selectRow.worstInteractionMs}} |
| Sort: latency, ms | {{b5.sort.worstInteractionMs}} | {{s1.sort.worstInteractionMs}} | {{s2.sort.worstInteractionMs}} | {{o5.sort.worstInteractionMs}} |
| Sort: React commit, ms | {{b5.sort.commitTotalMs|1}} | {{s1.sort.commitTotalMs|1}} | {{s2.sort.commitTotalMs|1}} | {{o5.sort.commitTotalMs|1}} |
| Table painted, ms | {{b5.load.tablePaintedMs}} | {{s1.load.tablePaintedMs}} | {{s2.load.tablePaintedMs}} | {{o5.load.tablePaintedMs}} |
| DOM nodes | {{b5.load.domNodes}} | {{s1.load.domNodes}} | {{s2.load.domNodes}} | {{o5.load.domNodes}} |
| Scroll: frames > 50 ms | {{b5.scroll.jankyFrames}} | {{s1.scroll.jankyFrames}} | {{s2.scroll.jankyFrames}} | {{o5.scroll.jankyFrames}} |
| Lighthouse TBT `/explorer`, ms | {{lb.explorer.tbtMs}} | {{ls1.explorer.tbtMs}} | {{ls2.explorer.tbtMs}} | {{lo.explorer.tbtMs}} |
| Initial JS (gzip), KB | {{bb.initialJsGzipKB|1}} | {{bs1.initialJsGzipKB|1}} | {{bs2.initialJsGzipKB|1}} | {{bo.initialJsGzipKB|1}} |

### 6.3 Scaling with the dataset size

| Rows | Worst typing latency, ms (baseline → optimised) | TBT while loading, ms (baseline → optimised) | DOM nodes (baseline → optimised) |
|---:|---:|---:|---:|
| 2,000 | {{b2.typing.worstInteractionMs}} → {{o2.typing.worstInteractionMs}} | {{b2.load.tbtMs}} → {{o2.load.tbtMs}} | {{b2.load.domNodes}} → {{o2.load.domNodes}} |
| 5,000 | {{b5.typing.worstInteractionMs}} → {{o5.typing.worstInteractionMs}} | {{b5.load.tbtMs}} → {{o5.load.tbtMs}} | {{b5.load.domNodes}} → {{o5.load.domNodes}} |
| 10,000 | {{b10.typing.worstInteractionMs}} → {{o10.typing.worstInteractionMs}} | {{b10.load.tbtMs}} → {{o10.load.tbtMs}} | {{b10.load.domNodes}} → {{o10.load.domNodes}} |

The baseline grows linearly with the number of rows. The optimised version stays flat: what it renders depends on the height of the viewport, not on the size of the data.

### 6.4 Which techniques had the greatest impact

1. **Virtualisation** had the largest single effect. It is the only technique that removed the browser-side cost (style, layout, paint of {{b5.load.domNodes}} nodes), which dominated the initial render and scrolling: TBT while loading fell from {{s1.load.tbtMs}} ms (S1) to {{s2.load.tbtMs}} ms (S2), and Lighthouse TBT on `/explorer` from {{ls1.explorer.tbtMs}} ms to {{ls2.explorer.tbtMs}} ms.
2. **Memoisation together with stable callbacks and the efficient pipeline** had the largest effect on *interactions*. In S1 the worst typing latency fell by {{pct b5.typing.worstInteractionMs s1.typing.worstInteractionMs}}, and selecting and flagging a row became 6–8 times faster ({{b5.selectRow.worstInteractionMs}} → {{s1.selectRow.worstInteractionMs}} ms and {{b5.toggleFlag.worstInteractionMs}} → {{s1.toggleFlag.worstInteractionMs}} ms), before a single DOM node was removed. Sorting is the exception that shows the limit of memoisation: React's work fell from {{b5.sort.commitTotalMs|0}} to {{s1.sort.commitTotalMs|0}} ms, yet the latency stayed at {{s1.sort.worstInteractionMs}} ms, because the browser still had to move and lay out 5,000 DOM rows. Memoisation is also what keeps the virtual list cheap: without it, every visible row would re-render on each scroll step and selection.
3. **Lazy loading and chunking** did not change the explorer's runtime. It roughly halved the JavaScript needed to start the application ({{bb.initialJsGzipKB|1}} → {{bo.initialJsGzipKB|1}} KB gzip) and removed {{pct lb.login.unusedJsKB lo.login.unusedJsKB}} of the unused JavaScript on the sign-in page. With a fast CPU and a cached bundle its effect is small; it matters for first visits on slow networks.

## 7. Trade-offs

- **Code complexity.** The explorer's production code grew from 577 to 703 lines (+22%). Memoisation is fragile: one inline object or arrow function in a prop silently disables `React.memo`, and a missing dependency in `useMemo`/`useCallback` gives stale data. The `/* @__PURE__ */` annotations and the `react-window` style wrapper are non-obvious details that need comments to survive future edits. The render counters and the benchmark protect them from regressions.
- **Memory.** Memoisation trades memory for time. The precomputed search strings and timestamps, the id index and the cached pipeline stages cost about {{diff b5.load.jsHeapMB s1.load.jsHeapMB|1}} MB of heap in S1. Virtualisation more than paid it back: the heap after GC went from {{b5.load.jsHeapMB|1}} to {{o5.load.jsHeapMB|1}} MB, because 5,000 mounted rows (DOM nodes and React fibers) cost far more than the data itself.
- **Virtualisation limits.** Rows must have a fixed height (long titles are truncated with an ellipsis; the details panel shows the full text). The browser's Ctrl+F and printing see only the mounted rows. Screen readers get `aria-rowcount` but not every row. Scrolling now runs JavaScript on every frame. That stays well under the frame budget here, but it is work the baseline did not have.
- **Deferred rendering.** For a moment the grid can show results for an older query than the input, which is acceptable for a search box but would not be for, e.g., a form total.
- **Lazy loading.** It adds Suspense states, request waterfalls and layout-shift risks, as the two regressions in 5.3 show. The application now downloads {{bo.jsChunks}} JS files instead of one, and the total JavaScript grew from {{bb.totalJsGzipKB|1}} to {{bo.totalJsGzipKB|1}} KB gzip because of chunk overhead, while the part needed to start shrank by half.

## 8. Conclusion

The profiling showed three separate problems in the baseline: React re-rendered all 5,000 rows on every state change, derived data was recomputed in an inefficient way on every render, and the browser had to lay out and paint 174,000 DOM nodes. A fourth problem was loading: a single bundle carried code that most screens never use. Memoisation (`useMemo`, `React.memo`, `useCallback`, `useDeferredValue`) fixed the first two, virtualisation the third, and route- and component-level lazy loading the fourth. Together they made every interaction respond within one or two frames ({{o5.typing.worstInteractionMs}}–{{o5.sort.worstInteractionMs}} ms instead of {{b5.toggleFlag.worstInteractionMs}}–{{b5.sort.worstInteractionMs}} ms), made the explorer independent of the dataset size, and raised the Lighthouse score of `/explorer` from {{lb.explorer.score}} to {{lo.explorer.score}}. The measurements also caught two regressions that the optimisations themselves had introduced or exposed. This confirms the main lesson of the assignment: an optimisation is only finished when it has been measured.

---

**Profiling screenshots** (React DevTools Profiler, Chrome Performance panel, Lighthouse reports, the baseline UI) are collected in [`SCREENSHOTS.md`](SCREENSHOTS.md); the full Lighthouse reports are in `perf/reports/`.

## Appendix — Reproducing the results

`perf/README.md` lists the commands. In short: build each version (`vite build` and `vite build --mode profiling`), run `perf/bench.mjs`, `perf/lighthouse.mjs` and `perf/bundle.mjs` on each build, and run `perf/compare.mjs` to generate the full tables (`perf/results/SUMMARY.md`). Raw results of every run are in `perf/results/*.json`, and the median Lighthouse reports are in `perf/reports/`.
