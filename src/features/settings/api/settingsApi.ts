import type { HttpClient } from '@/core/http';

export interface SettingsApi {
  /** Developer endpoint of the mock backend: restores the seed data. */
  resetDemoData(): Promise<void>;
}

export const createSettingsApi = (http: HttpClient): SettingsApi => ({
  resetDemoData: () => http.post('/dev/reset'),
});
