import { createToken } from '@/core/di';
import type { HttpClient } from './HttpClient';

/** Injection token for the configured transport (available to any component that needs raw HTTP). */
export const HTTP_CLIENT = createToken<HttpClient>('HttpClient');
