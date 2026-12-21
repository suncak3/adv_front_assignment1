import { useMemo, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import { DependencyProvider, provide } from '@/core/di';
import { HTTP_CLIENT } from '@/core/http/token';
import { AnalyticsApiToken } from '@/features/analytics';
import { ExplorerApiToken } from '@/features/explorer';
import type { AppServices } from '../services';
import type { AppStore } from '../store';

interface Props {
  store: AppStore;
  services: AppServices;
  children: ReactNode;
}

/** Root providers: global state (Redux) + dependency injection container. */
export function AppProviders({ store, services, children }: Props) {
  const bindings = useMemo(
    () => [
      provide(HTTP_CLIENT, services.http),
      provide(AnalyticsApiToken, services.analyticsApi),
      provide(ExplorerApiToken, services.explorerApi),
    ],
    [services],
  );
  return (
    <Provider store={store}>
      <DependencyProvider bindings={bindings}>{children}</DependencyProvider>
    </Provider>
  );
}
