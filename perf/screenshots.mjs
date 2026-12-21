/**
 * Screenshots for the Assignment 2 report (docs/assignment2/images).
 *
 *   node perf/screenshots.mjs --baseline perf/.tmp/baseline --optimized perf/.tmp/optimized
 *
 * - the explorer UI of both versions (with a selected row, the details panel and the insights);
 * - the bundle treemaps produced by `npm run build:analyze`;
 * - the summary section of the median Lighthouse reports.
 */
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { args, launchChrome, login, sleep } from './lib/common.mjs';
import { startServer } from './lib/server.mjs';

const opts = args({ baseline: 'perf/.tmp/baseline', optimized: 'perf/.tmp/optimized', out: 'docs/assignment2/images' });
await mkdir(opts.out, { recursive: true });
const browser = await launchChrome();

async function explorer(dist, port, name) {
  const server = await startServer(dist, port);
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await login(page, server.url);
  await page.goto(`${server.url}/explorer?size=5000`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-row-id]', { timeout: 120_000 });
  await sleep(1500);
  (await page.$$('[data-row-id]'))[2].click();
  await sleep(1500);
  await page.screenshot({ path: `${opts.out}/${name}.png` });
  await context.close();
  await server.close();
}

async function htmlFile(file, name, { width = 1440, height = 900, wait = 2500, clip } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width, height });
  await page.goto(pathToFileURL(resolve(file)).href, { waitUntil: 'load' });
  await sleep(wait);
  await page.screenshot({ path: `${opts.out}/${name}.png`, clip });
  await page.close();
}

await explorer(opts.optimized, 4710, 'explorer');
await explorer(opts.baseline, 4711, 'explorer-baseline');
for (const v of ['baseline', 'optimized']) {
  await htmlFile(`perf/reports/bundle-treemap-${v}.html`, `treemap-${v}`, { width: 1400, height: 800 });
  for (const p of ['login', 'explorer']) {
    await htmlFile(`perf/reports/lighthouse-${v}-${p}.html`, `lighthouse-${v}-${p}`, { width: 900, height: 1100, clip: { x: 0, y: 0, width: 900, height: 1100 } });
  }
}
await browser.close();
console.log(`saved to ${opts.out}`);
