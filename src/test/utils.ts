import type { TokenStore } from '@/core/storage/tokenStore';
import { MockDatabase } from '@/core/mock/db';
import { MockServer } from '@/core/mock/server';
import { createAppServices } from '@/app/services';
import { setupStore } from '@/app/store';

export function memoryTokenStore(initial: string | null = null): TokenStore {
  let token = initial;
  return { get: () => token, set: (t) => (token = t), clear: () => (token = null) };
}

/** A fully wired store backed by a fresh, non-persistent mock server with zero latency. */
export function createTestApp() {
  const mockServer = new MockServer(new MockDatabase(false));
  mockServer.configureNetwork({ latencyMs: 0, errorRate: 0 });
  const services = createAppServices({ mode: 'mock', tokenStore: memoryTokenStore(), mockServer });
  const store = setupStore(services);
  return { store, services, mockServer };
}
