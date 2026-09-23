"use client";

import { useSyncExternalStore } from "react";

/**
 * A tiny external store for animation time so that the 3D scene (which
 * advances the clock every frame) and the 2D chart playhead (which needs to
 * re-render on it) can share state without re-rendering the whole simulator
 * 60 times a second.  Each simulator instance creates its own.
 */
export function createAnimStore(initial = { t: 0, playing: true, rate: 1 }) {
  let state = { ...initial };
  const listeners = new Set<() => void>();
  const get = () => state;
  const set = (patch: Partial<typeof state>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  /** Subscribe to the whole state — re-renders every frame; only for playheads. */
  const use = () => useSyncExternalStore(subscribe, get, get);
  /** Subscribe to one field — re-renders only when that field changes (safe for controls). */
  const useField = <K extends keyof typeof state>(key: K) =>
    useSyncExternalStore(subscribe, () => state[key], () => state[key]);
  return { get, set, subscribe, use, useField };
}

export type AnimStore = ReturnType<typeof createAnimStore>;
