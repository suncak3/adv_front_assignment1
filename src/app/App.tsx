import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { restoreSession } from '@/features/auth';
import { useApplyTheme } from '@/features/settings';
import { useAppDispatch } from './hooks';
import { router } from './router';

export function App() {
  const dispatch = useAppDispatch();
  useApplyTheme();
  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);
  return <RouterProvider router={router} />;
}
