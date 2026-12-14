import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { AsyncStatus } from '@/shared/types/async';
import { errorMessage } from '@/shared/lib/format';

interface State<T> {
  status: AsyncStatus;
  data: T | null;
  error: string | null;
}

type Action<T> = { type: 'start' } | { type: 'success'; data: T } | { type: 'failure'; error: string };

function reducer<T>(state: State<T>, action: Action<T>): State<T> {
  switch (action.type) {
    case 'start':
      // keep previous data while re-fetching (stale-while-revalidate)
      return { ...state, status: 'loading', error: null };
    case 'success':
      return { status: 'succeeded', data: action.data, error: null };
    case 'failure':
      return { ...state, status: 'failed', error: action.error };
  }
}

/**
 * Local (component-scoped) asynchronous state machine: idle -> loading -> succeeded | failed.
 * Used for server data that only one screen needs, so it does not belong in the global store.
 * Out-of-order responses are ignored, which keeps updates predictable.
 */
export function useAsync<T>(factory: () => Promise<T>, deps: readonly unknown[]) {
  const [state, dispatch] = useReducer(reducer<T>, { status: 'idle', data: null, error: null });
  const requestId = useRef(0);
  const factoryRef = useRef(factory);
  factoryRef.current = factory;

  const run = useCallback(async () => {
    const id = ++requestId.current;
    dispatch({ type: 'start' });
    try {
      const data = await factoryRef.current();
      if (id === requestId.current) dispatch({ type: 'success', data });
    } catch (e) {
      if (id === requestId.current) dispatch({ type: 'failure', error: errorMessage(e) });
    }
  }, []);

  useEffect(() => {
    void run();
    return () => {
      // invalidate the in-flight request on unmount / deps change (the ref is a counter, not a DOM node)
      // eslint-disable-next-line react-hooks/exhaustive-deps
      requestId.current++;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { ...state, reload: run, isLoading: state.status === 'loading' };
}
