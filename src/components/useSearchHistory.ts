"use client";

import { useSyncExternalStore } from "react";

// Recent searches, kept only in this browser: nothing here is ever sent
// anywhere. Stored the same way as the researcher filter, and for the same
// reasons -- see useResearcherSelection.
const STORAGE_KEY = "gam-history";
const MAX_SAVED = 40;

export type PastSearch = { mode: string; q: string };

const NONE: PastSearch[] = [];
const listeners = new Set<() => void>();
let current: PastSearch[] | undefined;

function parse(saved: string | null): PastSearch[] {
  if (!saved) return NONE;
  try {
    const value: unknown = JSON.parse(saved);
    if (!Array.isArray(value)) return NONE;
    return value.filter(
      (item): item is PastSearch => typeof item?.mode === "string" && typeof item?.q === "string"
    );
  } catch {
    return NONE;
  }
}

function subscribe(listener: () => void) {
  function handleStorage(e: StorageEvent) {
    if (e.key !== STORAGE_KEY) return;
    current = parse(e.newValue);
    listener();
  }
  listeners.add(listener);
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getSnapshot(): PastSearch[] {
  if (current === undefined) {
    try {
      current = parse(localStorage.getItem(STORAGE_KEY));
    } catch {
      current = NONE;
    }
  }
  return current;
}

function store(next: PastSearch[]) {
  current = next;
  try {
    if (next.length === 0) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Still works for this visit, just not remembered for the next.
  }
  listeners.forEach((listener) => listener());
}

const isSame = (a: PastSearch, b: PastSearch) =>
  a.mode === b.mode && a.q.toLowerCase() === b.q.toLowerCase();

export function rememberSearch(search: PastSearch) {
  store([search, ...getSnapshot().filter((past) => !isSame(past, search))].slice(0, MAX_SAVED));
}

export function forgetSearch(search: PastSearch) {
  store(getSnapshot().filter((past) => !isSame(past, search)));
}

export function forgetAllSearches() {
  store(NONE);
}

/** Most recent first. */
export function useSearchHistory(): PastSearch[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => NONE);
}
