import { storage, STORAGE_KEYS } from '@/core/storage/storage';
import { logout } from '@/features/auth';
import { createSettingsState, type UserPreferences } from '@/features/settings';
import { createAppServices } from './services';
import { setupStore } from './store';

/** Builds the fully wired application: services -> store -> cross-cutting handlers. */
export function bootstrapApp() {
  const services = createAppServices();
  const settings = createSettingsState(storage.get<Partial<UserPreferences> | null>(STORAGE_KEYS.settings, null));
  const store = setupStore(services, { settings });

  services.mockServer?.configureNetwork(settings.preferences.network);
  services.setUnauthorizedHandler(() => store.dispatch(logout({ remote: false })));

  return { services, store };
}
