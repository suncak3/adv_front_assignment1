import { useContext, useMemo, type ReactNode } from 'react';
import { InjectorContext } from './context';
import type { Binding } from './token';

/** Creates a child injector: inherits the parent's bindings and overrides the given ones. */
export function DependencyProvider({ bindings, children }: { bindings: readonly Binding[]; children: ReactNode }) {
  const parent = useContext(InjectorContext);
  const injector = useMemo(() => {
    const map = new Map(parent);
    for (const [token, value] of bindings) map.set(token.key, value);
    return map;
  }, [parent, bindings]);
  return <InjectorContext.Provider value={injector}>{children}</InjectorContext.Provider>;
}
