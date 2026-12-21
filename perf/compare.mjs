/**
 * Builds before/after comparison tables (Markdown) from perf/results/*.json.
 *
 *   node perf/compare.mjs [--labels baseline,s1-memo,s2-virtual,optimized] [--size 5000]
 *
 * The first label is the reference; "Δ" is the change of the last label against it:
 * improvement % = (reference - optimised) / reference * 100 for lower-is-better metrics.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { args } from './lib/common.mjs';

const opts = args({ labels: 'baseline,s1-memo,s2-virtual,optimized', size: 5000, out: 'perf/results/SUMMARY.md' });
const labels = String(opts.labels).split(',');
const read = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null);

const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
const fmt = (v, digits = 0) => (v == null ? '–' : Number(v).toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits }));

/** Improvement in percent: positive = better, negative = regression. */
function improvement(ref, val, higherIsBetter = false) {
  if (ref == null || val == null || ref === 0) return '–';
  const pct = ((higherIsBetter ? val - ref : ref - val) / Math.abs(ref)) * 100;
  return `${pct.toFixed(1)}%`;
}

function table(title, sources, rows) {
  const present = sources.filter((s) => s.data);
  if (!present.length) return '';
  let md = `### ${title}\n\n| Metric | ${present.map((s) => s.label).join(' | ')} | Improvement |\n|---|${present.map(() => '---:').join('|')}|---:|\n`;
  for (const [name, path, digits = 0, higherIsBetter = false] of rows) {
    // a component that never rendered has no counter at all: that is 0 renders, not a missing value
    const values = present.map((s) => get(s.data, path) ?? (path.includes('.renders.') ? 0 : undefined));
    md += `| ${name} | ${values.map((v) => fmt(v, digits)).join(' | ')} | ${improvement(values[0], values.at(-1), higherIsBetter)} |\n`;
  }
  return md + '\n';
}

const bench = (size) => labels.map((label) => ({ label, data: read(`perf/results/bench-${label}-${size}.json`)?.median }));
const lighthouse = labels.map((label) => ({ label, data: read(`perf/results/lighthouse-${label}.json`)?.median }));
const bundles = labels.map((label) => ({ label, data: read(`perf/results/bundle-${label}.json`) }));

let md = `# Performance comparison\n\nGenerated ${new Date().toISOString()} by perf/compare.mjs. Values are medians; "Improvement" compares the last column with the first (positive = better).\n\n`;

md += `## Rendering and interaction (${opts.size} rows, perf/bench.mjs)\n\n`;
const b = bench(opts.size);
md += table('Initial render of the explorer', b, [
  ['Table painted after navigation, ms', 'load.tablePaintedMs'],
  ['React render of the table (Profiler), ms', 'load.mountRenderMs', 1],
  ['Total Blocking Time during load, ms', 'load.tbtMs'],
  ['Longest task, ms', 'load.worstLongTaskMs'],
  ['Grid rows rendered', 'load.rowRenders'],
  ['DOM nodes', 'load.domNodes'],
  ['JS heap after GC, MB', 'load.jsHeapMB', 1],
]);
md += table('Typing a 7-letter search query', b, [
  ['Worst interaction latency (INP), ms', 'typing.worstInteractionMs'],
  ['Mean interaction latency, ms', 'typing.meanInteractionMs'],
  ['Total Blocking Time, ms', 'typing.tbtMs'],
  ['React commit time, total ms', 'typing.commitTotalMs', 1],
  ['Row component renders', 'typing.renders.EvidenceGridRow'],
]);
md += table('Clearing the search (all rows come back)', b, [
  ['Worst interaction latency, ms', 'clearSearch.worstInteractionMs'],
  ['Total Blocking Time, ms', 'clearSearch.tbtMs'],
  ['React commit time, ms', 'clearSearch.commitTotalMs', 1],
  ['Row component renders', 'clearSearch.renders.EvidenceGridRow'],
]);
md += table('Selecting a row', b, [
  ['Interaction latency, ms', 'selectRow.worstInteractionMs'],
  ['React commit time, ms', 'selectRow.commitTotalMs', 1],
  ['Row component renders', 'selectRow.renders.EvidenceGridRow'],
]);
md += table('Flagging a row', b, [
  ['Interaction latency, ms', 'toggleFlag.worstInteractionMs'],
  ['React commit time, ms', 'toggleFlag.commitTotalMs', 1],
  ['Row component renders', 'toggleFlag.renders.EvidenceGridRow'],
]);
md += table('Sorting by reliability', b, [
  ['Interaction latency, ms', 'sort.worstInteractionMs'],
  ['Total Blocking Time, ms', 'sort.tbtMs'],
  ['React commit time, ms', 'sort.commitTotalMs', 1],
  ['Row component renders', 'sort.renders.EvidenceGridRow'],
]);
md += table('Scrolling the grid (120 steps of 140 px)', b, [
  ['Average frame time, ms', 'scroll.avgFrameMs', 1],
  ['95th percentile frame time, ms', 'scroll.p95FrameMs', 1],
  ['Frames longer than 50 ms', 'scroll.jankyFrames'],
  ['Long-task time while scrolling, ms', 'scroll.longTaskMs'],
]);
md += table('Opening the insight charts', b, [
  ['Interaction latency, ms', 'insights.worstInteractionMs'],
  ['Total Blocking Time, ms', 'insights.tbtMs'],
  ['React commit time, ms', 'insights.commitTotalMs', 1],
]);

md += `## Scaling with dataset size (worst typing latency / load TBT, ms)\n\n| Rows | ${labels.join(' | ')} |\n|---:|${labels.map(() => '---:').join('|')}|\n`;
for (const size of [2000, 5000, 10000]) {
  const s = bench(size);
  md += `| ${size.toLocaleString('en-US')} | ${s.map((x) => (x.data ? `${fmt(get(x.data, 'typing.worstInteractionMs'))} / ${fmt(get(x.data, 'load.tbtMs'))}` : '–')).join(' | ')} |\n`;
}
md += '\n';

md += `## Loading (Lighthouse, mobile preset, median of runs)\n\n`;
for (const pageName of ['login', 'explorer']) {
  const src = lighthouse.map((s) => ({ label: s.label, data: s.data?.[pageName] }));
  md += table(`/${pageName}`, src, [
    ['Performance score', 'score', 0, true],
    ['First Contentful Paint, ms', 'fcpMs'],
    ['Largest Contentful Paint, ms', 'lcpMs'],
    ['Total Blocking Time, ms', 'tbtMs'],
    ['Speed Index, ms', 'speedIndexMs'],
    ['JavaScript transferred, KB', 'scriptKB', 1],
    ['Unused JavaScript, KB', 'unusedJsKB', 1],
    ['Main-thread work, ms', 'mainThreadMs'],
  ]);
}

md += `## Bundle (perf/bundle.mjs)\n\n`;
md += table('Production build', bundles, [
  ['JS chunks', 'jsChunks'],
  ['Initial JS (raw), KB', 'initialJsRawKB', 1],
  ['Initial JS (gzip), KB', 'initialJsGzipKB', 1],
  ['Total JS (gzip), KB', 'totalJsGzipKB', 1],
  ['Largest chunk (gzip), KB', 'largestChunk.gzipKB', 1],
]);

writeFileSync(opts.out, md);
console.log(md);
console.log(`saved ${opts.out}`);
