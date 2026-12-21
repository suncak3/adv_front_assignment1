/// <reference types="vitest/config" />
import { defineConfig, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import { fileURLToPath, URL } from 'node:url';

/**
 * Build modes:
 * - production (default) - what users get;
 * - profiling - production build with react-dom's profiling bundle and VITE_PERF=true
 *   (see .env.profiling), used by perf/bench.mjs to read React <Profiler> timings;
 * - analyze - production build plus a bundle treemap in perf/reports/.
 */
export default defineConfig(({ mode }) => {
  const plugins: PluginOption[] = [react()];
  if (mode === 'analyze') {
    plugins.push(
      visualizer({
        filename: 'perf/reports/bundle-treemap.html',
        template: 'treemap',
        gzipSize: true,
        title: 'Evidentia bundle',
      }),
    );
  }

  return {
    plugins,
    resolve: {
      alias: [
        { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
        ...(mode === 'profiling' ? [{ find: /^react-dom\/client$/, replacement: 'react-dom/profiling' }] : []),
      ],
    },
    server: { port: 5173, open: true },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
    },
  };
});
