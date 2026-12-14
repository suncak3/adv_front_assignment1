/**
 * Transport abstraction. Feature data-access modules depend on this interface only,
 * so the concrete transport (real REST over fetch, or the in-browser mock backend)
 * is chosen once in the composition root and injected.
 */
export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface HttpRequest {
  method: HttpMethod;
  url: string;
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
}

export interface HttpClient {
  request<T>(req: HttpRequest): Promise<T>;
  get<T>(url: string, query?: HttpRequest['query'], signal?: AbortSignal): Promise<T>;
  post<T>(url: string, body?: unknown): Promise<T>;
  patch<T>(url: string, body?: unknown): Promise<T>;
  delete<T>(url: string): Promise<T>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Shared sugar: implement `request`, get the verb helpers for free. */
export function withVerbs(request: HttpClient['request']): HttpClient {
  return {
    request,
    get: (url, query, signal) => request({ method: 'GET', url, query, signal }),
    post: (url, body) => request({ method: 'POST', url, body }),
    patch: (url, body) => request({ method: 'PATCH', url, body }),
    delete: (url) => request({ method: 'DELETE', url }),
  };
}

export type TokenProvider = () => string | null;
export type UnauthorizedHandler = () => void;
