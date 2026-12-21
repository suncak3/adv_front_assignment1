/**
 * Static analysis of a production build.
 *
 *   npm run build
 *   node perf/bundle.mjs --dist dist --label optimized
 *
 * "Initial JS" is what index.html makes the browser download before the app can start:
 * the entry module plus every <link rel="modulepreload">. All other chunks are loaded on demand.
 */
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { args, round } from './lib/common.mjs';

const opts = args({ dist: 'dist', label: 'run' });
const kb = (n) => round(n / 1024, 1);

const html = await readFile(join(opts.dist, 'index.html'), 'utf8');
const initial = new Set([...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map((m) => m[1]));

const files = (await readdir(join(opts.dist, 'assets'))).filter((f) => f.endsWith('.js') || f.endsWith('.css'));
const chunks = [];
for (const f of files) {
  const buf = await readFile(join(opts.dist, 'assets', f));
  chunks.push({ file: f, kind: f.endsWith('.css') ? 'css' : 'js', initial: initial.has(`assets/${f}`), rawKB: kb(buf.length), gzipKB: kb(gzipSync(buf, { level: 9 }).length) });
}
chunks.sort((a, b) => b.rawKB - a.rawKB);

const js = chunks.filter((c) => c.kind === 'js');
const sum = (list, key) => round(list.reduce((a, c) => a + c[key], 0), 1);
const report = {
  label: opts.label,
  jsChunks: js.length,
  initialJsChunks: js.filter((c) => c.initial).length,
  initialJsRawKB: sum(js.filter((c) => c.initial), 'rawKB'),
  initialJsGzipKB: sum(js.filter((c) => c.initial), 'gzipKB'),
  totalJsRawKB: sum(js, 'rawKB'),
  totalJsGzipKB: sum(js, 'gzipKB'),
  largestChunk: js[0],
  chunks,
};
await mkdir('perf/results', { recursive: true });
await writeFile(`perf/results/bundle-${opts.label}.json`, JSON.stringify(report, null, 2));
const { chunks: list, ...head } = report;
console.log(head);
console.table(list.filter((c) => c.kind === 'js').slice(0, 20));
