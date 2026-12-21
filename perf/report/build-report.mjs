/**
 * Builds the Assignment 2 documents from perf/results/*.json:
 *   docs/assignment2/REPORT.md       technical report (from REPORT.template.md)
 *   docs/assignment2/SCREENSHOTS.md  profiling screenshots with captions
 * and, with --pdf, REPORT.pdf and SCREENSHOTS.pdf next to them.
 *
 *   node perf/report/build-report.mjs [--pdf]
 *
 * Every number in the report is a {{token}} resolved from the measurements, so the text
 * can never drift from them:
 *   {{b5.load.domNodes}}        bench median: b|s1|s2|o + size (2, 5, 10 thousand rows; s1/s2 are 5k)
 *   {{lb.explorer.tbtMs}}       lighthouse median: lb, ls1, ls2, lo, llazy (all routes lazy)
 *   {{bo.initialJsGzipKB|1}}    bundle: bb, bs1, bs2, bo; "|1" = one decimal
 *   {{pct A B}}                 improvement of B over A in percent, (A - B) / A
 *   {{diff A B|1}}              B - A
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const R = 'perf/results';
const OUT = 'docs/assignment2';
const load = (f) => JSON.parse(readFileSync(`${R}/${f}`, 'utf8'));

const sources = {
  b2: load('bench-baseline-2000.json').median,
  b5: load('bench-baseline-5000.json').median,
  b10: load('bench-baseline-10000.json').median,
  s1: load('bench-s1-memo-5000.json').median,
  s2: load('bench-s2-virtual-5000.json').median,
  o2: load('bench-optimized-2000.json').median,
  o5: load('bench-optimized-5000.json').median,
  o10: load('bench-optimized-10000.json').median,
  lb: load('lighthouse-baseline.json').median,
  ls1: load('lighthouse-s1-memo.json').median,
  ls2: load('lighthouse-s2-virtual.json').median,
  lo: load('lighthouse-optimized.json').median,
  llazy: load('lighthouse-optimized-lazy-login.json').median,
  bb: load('bundle-baseline.json'),
  bs1: load('bundle-s1-memo.json'),
  bs2: load('bundle-s2-virtual.json'),
  bo: load('bundle-optimized.json'),
};

function value(path) {
  const [src, ...keys] = path.split('.');
  let v = sources[src];
  for (const k of keys) v = v?.[k];
  // a component that never rendered has no counter: 0 renders
  if (v === undefined && path.includes('.renders.')) return 0;
  if (typeof v !== 'number') throw new Error(`{{${path}}} is not a number (${v})`);
  return v;
}

const fmt = (n, digits = 0) => n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

function resolveToken(raw) {
  const [expr, digitsRaw] = raw.trim().split('|');
  const digits = digitsRaw === undefined ? undefined : Number(digitsRaw);
  const parts = expr.trim().split(/\s+/);
  if (parts[0] === 'pct') {
    const [a, b] = [value(parts[1]), value(parts[2])];
    return `${fmt(((a - b) / a) * 100, digits ?? 1)}%`;
  }
  if (parts[0] === 'diff') return fmt(value(parts[2]) - value(parts[1]), digits ?? 0);
  return fmt(value(parts[0]), digits ?? 0);
}

/** "{{pct …}}", "{{diff …}}" or "{{<source>.<path>[|digits]}}"; anything else (JSX `{{ a, b }}` in code) stays as is. */
function fill(text) {
  return text.replace(/\{\{([^{}]+)\}\}/g, (whole, raw) => {
    const t = raw.trim();
    const isToken = /^(pct|diff) /.test(t) || (/^[a-z]+\d*\.[\w.]+(\|\d)?$/.test(t) && t.split('.')[0] in sources);
    return isToken ? resolveToken(t) : whole;
  });
}

/* ---------- report ---------- */
const report = fill(readFileSync('perf/report/REPORT.template.md', 'utf8'));
writeFileSync(`${OUT}/REPORT.md`, report);
console.log(`saved ${OUT}/REPORT.md (${report.split(/\s+/).length} words)`);

/* ---------- screenshots ---------- */
const SHOTS = [
  ['React DevTools Profiler', [
    ['devtools-profiler-baseline', 'Baseline: typing "invoice". The commit shown takes 249.9 ms: 72.2 ms in EvidenceExplorerContainer itself (filtering, sorting and summarising inline) and 177.5 ms in EvidenceGrid, which re-renders every row. Nothing in the tree is memoised, so the whole subtree renders on each keystroke.'],
    ['devtools-profiler-optimized', 'Optimised: the same keystrokes. The commit shown takes 5.3 ms in total (EvidenceExplorerContainer 1.9 ms); under the virtualised List only the rows in the viewport render, and memoised parts of the tree are skipped (grey, hatched).'],
  ]],
  ['Chrome DevTools — Performance panel', [
    ['devtools-performance-baseline', 'Baseline: typing "invoice". The panel reports INP 1,425 ms; every keystroke is a long task (red corner) of several hundred milliseconds spent in React rendering (perf…Root / flush…) and layout of the full grid. Scripting 1,586 ms and rendering 665 ms in a 3.7 s recording.'],
    ['devtools-performance-optimized', 'Optimised: the same input. INP 43 ms and no long tasks while typing; scripting 106 ms and rendering 62 ms in a 4.5 s recording. Captured in a regular Chrome profile, so extensions appear in the third-party list; they do not touch the page’s main-thread work shown here.'],
  ]],
  ['Lighthouse (mobile preset)', [
    ['lighthouse-baseline-explorer', `Baseline, /explorer: score {{lb.explorer.score}}, TBT {{lb.explorer.tbtMs}} ms.`],
    ['lighthouse-optimized-explorer', `Optimised, /explorer: score {{lo.explorer.score}}, TBT {{lo.explorer.tbtMs}} ms, CLS {{lo.explorer.cls|2}}.`],
    ['lighthouse-baseline-login', `Baseline, /login: score {{lb.login.score}}; the single bundle carries {{lb.login.unusedJsKB}} KB of JavaScript the page does not use.`],
    ['lighthouse-optimized-login', `Optimised, /login: score {{lo.login.score}}, {{lo.login.unusedJsKB}} KB of unused JavaScript.`],
  ]],
  ['Bundle analysis (rollup-plugin-visualizer)', [
    ['treemap-baseline', 'Baseline: one {{bb.initialJsGzipKB|1}} KB (gzip) chunk with the whole application, recharts, d3 and lodash included.'],
    ['treemap-optimized', 'Optimised: vendor chunks, an entry chunk with the app shell only, and one chunk per route; recharts sits in the chunk shared by the dashboard and the lazy insight charts.'],
  ]],
  ['The explorer, before and after', [
    ['explorer-baseline', 'Baseline: the same UI, with every one of the 5,000 rows in the DOM ({{b5.load.domNodes}} nodes).'],
    ['explorer', 'Optimised: virtualised grid, about {{o5.load.rowsInDom}} rows in the DOM ({{o5.load.domNodes}} nodes).'],
  ]],
];

let n = 0;
let shots = '# Assignment 2 — Performance profiling screenshots\n\nCompanion to [REPORT.md](REPORT.md). Baseline = branch `a2-baseline`, optimised = `main`; dataset of 5,000 evidence items.\n';
const missing = [];
for (const [section, items] of SHOTS) {
  const present = items.filter(([file]) => existsSync(`${OUT}/images/${file}.png`));
  missing.push(...items.filter((i) => !present.includes(i)).map(([f]) => f));
  if (!present.length) continue;
  shots += `\n## ${section}\n`;
  for (const [file, caption] of present) shots += `\n![${file}](images/${file}.png)\n\n*Figure S${++n} — ${fill(caption)}*\n`;
}
writeFileSync(`${OUT}/SCREENSHOTS.md`, shots);
console.log(`saved ${OUT}/SCREENSHOTS.md (${n} figures${missing.length ? `; missing: ${missing.join(', ')}` : ''})`);

/* ---------- PDF ---------- */
if (process.argv.includes('--pdf')) {
  const { marked } = await import('marked');
  const { launchChrome } = await import('../lib/common.mjs');
  const css = `
  @page { size: A4; margin: 13mm 14mm 14mm 14mm; }
  body { font-family: 'Segoe UI', system-ui, sans-serif; font-size: 9.4pt; line-height: 1.4; color: #14181f; }
  h1 { font-size: 15pt; margin: 0 0 5pt; line-height: 1.2; }
  h2 { font-size: 12pt; margin: 11pt 0 4pt; border-bottom: 1px solid #dde1e6; padding-bottom: 2pt; break-after: avoid; }
  h3 { font-size: 10.2pt; margin: 8pt 0 3pt; break-after: avoid; }
  p, li { margin: 0 0 4pt; } ul, ol { padding-left: 15pt; margin: 0 0 5pt; }
  table { border-collapse: collapse; width: 100%; margin: 3pt 0 6pt; font-size: 8pt; break-inside: avoid; }
  th, td { border-bottom: 1px solid #dde1e6; padding: 1.8pt 4pt; text-align: left; vertical-align: top; }
  th { background: #f1f3f5; font-weight: 600; }
  td:not(:first-child), th:not(:first-child) { text-align: right; }
  td:has(img) { text-align: center; border: 0; padding: 0 3pt; width: 50%; }
  code { font-family: Consolas, monospace; font-size: 8pt; background: #f1f3f5; padding: 0 2pt; border-radius: 2pt; }
  pre { background: #f6f8fa; border: 1px solid #e4e7eb; padding: 5pt 7pt; font-size: 7.6pt; line-height: 1.3; white-space: pre-wrap; break-inside: avoid; margin: 3pt 0 6pt; }
  pre code { background: none; padding: 0; }
  img { max-width: 100%; display: block; margin: 4pt auto 2pt; border: 1px solid #dde1e6; break-inside: avoid; }
  p:has(> img) { break-inside: avoid; margin: 0; }
  em { color: #5b6470; }
  hr { border: 0; border-top: 1px solid #dde1e6; margin: 6pt 0; }`;
  const browser = await launchChrome();
  for (const [name, md, extra] of [
    ['REPORT', report, 'img[alt="Evidence explorer"] { width: 82%; }'],
    ['SCREENSHOTS', shots, 'img { max-height: 118mm; width: auto; } h2 { break-before: auto; }'],
  ]) {
    const html = `<!doctype html><html><head><meta charset="utf-8"><base href="${pathToFileURL(resolve(OUT)).href}/"><style>${css}${extra}</style></head><body>${marked.parse(md)}</body></html>`;
    const file = resolve(`perf/.tmp/${name}.html`);
    writeFileSync(file, html);
    const page = await browser.newPage();
    await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
    await page.pdf({
      path: `${OUT}/${name}.pdf`,
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: '<div style="font-size:7px;color:#8a929d;width:100%;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    });
    await page.close();
    const pages = (readFileSync(`${OUT}/${name}.pdf`, 'latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    console.log(`saved ${OUT}/${name}.pdf (${pages} pages)`);
  }
  await browser.close();
}
