import { ApiError, withVerbs, type HttpClient, type TokenProvider, type UnauthorizedHandler } from './HttpClient';

interface Options {
  baseUrl: string;
  getToken: TokenProvider;
  onUnauthorized?: UnauthorizedHandler;
}

/** Production transport: a thin fetch wrapper for a real REST backend. */
export function createFetchHttpClient({ baseUrl, getToken, onUnauthorized }: Options): HttpClient {
  return withVerbs(async ({ method, url, body, query, signal }) => {
    const qs = query
      ? '?' +
        new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)]),
        ).toString()
      : '';
    const token = getToken();
    const res = await fetch(`${baseUrl}${url}${qs}`, {
      method,
      signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (res.status === 401) onUnauthorized?.();
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      throw new ApiError(payload.message ?? res.statusText, res.status);
    }
    return res.status === 204 ? (undefined as never) : res.json();
  });
}
