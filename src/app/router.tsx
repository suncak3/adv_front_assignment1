import { createBrowserRouter } from 'react-router-dom';
import { RequireAuth } from '@/features/auth';
import CaseWorkspacePage from '@/pages/CaseWorkspacePage';
import CasesPage from '@/pages/CasesPage';
import DashboardPage from '@/pages/DashboardPage';
import ExplorerPage from '@/pages/ExplorerPage';
import LoginPage from '@/pages/LoginPage';
import NotFoundPage from '@/pages/NotFoundPage';
import NotificationsPage from '@/pages/NotificationsPage';
import ProfilePage from '@/pages/ProfilePage';
import RunsPage from '@/pages/RunsPage';
import SettingsPage from '@/pages/SettingsPage';
import { AppLayout } from './layout/AppLayout';

// Every page (and the features and libraries it pulls in) is imported statically,
// so the whole application ships in one entry bundle.
export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'cases', element: <CasesPage /> },
      { path: 'cases/:caseId', element: <CaseWorkspacePage /> },
      { path: 'explorer', element: <ExplorerPage /> },
      { path: 'runs', element: <RunsPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
