import { Navigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { LoginContainer, selectIsAuthenticated } from '@/features/auth';
import { AGENTS } from '@/features/investigation';
import { useDocumentTitle } from '@/shared/hooks';
import { Brand } from '@/shared/ui';

export default function LoginPage() {
  useDocumentTitle('Sign in');
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  if (isAuthenticated) return <Navigate to={from} replace />;

  return (
    <div className="auth-screen">
      <aside className="auth-aside">
        <Brand subtitle="Investigation workbench" />
        <div>
          <h2 className="auth-aside__headline">
            Every conclusion, <em>traceable</em> to its evidence.
          </h2>
          <p className="auth-aside__lead">
            A team of LLM agents tests your hypothesis against the case file — and shows its work, claim by claim.
          </p>
        </div>
        <ol className="agent-steps">
          {AGENTS.map((a, i) => (
            <li key={a.role}>
              <span className="agent-steps__n">{String(i + 1).padStart(2, '0')}</span>
              <span className="agent-steps__name">{a.name}</span>
              <span className="agent-steps__desc">{a.responsibility}</span>
            </li>
          ))}
        </ol>
        <span className="auth-aside__foot">EVIDENTIA · RESEARCH PROTOTYPE · MOCK BACKEND</span>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <h1>Sign in</h1>
          <p>Use a demo account to open the case files.</p>
          <LoginContainer />
          <div className="demo-hint">
            Demo accounts (password <code>demo1234</code>)
            <table>
              <tbody>
                <tr>
                  <td>investigator@evidentia.dev</td>
                  <td>investigator</td>
                </tr>
                <tr>
                  <td>analyst@evidentia.dev</td>
                  <td>analyst</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
