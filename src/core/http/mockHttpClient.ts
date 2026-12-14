import { ApiError, withVerbs, type HttpClient, type TokenProvider, type UnauthorizedHandler } from './HttpClient';
import type { MockServer } from '@/core/mock/server';

interface Options {
  server: MockServer;
  getToken: TokenProvider;
  onUnauthorized?: UnauthorizedHandler;
}

/**
 * Development transport: routes requests to the in-browser mock backend with
 * simulated network latency and failure rate. Same interface as the fetch client,
 * so no feature code changes when switching to a real API.
 */
export function createMockHttpClient({ server, getToken, onUnauthorized }: Options): HttpClient {
  return withVerbs(async (req) => {
    const { latencyMs, errorRate } = server.getNetworkConfig();
    const jitter = latencyMs * (0.6 + Math.random() * 0.8);
    await new Promise((resolve, reject) => {
      const id = setTimeout(resolve, jitter);
      req.signal?.addEventListener('abort', () => {
        clearTimeout(id);
        reject(new DOMException('Aborted', 'AbortError'));
      });
    });

    if (Math.random() < errorRate) {
      throw new ApiError('Simulated network failure (see Settings → Developer)', 503);
    }

    const response = server.handle({ ...req, token: getToken() });
    if (response.status === 401) onUnauthorized?.();
    if (response.status >= 400) {
      throw new ApiError((response.body as { message?: string })?.message ?? 'Request failed', response.status);
    }
    // structuredClone emulates JSON serialisation: callers never share references with the "server"
    return structuredClone(response.body) as never;
  });
}
