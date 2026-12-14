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
