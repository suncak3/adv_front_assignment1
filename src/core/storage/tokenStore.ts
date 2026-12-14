import { storage, STORAGE_KEYS } from './storage';

export interface TokenStore {
  get(): string | null;
  set(token: string): void;
  clear(): void;
}

export const localTokenStore: TokenStore = {
  get: () => storage.get<string | null>(STORAGE_KEYS.token, null),
  set: (token) => storage.set(STORAGE_KEYS.token, token),
  clear: () => storage.remove(STORAGE_KEYS.token),
};
