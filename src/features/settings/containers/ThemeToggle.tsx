import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { preferencesChanged, selectTheme } from '../model/settingsSlice';

export function ThemeToggle() {
  const dispatch = useAppDispatch();
  const theme = useAppSelector(selectTheme);
  const isDark = theme === 'dark' || (theme === 'system' && document.documentElement.dataset.theme === 'dark');
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={() => dispatch(preferencesChanged({ theme: isDark ? 'light' : 'dark' }))}
    >
      {isDark ? '☀' : '☾'}
    </button>
  );
}
