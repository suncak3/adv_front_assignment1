import { Bell, FolderOpen, LayoutDashboard, ScanSearch, Settings, Workflow, type LucideIcon } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { UserMenu } from '@/features/auth';
import { selectActiveRunCount } from '@/features/investigation';
import { NotificationBell, ToastContainer } from '@/features/notifications';
import { ThemeToggle } from '@/features/settings';
import { Brand } from '@/shared/ui';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const NAV: Array<{ label: string; items: NavItem[] }> = [
  {
    label: 'Workspace',
    items: [
      { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/cases', label: 'Cases', icon: FolderOpen },
      { to: '/explorer', label: 'Evidence explorer', icon: ScanSearch },
      { to: '/runs', label: 'Agent runs', icon: Workflow },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const today = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(
  new Date(),
);
const apiMode = import.meta.env.VITE_API_MODE === 'rest' ? 'REST API' : 'Mock API';

/** Application shell: composes independent features (auth, notifications, settings, investigation) around the routed page. */
export function AppLayout() {
  const activeRuns = useAppSelector(selectActiveRunCount);
  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />
        <nav className="nav" aria-label="Main">
          {NAV.map((group) => (
            <div key={group.label} className="nav__group">
              <div className="eyebrow nav__label">{group.label}</div>
              {group.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav__link${isActive ? ' nav__link--active' : ''}`}>
                  <Icon size={16} strokeWidth={1.75} aria-hidden />
                  {label}
                  {to === '/runs' && activeRuns > 0 && <span className="nav__count">{activeRuns} live</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar__footer">
          <span className="eyebrow">Method</span>
          <span className="small muted">LLM multi-agent evidence reasoning</span>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <div className="topbar__meta">
            <span className="eyebrow">{today}</span>
            <span className="env-chip">{apiMode}</span>
          </div>
          <span className="topbar__spacer" />
          <ThemeToggle />
          <NotificationBell />
          <span className="topbar__divider" />
          <UserMenu />
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}
