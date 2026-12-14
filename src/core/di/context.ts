import { createContext, useContext } from 'react';
import type { InjectionToken } from './token';

export const InjectorContext = createContext<ReadonlyMap<symbol, unknown>>(new Map());

/** Resolves a dependency from the nearest injector; fails loudly if nothing is bound. */
export function useInject<T>(token: InjectionToken<T>): T {
  const injector = useContext(InjectorContext);
  if (!injector.has(token.key)) {
    throw new Error(`No provider for ${token.description}. Bind it in a <DependencyProvider>.`);
  }
  return injector.get(token.key) as T;
}
