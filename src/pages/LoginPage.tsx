import { Navigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { LoginContainer, selectIsAuthenticated } from '@/features/auth';
import { useDocumentTitle } from '@/shared/hooks';

export default function LoginPage() {
  useDocumentTitle('Sign in');
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  if (isAuthenticated) return <Navigate to={from} replace />;

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand brand--center">
          <span className="brand__logo" aria-hidden>
            ⌕
          </span>
          <span>
            <strong>Evidentia</strong>
            <span className="brand__sub">Multi-agent investigation workbench</span>
          </span>
        </div>
        <LoginContainer />
        <p className="muted small demo-hint">
          Demo accounts: <code>investigator@evidentia.dev</code> or <code>analyst@evidentia.dev</code>, password <code>demo1234</code>
        </p>
      </div>
    </div>
  );
}
