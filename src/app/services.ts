import { createFetchHttpClient, createMockHttpClient, type HttpClient } from '@/core/http';
import { MockServer } from '@/core/mock/server';
import { localTokenStore, type TokenStore } from '@/core/storage/tokenStore';
import { createAnalyticsApi } from '@/features/analytics';
import { createAuthApi, type AuthDeps } from '@/features/auth';
import { createCasesApi, type CasesDeps } from '@/features/cases';
import { createEvidenceApi, type EvidenceDeps } from '@/features/evidence';
import { createExplorerApi, type ExplorerApi } from '@/features/explorer';
import { createInvestigationApi, type InvestigationDeps } from '@/features/investigation';
import { createNotificationsApi, type NotificationsDeps } from '@/features/notifications';
import { createSettingsApi, type SettingsDeps } from '@/features/settings';

/**
 * Composition root. The ONLY place that knows which concrete implementations are used.
 * The resulting container satisfies the dependency interfaces declared by every feature
 * and is injected (a) into thunks as `extra` and (b) into components via DependencyProvider.
 */
export type AppServices = AuthDeps &
  CasesDeps &
  EvidenceDeps &
  InvestigationDeps &
  NotificationsDeps &
  SettingsDeps & {
    http: HttpClient;
    analyticsApi: ReturnType<typeof createAnalyticsApi>;
    explorerApi: ExplorerApi;
    /** present only in mock mode - lets the app forward developer network settings */
    mockServer: MockServer | null;
    setUnauthorizedHandler(handler: () => void): void;
  };

interface Options {
  mode?: 'mock' | 'rest';
  tokenStore?: TokenStore;
  mockServer?: MockServer;
}

export function createAppServices({
  mode = import.meta.env.VITE_API_MODE ?? 'mock',
  tokenStore = localTokenStore,
  mockServer,
}: Options = {}): AppServices {
  let unauthorizedHandler = () => {};
  const onUnauthorized = () => {
    // a 401 for an anonymous request (e.g. wrong password) is not a session expiry
    if (tokenStore.get()) unauthorizedHandler();
  };

  const server = mode === 'mock' ? (mockServer ?? new MockServer()) : null;
  const http = server
    ? createMockHttpClient({ server, getToken: tokenStore.get, onUnauthorized })
    : createFetchHttpClient({ baseUrl: import.meta.env.VITE_API_URL ?? '/api', getToken: tokenStore.get, onUnauthorized });

  return {
    http,
    tokenStore,
    mockServer: server,
    authApi: createAuthApi(http),
    casesApi: createCasesApi(http),
    evidenceApi: createEvidenceApi(http),
    investigationApi: createInvestigationApi(http),
    notificationsApi: createNotificationsApi(http),
    settingsApi: createSettingsApi(http),
    analyticsApi: createAnalyticsApi(http),
    explorerApi: createExplorerApi(http),
    setUnauthorizedHandler: (handler) => {
      unauthorizedHandler = handler;
    },
  };
}
