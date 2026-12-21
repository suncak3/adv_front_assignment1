/**
 * Serves a built version for manual profiling in your own browser.
 *
 *   node perf/serve.mjs perf/.tmp/baseline-profile 4801
 *
 * Use the *-profile builds with React DevTools: its Profiler needs React's profiling build.
 */
import { startServer } from './lib/server.mjs';

const [dir = 'dist-profile', port = '4800'] = process.argv.slice(2);
const server = await startServer(dir, Number(port));
console.log(`${dir} -> ${server.url}  (Ctrl+C to stop)`);
