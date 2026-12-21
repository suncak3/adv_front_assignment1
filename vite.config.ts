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
    build: {
      rollupOptions: {
        output: {
          // Framework code changes far less often than application code: separate vendor
          // chunks keep their hash (and the browser cache) across application deploys.
          // recharts is left to Rollup, so it stays in the lazy chunks that need it.
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'vendor-react';
            if (/[\\/]node_modules[\\/](react-router|react-router-dom|cookie|set-cookie-parser)[\\/]/.test(id)) return 'vendor-router';
            if (/[\\/]node_modules[\\/](@reduxjs|redux|react-redux|immer|reselect|redux-thunk|use-sync-external-store)[\\/]/.test(id)) return 'vendor-state';
            return undefined;
          },
        },
      },
    },
    server: { port: 5173, open: true },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      css: false,
    },
  };
});
