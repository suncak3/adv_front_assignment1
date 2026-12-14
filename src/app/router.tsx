import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { RequireAuth } from '@/features/auth';
import { LoadingState } from '@/shared/ui';
import { AppLayout } from './layout/AppLayout';

// Route-level code splitting: each page (and the features it pulls in) is a separate chunk.
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const CasesPage = lazy(() => import('@/pages/CasesPage'));
const CaseWorkspacePage = lazy(() => import('@/pages/CaseWorkspacePage'));
const RunsPage = lazy(() => import('@/pages/RunsPage'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

const page = (node: ReactNode) => <Suspense fallback={<LoadingState />}>{node}</Suspense>;

export const router = createBrowserRouter([
  { path: '/login', element: page(<LoginPage />) },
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
      { path: 'runs', element: page(<RunsPage />) },
      { path: 'notifications', element: page(<NotificationsPage />) },
      { path: 'settings', element: page(<SettingsPage />) },
      { path: 'profile', element: page(<ProfilePage />) },
      { path: '*', element: page(<NotFoundPage />) },
    ],
  },
]);
