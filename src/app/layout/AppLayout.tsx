import { NavLink, Outlet } from 'react-router-dom';
import { UserMenu } from '@/features/auth';
import { NotificationBell, ToastContainer } from '@/features/notifications';
import { ThemeToggle } from '@/features/settings';

const NAV = [
  { to: '/', label: 'Dashboard', icon: '▦', end: true },
  { to: '/cases', label: 'Cases', icon: '🗂' },
  { to: '/runs', label: 'Agent runs', icon: '⚙' },
  { to: '/notifications', label: 'Notifications', icon: '✉' },
  { to: '/settings', label: 'Settings', icon: '☰' },
];

/** Application shell: composes independent features (auth, notifications, settings) around the routed page. */
export function AppLayout() {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand__logo" aria-hidden>
            ⌕
          </span>
          <span>
            <strong>Evidentia</strong>
            <span className="brand__sub">Multi-agent investigations</span>
          </span>
        </div>
        <nav className="nav" aria-label="Main">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav__link${isActive ? ' nav__link--active' : ''}`}>
              <span className="nav__icon" aria-hidden>
                {item.icon}
              </span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <p className="sidebar__footer">LLM-based evidence reasoning · demo</p>
      </aside>
      <div className="main">
        <header className="topbar">
          <span className="topbar__spacer" />
          <ThemeToggle />
          <NotificationBell />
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
