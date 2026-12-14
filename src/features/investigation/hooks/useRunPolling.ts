import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { usePolling } from '@/shared/hooks';
import { fetchRun, isRunActive, selectRunById } from '../model/investigationSlice';

const POLL_INTERVAL_MS = 1000;

/**
 * Keeps an investigation run fresh while the agents are working.
 * Polling stops automatically when the run reaches a terminal state.
 */
export function useRunPolling(runId: string | undefined) {
  const dispatch = useAppDispatch();
  const run = useAppSelector((s) => (runId ? selectRunById(s, runId) : undefined));
  const active = isRunActive(run);
  usePolling(() => runId && dispatch(fetchRun(runId)), POLL_INTERVAL_MS, active);
  return { run, active };
}
