'use client';

import { useState, useSyncExternalStore, type ReactNode } from 'react';

/** A value that changes while scrolling. Only the <Live> parts that show it re-render, never the whole scene. */
export interface LiveValue<T> {
  get: () => T;
  set: (next: T) => void;
  subscribe: (listener: () => void) => () => void;
}

function createLiveValue<T>(initial: T): LiveValue<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next) => {
      if (Object.is(next, value)) return;
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Like useState, but setting it does not re-render the component that owns it. */
export function useLiveValue<T>(initial: T) {
  return useState(() => createLiveValue(initial))[0];
}

export function Live<T>({ of, children }: { of: LiveValue<T>; children: (value: T) => ReactNode }) {
  return children(useSyncExternalStore(of.subscribe, of.get, of.get));
}
