/**
 * Measurement hooks used by the performance benchmark (perf/bench.mjs).
 *
 * They are active only in the "profiling" build (`npm run build:profile`, VITE_PERF=true),
 * which also swaps react-dom for its profiling bundle so <Profiler> reports timings in
 * production mode. In every other build PERF_ENABLED is the literal `false`, and the
 * minifier removes the calls.
 */
export const PERF_ENABLED = import.meta.env.VITE_PERF === 'true';

export interface CommitRecord {
  id: string;
  phase: 'mount' | 'update' | 'nested-update';
  actualDuration: number;
  baseDuration: number;
  startTime: number;
  commitTime: number;
}

export interface PerfStore {
  commits: CommitRecord[];
  /** render count per component name since the last reset */
  renders: Record<string, number>;
  marks: Record<string, number>;
  reset(): void;
}

declare global {
  interface Window {
    __perf?: PerfStore;
  }
}

function store(): PerfStore {
  if (!window.__perf) {
    const s: PerfStore = {
      commits: [],
      renders: {},
      marks: {},
      reset() {
        s.commits = [];
        s.renders = {};
        s.marks = {};
      },
    };
    window.__perf = s;
  }
  return window.__perf;
}

/** Counts how many times a component function body runs (i.e. how often it re-renders). */
export function countRender(name: string): void {
  if (!PERF_ENABLED) return;
  const s = store();
  s.renders[name] = (s.renders[name] ?? 0) + 1;
}

export function markPerf(name: string): void {
  if (!PERF_ENABLED) return;
  store().marks[name] = performance.now();
}

export function recordCommit(
  id: string,
  phase: CommitRecord['phase'],
  actualDuration: number,
  baseDuration: number,
  startTime: number,
  commitTime: number,
): void {
  store().commits.push({ id, phase, actualDuration, baseDuration, startTime, commitTime });
}
