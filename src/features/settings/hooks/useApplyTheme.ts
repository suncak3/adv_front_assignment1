import { useEffect } from 'react';
import { useAppSelector } from '@/app/hooks';
import { selectTheme } from '../model/settingsSlice';

/** Reflects the theme preference on <html data-theme>, following the OS when set to "system". */
export function useApplyTheme(): void {
  const theme = useAppSelector(selectTheme);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      document.documentElement.dataset.theme = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme;
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
}
