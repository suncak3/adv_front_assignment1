/**
 * Builds docs/assignment2/REPORT.md (and REPORT.pdf with --pdf) from REPORT.template.md.
 *
 *   node perf/report/build-report.mjs [--pdf]
 *
 * Every number in the report is a {{token}} resolved from perf/results/*.json, so the text
 * can never drift from the measurements:
 *   {{b5.load.domNodes}}        bench median: b|s1|s2|o + size (2, 5, 10 thousand rows; s1/s2 are 5k)
 *   {{lb.explorer.tbtMs}}       lighthouse median: lb, ls1, ls2, lo, llazy (all routes lazy)
 *   {{bo.initialJsGzipKB|1}}    bundle: bb, bs1, bs2, bo; "|1" = one decimal
 *   {{pct A B}}                 improvement of B over A in percent, (A - B) / A
 *   {{diff A B|1}}              B - A
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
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
  if (v === undefined) throw new Error(`unknown source in {{${path}}}`);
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

const CAPTIONS = {
  'devtools-profiler-baseline': 'React DevTools Profiler, baseline: one keystroke in the search box - a single commit re-renders every EvidenceGridRow.',
  'devtools-profiler-optimized': 'React DevTools Profiler, optimised: the same keystroke - only the toolbar renders urgently; the deferred commit renders the visible rows.',
  'devtools-performance-baseline': 'Chrome DevTools Performance panel, baseline: one keystroke produces a long task dominated by rendering, style and layout of the full grid.',
  'devtools-performance-optimized': 'Chrome DevTools Performance panel, optimised: the same keystroke fits within a frame.',
  'lighthouse-baseline-explorer': 'Lighthouse, /explorer, baseline.',
  'lighthouse-optimized-explorer': 'Lighthouse, /explorer, optimised.',
  'explorer-baseline': 'Baseline explorer: identical UI, every one of the 5,000 rows is in the DOM.',
};

function screenshots() {
  const dir = `${OUT}/images`;
  const files = existsSync(dir) ? readdirSync(dir).map((f) => f.replace(/\.png$/, '')) : [];
  const shown = Object.keys(CAPTIONS).filter((k) => files.includes(k));
  return shown
    .map((k, i) => `![${CAPTIONS[k]}](images/${k}.png)\n\n*Figure A${i + 1} — ${CAPTIONS[k]}*`)
    .join('\n\n');
}

const template = readFileSync('perf/report/REPORT.template.md', 'utf8');
const md = template.replace('{{screenshots}}', screenshots()).replace(/\{\{([^}]+)\}\}/g, (_, t) => resolveToken(t));
writeFileSync(`${OUT}/REPORT.md`, md);
console.log(`saved ${OUT}/REPORT.md (${md.split(/\s+/).length} words)`);

if (process.argv.includes('--pdf')) {
  const { marked } = await import('marked');
  const { launchChrome } = await import('../lib/common.mjs');
  const body = marked.parse(md);
  const html = `<!doctype html><html><head><meta charset="utf-8"><base href="${pathToFileURL(resolve(OUT)).href}/">
<style>
  @page { size: A4; margin: 16mm 15mm 16mm 15mm; }
  body { font-family: 'Segoe UI', system-ui, sans-serif; font-size: 10pt; line-height: 1.45; color: #14181f; }
  h1 { font-size: 17pt; margin: 0 0 6pt; line-height: 1.2; }
  h2 { font-size: 13pt; margin: 14pt 0 5pt; border-bottom: 1px solid #dde1e6; padding-bottom: 2pt; break-after: avoid; }
  h3 { font-size: 11pt; margin: 10pt 0 4pt; break-after: avoid; }
  p, li { margin: 0 0 5pt; } ul, ol { padding-left: 16pt; margin: 0 0 6pt; }
  table { border-collapse: collapse; width: 100%; margin: 4pt 0 8pt; font-size: 8.6pt; break-inside: avoid; }
  th, td { border-bottom: 1px solid #dde1e6; padding: 2.5pt 5pt; text-align: left; vertical-align: top; }
  th { background: #f1f3f5; font-weight: 600; }
  td:not(:first-child), th:not(:first-child) { text-align: right; }
  code { font-family: Consolas, monospace; font-size: 8.6pt; background: #f1f3f5; padding: 0 2pt; border-radius: 2pt; }
  pre { background: #f6f8fa; border: 1px solid #e4e7eb; padding: 6pt 8pt; font-size: 8pt; line-height: 1.35; white-space: pre-wrap; break-inside: avoid; }
  pre code { background: none; padding: 0; }
  img { max-width: 100%; display: block; margin: 6pt auto 2pt; border: 1px solid #dde1e6; break-inside: avoid; }
  em { color: #5b6470; } p:has(> img) { break-inside: avoid; }
  hr { border: 0; border-top: 1px solid #dde1e6; margin: 8pt 0; }
</style></head><body>${body}</body></html>`;
  writeFileSync(`${OUT}/.report.html`, html);
  const browser = await launchChrome();
  const page = await browser.newPage();
  await page.goto(pathToFileURL(resolve(`${OUT}/.report.html`)).href, { waitUntil: 'load' });
  await page.pdf({
    path: `${OUT}/REPORT.pdf`,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-size:8px;color:#8a929d;width:100%;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
  });
  await browser.close();
  console.log(`saved ${OUT}/REPORT.pdf`);
}
