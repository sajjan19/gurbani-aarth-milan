"use client";

import { useSyncExternalStore } from "react";

/**
 * A string kept in localStorage that components can read and follow.
 *
 * Read straight from storage rather than loaded in an effect, so a saved
 * choice applies on the first paint after hydration. `current` stands in
 * where storage is unavailable, so things still work for the visit.
 */
export function storedValue(key: string) {
  const listeners = new Set<() => void>();
  let current: string | null | undefined;

  function get(): string | null {
    if (current === undefined) {
      try {
        current = localStorage.getItem(key);
      } catch {
        current = null;
      }
    }
    return current;
  }

  function set(value: string | null) {
    current = value;
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      // Not remembered for next time, but it still applies now.
    }
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void) {
    // Keeps tabs in step when the value is changed in another one.
    function handleStorage(e: StorageEvent) {
      if (e.key !== key) return;
      current = e.newValue;
      listener();
    }
    listeners.add(listener);
    window.addEventListener("storage", handleStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", handleStorage);
    };
  }

  const use = () => useSyncExternalStore(subscribe, get, () => null);
  return { get, set, use };
}
