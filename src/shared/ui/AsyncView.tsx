import type { ReactNode } from 'react';
import type { AsyncStatus } from '@/shared/types/async';
import { EmptyState, ErrorState, LoadingState } from './States';

interface AsyncViewProps {
  status: AsyncStatus;
  error?: string | null;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyHint?: string;
  emptyAction?: ReactNode;
  onRetry?: () => void;
  loadingLabel?: string;
  children: ReactNode;
}

/**
 * Renders the correct UI for each phase of an asynchronous request.
 * Already-loaded content stays visible during background refreshes,
 * so the screen does not flicker on re-fetch.
 */
export function AsyncView({
  status,
  error,
  isEmpty,
  emptyTitle = 'Nothing here yet',
  emptyHint,
  emptyAction,
  onRetry,
  loadingLabel,
  children,
}: AsyncViewProps) {
  const hasContent = status === 'succeeded' || (status === 'loading' && isEmpty === false);
  if ((status === 'idle' || status === 'loading') && !hasContent) return <LoadingState label={loadingLabel} />;
  if (status === 'failed' && isEmpty !== false) return <ErrorState message={error ?? 'Request failed'} onRetry={onRetry} />;
  if (isEmpty) return <EmptyState title={emptyTitle} hint={emptyHint} action={emptyAction} />;
  return (
    <>
      {status === 'failed' && <ErrorState message={error ?? 'Request failed'} onRetry={onRetry} />}
      {children}
    </>
  );
}
