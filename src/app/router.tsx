import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { RequireAuth } from '@/features/auth';
import LoginPage from '@/pages/LoginPage';
import { LoadingState } from '@/shared/ui';
import { AppLayout } from './layout/AppLayout';

// Route-level code splitting: each page (and the features and libraries only it uses,
// e.g. recharts for the dashboard) is a separate chunk, downloaded on first navigation.
//
// Exception: the login page is the first screen of every new visitor and weighs ~1 kB.
// Lazy-loading it added a request waterfall (entry -> page chunk -> its dependencies)
// and raised LCP on /login from 0.75 s to 2.6 s on Lighthouse's Slow 4G profile.
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const CasesPage = lazy(() => import('@/pages/CasesPage'));
const CaseWorkspacePage = lazy(() => import('@/pages/CaseWorkspacePage'));
const ExplorerPage = lazy(() => import('@/pages/ExplorerPage'));
const RunsPage = lazy(() => import('@/pages/RunsPage'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

const page = (node: ReactNode) => <Suspense fallback={<LoadingState />}>{node}</Suspense>;

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: page(<DashboardPage />) },
      { path: 'cases', element: page(<CasesPage />) },
      { path: 'cases/:caseId', element: page(<CaseWorkspacePage />) },
      { path: 'explorer', element: page(<ExplorerPage />) },
      { path: 'runs', element: page(<RunsPage />) },
      { path: 'notifications', element: page(<NotificationsPage />) },
      { path: 'settings', element: page(<SettingsPage />) },
      { path: 'profile', element: page(<ProfilePage />) },
      { path: '*', element: page(<NotFoundPage />) },
    ],
  },
]);
