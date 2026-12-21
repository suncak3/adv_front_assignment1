import { Profiler, type ReactNode } from 'react';
import { PERF_ENABLED, recordCommit } from './perf';

/**
 * Wraps a subtree in React's <Profiler> when the profiling build is active.
 * Records the same data the React DevTools Profiler shows (commit duration per subtree).
 */
export function PerfProfiler({ id, children }: { id: string; children: ReactNode }) {
  if (!PERF_ENABLED) return <>{children}</>;
  return (
    <Profiler id={id} onRender={recordCommit}>
      {children}
    </Profiler>
  );
}
