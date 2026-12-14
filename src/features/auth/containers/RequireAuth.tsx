import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { LoadingState } from '@/shared/ui';
import { selectIsAuthenticated, selectSessionStatus } from '../model/authSlice';

/** Route guard: waits for session restoration, then either renders children or redirects to /login. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const sessionStatus = useAppSelector(selectSessionStatus);
  const location = useLocation();

  if (sessionStatus === 'idle' || sessionStatus === 'loading') return <LoadingState label="Restoring session…" />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}
