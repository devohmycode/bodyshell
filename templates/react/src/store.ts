// A value that tells those who follow it when it changes: what
// `useSyncExternalStore` reads. The preferences are one (preferences.ts).

export interface Observable<T> {
  readonly get: () => T;
  /** Follows the value; gives the function that stops it. */
  readonly subscribe: (listener: () => void) => () => void;
  /** Replaces the value; the same value tells no one. */
  readonly update: (change: (current: T) => T) => void;
}

export function observable<T>(initial: T): Observable<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    update: (change) => {
      const next = change(value);
      if (Object.is(next, value)) return;
      value = next;
      for (const listener of [...listeners]) listener();
    },
  };
}
