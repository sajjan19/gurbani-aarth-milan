"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { Researcher } from "@/lib/search";

const STORAGE_KEY = "gam-researchers";

// The same kind of store as the language choice, for the same reason: read
// straight from localStorage, so the saved filter applies to the search and
// the Hukamnama alike and survives a refresh.
//
// `current` stands in for localStorage where that is unavailable, so the
// filter still works for the visit even when it can't be remembered.
const listeners = new Set<() => void>();
let current: string | null | undefined;

function subscribe(listener: () => void) {
  function handleStorage(e: StorageEvent) {
    if (e.key !== STORAGE_KEY) return;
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

function getSnapshot(): string | null {
  if (current === undefined) {
    try {
      current = localStorage.getItem(STORAGE_KEY);
    } catch {
      current = null;
    }
    // Arriving to a page with every translation hidden, because of a choice
    // made days ago, looks broken. Only a filter that shows something is
    // carried over from an earlier visit.
    if (current === "") current = null;
  }
  return current;
}

function getServerSnapshot(): string | null {
  return null;
}

function store(value: string | null) {
  current = value;
  try {
    if (value === null) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Not being able to remember it shouldn't stop the filter working now.
  }
  listeners.forEach((listener) => listener());
}

/** Which researchers are shown. Everyone, until the reader narrows it. */
export function useResearcherSelection(researchers: Researcher[]) {
  const saved = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const selectedIds = useMemo(() => {
    if (saved === null) return new Set(researchers.map((r) => r.id));
    const keys = new Set(saved.split("\n"));
    return new Set(researchers.filter((r) => keys.has(r.key)).map((r) => r.id));
  }, [saved, researchers]);

  const setSelectedIds = useCallback(
    (next: Set<number>) => {
      const chosen = researchers.filter((r) => next.has(r.id));
      // "Everyone" is stored as no filter at all, so a researcher added
      // later is shown rather than silently left out. Saved by key, since
      // ids are only row numbers in a database rebuilt on every deploy.
      store(chosen.length === researchers.length ? null : chosen.map((r) => r.key).join("\n"));
    },
    [researchers]
  );

  return { selectedIds, setSelectedIds };
}
