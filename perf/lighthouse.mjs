/**
 * Lighthouse (performance category) for the production build.
 *
 *   npm run build
 *   node perf/lighthouse.mjs --dist dist --label optimized [--runs 3]
 *
 * Audits two pages: /login (first visit, public) and /explorer (signed-in, 5,000 rows).
 * Lighthouse defaults are kept: mobile form factor with simulated Slow 4G + 4x CPU throttling.
 * The median run by performance score is kept, and its HTML report is saved in perf/reports/.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import lighthouse from 'lighthouse';
import { args, launchChrome, login, median, round } from './lib/common.mjs';
import { startServer } from './lib/server.mjs';

const opts = args({ dist: 'dist', label: 'run', runs: 3, port: 4620, size: 5000 });

const PAGES = [
  { name: 'login', path: '/login', auth: false },
  { name: 'explorer', path: `/explorer?size=${opts.size}`, auth: true },
];

function extract(lhr) {
  const a = lhr.audits;
  const scripts = a['resource-summary']?.details?.items?.find((i) => i.resourceType === 'script');
  const total = a['resource-summary']?.details?.items?.find((i) => i.resourceType === 'total');
  return {
    score: Math.round(lhr.categories.performance.score * 100),
    fcpMs: a['first-contentful-paint'].numericValue,
    lcpMs: a['largest-contentful-paint'].numericValue,
    tbtMs: a['total-blocking-time'].numericValue,
    speedIndexMs: a['speed-index'].numericValue,
    cls: a['cumulative-layout-shift'].numericValue,
    scriptKB: scripts ? scripts.transferSize / 1024 : null,
    scriptRequests: scripts?.requestCount ?? null,
    totalKB: total ? total.transferSize / 1024 : null,
    unusedJsKB: (a['unused-javascript']?.details?.overallSavingsBytes ?? 0) / 1024,
    bootupMs: a['bootup-time']?.numericValue ?? null,
    mainThreadMs: a['mainthread-work-breakdown']?.numericValue ?? null,
    domSize: a['dom-size-insight']?.numericValue ?? a['dom-size']?.numericValue ?? null,
  };
}

const server = await startServer(opts.dist, opts.port);
const browser = await launchChrome();
await mkdir('perf/reports', { recursive: true });
await mkdir('perf/results', { recursive: true });
const summary = {};

try {
  for (const target of PAGES) {
    const runs = [];
    for (let i = 0; i < opts.runs; i++) {
      const context = await browser.createBrowserContext();
      const page = await context.newPage();
      if (target.auth) {
        await login(page, server.url);
        // keep the session (localStorage) but measure a cold load of the scripts
        const client = await page.createCDPSession();
        await client.send('Network.clearBrowserCache');
        await client.detach();
      }
      const result = await lighthouse(
        `${server.url}${target.path}`,
        { output: 'html', onlyCategories: ['performance'], disableStorageReset: target.auth, logLevel: 'error' },
        undefined,
        page,
      );
      runs.push({ metrics: extract(result.lhr), html: result.report });
      await context.close();
      process.stdout.write(`  ${target.name} run ${i + 1}/${opts.runs}: score ${runs.at(-1).metrics.score}\n`);
    }
    const sorted = [...runs].sort((a, b) => a.metrics.score - b.metrics.score);
    const mid = sorted[Math.floor(sorted.length / 2)];
    await writeFile(`perf/reports/lighthouse-${opts.label}-${target.name}.html`, mid.html);
    const keys = Object.keys(mid.metrics);
    summary[target.name] = Object.fromEntries(keys.map((k) => [k, round(median(runs.map((r) => r.metrics[k])), k === 'cls' ? 3 : 1)]));
  }
} finally {
  await browser.close();
  await server.close();
}

const file = `perf/results/lighthouse-${opts.label}.json`;
await writeFile(file, JSON.stringify({ label: opts.label, date: new Date().toISOString(), runs: opts.runs, median: summary }, null, 2));
console.log(JSON.stringify(summary, null, 2));
console.log(`saved ${file}`);
