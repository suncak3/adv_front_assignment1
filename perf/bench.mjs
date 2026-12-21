/**
 * Interaction benchmark for the Evidence explorer.
 *
 *   npm run build:profile                 # production build with React profiling enabled
 *   node perf/bench.mjs --dist dist-profile --label optimized [--runs 5] [--size 5000] [--cpu 1]
 *
 * For each run a fresh browser context signs in, opens /explorer and replays the same script:
 * load -> type a search query -> clear it -> select a row -> flag a row -> sort -> scroll -> open insights.
 * The CPU can be slowed down with --cpu N (DevTools CPU throttling); the default is the unthrottled machine.
 *
 * Measured per scenario:
 * - interaction latency from the Event Timing API (what INP is built on), worst and mean;
 * - long tasks and Total Blocking Time;
 * - React commits from <Profiler> (count, total and worst actualDuration);
 * - how many times each instrumented component rendered;
 * - for load: time until the table is painted, DOM size and JS heap after GC;
 * - for scroll: frame times while scrolling the grid.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { args, launchChrome, login, median, round, sleep } from './lib/common.mjs';
import { startServer } from './lib/server.mjs';

const opts = args({ dist: 'dist-profile', label: 'run', runs: 5, size: 5000, cpu: 1, port: 4610, query: 'invoice' });

const INSTRUMENT = () => {
  window.__events = [];
  window.__longtasks = [];
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) window.__events.push({ name: e.name, start: e.startTime, duration: e.duration, id: e.interactionId });
  }).observe({ type: 'event', durationThreshold: 16, buffered: true });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) window.__longtasks.push({ start: e.startTime, duration: e.duration });
  }).observe({ type: 'longtask', buffered: true });
  // first time any grid row reaches the DOM, and the frame after it (≈ first paint of the table)
  const mo = new MutationObserver(() => {
    if (window.__tableAt || !document.querySelector('[data-row-id]')) return;
    window.__tableAt = performance.now();
    requestAnimationFrame(() => setTimeout(() => (window.__tablePaintedAt = performance.now())));
    mo.disconnect();
  });
  document.addEventListener('DOMContentLoaded', () => mo.observe(document.body, { childList: true, subtree: true }));
};

/**
 * Waits until the page is idle: no long task AND no React rendering activity for `quietMs`.
 * Long tasks alone are not enough: concurrent rendering (useDeferredValue) works in ~5 ms
 * slices that never form a long task, so a background render could otherwise spill into
 * the next scenario. Render counters and commits reveal that activity.
 */
async function waitQuiet(page, quietMs = 700) {
  await sleep(250);
  await page.waitForFunction(
    (q) => {
      const p = window.__perf;
      const activity = (p ? Object.values(p.renders).reduce((a, b) => a + b, 0) + p.commits.length : 0) + window.__longtasks.length;
      const now = performance.now();
      if (activity !== window.__quietActivity) {
        window.__quietActivity = activity;
        window.__quietSince = now;
      }
      const lt = window.__longtasks.at(-1);
      const busyUntil = Math.max(window.__quietSince ?? 0, lt ? lt.start + lt.duration : 0);
      return now - busyUntil > q;
    },
    { polling: 50, timeout: 180_000 },
    quietMs,
  );
}

/** Runs `action`, waits until the main thread is quiet and collects everything that happened since. */
async function measure(page, action) {
  const t0 = await page.evaluate(() => {
    window.__perf?.reset();
    return performance.now();
  });
  await action();
  await waitQuiet(page);
  return page.evaluate((t0) => {
    const byInteraction = new Map();
    for (const e of window.__events) {
      if (e.start < t0 || !e.id) continue;
      byInteraction.set(e.id, Math.max(byInteraction.get(e.id) ?? 0, e.duration));
    }
    const latencies = [...byInteraction.values()];
    const tasks = window.__longtasks.filter((t) => t.start >= t0);
    const commits = window.__perf?.commits ?? [];
    return {
      interactions: latencies.length,
      worstInteractionMs: latencies.length ? Math.max(...latencies) : 0,
      meanInteractionMs: latencies.length ? latencies.reduce((a, b) => a + b, 0) / latencies.length : 0,
      longTasks: tasks.length,
      longTaskMs: tasks.reduce((a, t) => a + t.duration, 0),
      tbtMs: tasks.reduce((a, t) => a + Math.max(0, t.duration - 50), 0),
      commits: commits.length,
      commitTotalMs: commits.reduce((a, c) => a + c.actualDuration, 0),
      commitMaxMs: commits.reduce((a, c) => Math.max(a, c.actualDuration), 0),
      renders: { ...(window.__perf?.renders ?? {}) },
    };
  }, t0);
}

/** Real (trusted) mouse click on the first element matching `selector` whose text contains `text`. */
async function clickByText(page, selector, text) {
  for (const handle of await page.$$(selector)) {
    if ((await handle.evaluate((el) => el.textContent)).includes(text)) return handle.click();
  }
  throw new Error(`No ${selector} with text "${text}"`);
}

async function heapAndDom(client) {
  await client.send('HeapProfiler.collectGarbage');
  const { metrics } = await client.send('Performance.getMetrics');
  const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
  return { jsHeapMB: m.JSHeapUsedSize / 1024 / 1024, domNodes: m.Nodes };
}

async function runOnce(browser, baseUrl, i) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.evaluateOnNewDocument(INSTRUMENT);
  const client = await page.createCDPSession();
  await client.send('Performance.enable');
  await login(page, baseUrl);
  await page.emulateCPUThrottling(opts.cpu);

  const result = {};

  /* ---- load ---- */
  await page.goto(`${baseUrl}/explorer?size=${opts.size}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-row-id]', { timeout: 180_000 });
  await waitQuiet(page);
  const load = await page.evaluate(() => {
    const ready = window.__perf.marks.dataReady;
    const mount = window.__perf.commits.filter((c) => c.commitTime <= ready).at(-1);
    const tasks = window.__longtasks;
    return {
      tableInDomMs: window.__tableAt,
      tablePaintedMs: window.__tablePaintedAt,
      mountRenderMs: mount?.actualDuration ?? null,
      mountWallMs: mount ? mount.commitTime - mount.startTime : null,
      longTaskMs: tasks.reduce((a, t) => a + t.duration, 0),
      tbtMs: tasks.reduce((a, t) => a + Math.max(0, t.duration - 50), 0),
      worstLongTaskMs: tasks.reduce((a, t) => Math.max(a, t.duration), 0),
      rowsInDom: document.querySelectorAll('[data-row-id]').length,
      rowRenders: window.__perf.renders.EvidenceGridRow ?? 0,
    };
  });
  result.load = { ...load, ...(await heapAndDom(client)) };

  /* ---- typing a search query, one key at a time ---- */
  const search = 'input[aria-label="Search evidence"]';
  result.typing = await measure(page, () => page.type(search, opts.query, { delay: 120 }));
  result.typing.matchingRows = await page.evaluate(() => document.querySelector('.stat-tile__value')?.textContent);
  result.clearSearch = await measure(page, async () => {
    await page.click(search, { count: 3 });
    await page.keyboard.press('Backspace');
  });

  /* ---- select a row (opens the details panel) ---- */
  // rows are addressed by DOM order (the n-th row on screen), which works for plain and virtualised grids
  result.selectRow = await measure(page, async () => (await page.$$('[data-row-id]'))[5].click());

  /* ---- flag a row ---- */
  result.toggleFlag = await measure(page, async () => (await page.$$('[data-row-id] .egrid__flag'))[2].click());

  /* ---- sort by reliability ---- */
  result.sort = await measure(page, () => clickByText(page, '.egrid__sort', 'Reliability'));

  /* ---- scroll the grid ---- */
  result.scroll = await page.evaluate(async () => {
    const el = document.querySelector('[data-testid="egrid-body"]');
    el.scrollTop = 0;
    await new Promise((r) => setTimeout(r, 300));
    const t0 = performance.now();
    const frames = [];
    let last = performance.now();
    for (let k = 0; k < 120; k++) {
      el.scrollTop += 140;
      await new Promise((r) => requestAnimationFrame(r));
      const now = performance.now();
      frames.push(now - last);
      last = now;
    }
    const tasks = window.__longtasks.filter((t) => t.start >= t0);
    const sorted = [...frames].sort((a, b) => a - b);
    return {
      avgFrameMs: frames.reduce((a, b) => a + b, 0) / frames.length,
      p95FrameMs: sorted[Math.floor(sorted.length * 0.95)],
      jankyFrames: frames.filter((f) => f > 50).length,
      longTaskMs: tasks.reduce((a, t) => a + t.duration, 0),
    };
  });
  await waitQuiet(page);

  /* ---- open the insights charts ---- */
  result.insights = await measure(page, async () => {
    await clickByText(page, 'button', 'Show insights');
    await page.waitForSelector('.explorer-insights svg.recharts-surface', { timeout: 60_000 });
  });

  await context.close();
  process.stdout.write(`  run ${i + 1}/${opts.runs} done\n`);
  return result;
}

/** Median of every numeric leaf across runs (render counters included). */
function summarise(runs) {
  const walk = (samples) => {
    const first = samples[0];
    if (typeof first === 'number' || first === null) return round(median(samples), 1);
    if (typeof first === 'string') return first;
    const out = {};
    const keys = new Set(samples.flatMap((s) => Object.keys(s ?? {})));
    for (const k of keys) out[k] = walk(samples.map((s) => s?.[k] ?? 0));
    return out;
  };
  return walk(runs);
}

const server = await startServer(opts.dist, opts.port);
const browser = await launchChrome();
console.log(`Benchmark "${opts.label}" - ${opts.dist}, ${opts.size} rows, CPU x${opts.cpu}, ${opts.runs} runs`);
const runs = [];
try {
  for (let i = 0; i < opts.runs; i++) runs.push(await runOnce(browser, server.url, i));
} finally {
  await browser.close();
  await server.close();
}

const report = {
  label: opts.label,
  date: new Date().toISOString(),
  config: { size: opts.size, cpuThrottling: opts.cpu, runs: opts.runs, query: opts.query },
  median: summarise(runs),
  runs,
};
await mkdir('perf/results', { recursive: true });
const file = `perf/results/bench-${opts.label}-${opts.size}.json`;
await writeFile(file, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.median, null, 2));
console.log(`saved ${file}`);
