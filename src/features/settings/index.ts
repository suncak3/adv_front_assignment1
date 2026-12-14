/** Public API of the settings feature. */
export { createSettingsApi, type SettingsApi } from './api/settingsApi';
export {
  settingsReducer,
  createSettingsState,
  preferencesChanged,
  networkChanged,
  preferencesRestored,
  selectPreferences,
  type SettingsDeps,
  type SettingsState,
  type UserPreferences,
} from './model/settingsSlice';
export { useApplyTheme } from './hooks/useApplyTheme';
export { SettingsContainer } from './containers/SettingsContainer';
export { ThemeToggle } from './containers/ThemeToggle';
