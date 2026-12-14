import { createContext, useContext, useMemo, type ReactNode } from 'react';

/**
 * Minimal hierarchical dependency-injection container on top of React Context.
 *
 * - A feature declares *what* it needs as a typed token (`createToken<CasesApi>('CasesApi')`).
 * - The composition root decides *which implementation* is bound to the token.
 * - Nested <DependencyProvider> elements override bindings for their subtree only
 *   (hierarchical injectors, as in Angular) - handy for tests, storybook or A/B variants.
 */
export interface InjectionToken<T> {
  readonly key: symbol;
  readonly description: string;
  /** phantom field - carries the type only */
  readonly __type?: T;
}

export function createToken<T>(description: string): InjectionToken<T> {
  return { key: Symbol(description), description };
}

export type Binding = readonly [InjectionToken<unknown>, unknown];

export function provide<T>(token: InjectionToken<T>, value: T): Binding {
  return [token as InjectionToken<unknown>, value];
}

const InjectorContext = createContext<ReadonlyMap<symbol, unknown>>(new Map());

export function DependencyProvider({ bindings, children }: { bindings: readonly Binding[]; children: ReactNode }) {
  const parent = useContext(InjectorContext);
  const injector = useMemo(() => {
    const map = new Map(parent);
    for (const [token, value] of bindings) map.set(token.key, value);
    return map;
  }, [parent, bindings]);
  return <InjectorContext.Provider value={injector}>{children}</InjectorContext.Provider>;
}

export function useInject<T>(token: InjectionToken<T>): T {
  const injector = useContext(InjectorContext);
  if (!injector.has(token.key)) {
    throw new Error(`No provider for ${token.description}. Bind it in a <DependencyProvider>.`);
  }
  return injector.get(token.key) as T;
}
