"use client";

import { useMemo } from "react";
import { storedValue } from "@/lib/storedValue";

// Kept by Ang and verse number, since ids are only row numbers in a database
// that is rebuilt on every deploy. The text is kept too, so the list can be
// shown without asking the server for it.
export type SavedVerse = { page: number; verse: number; phrase: string };

// In this browser only; there are no accounts to keep it in.
const saved = storedValue("gam-saved");

function parse(text: string | null): SavedVerse[] {
  if (!text) return [];
  try {
    const value: unknown = JSON.parse(text);
    if (!Array.isArray(value)) return [];
    return value.filter(
      (v): v is SavedVerse =>
        Number.isInteger(v?.page) && Number.isInteger(v?.verse) && typeof v?.phrase === "string"
    );
  } catch {
    return [];
  }
}

const isSame = (a: SavedVerse, b: SavedVerse) => a.page === b.page && a.verse === b.verse;

/** Saves a verse, or removes it if it is saved already. */
export function toggleSaved({ page, verse, phrase }: SavedVerse) {
  const list = parse(saved.get());
  const entry = { page, verse, phrase };
  const without = list.filter((v) => !isSame(v, entry));
  saved.set(JSON.stringify(without.length < list.length ? without : [entry, ...list]));
}

/** Adds verses that aren't saved yet, and says how many that was. */
export function addSaved(verses: SavedVerse[]): number {
  const list = parse(saved.get());
  const fresh = verses.filter((v) => !list.some((other) => isSame(other, v)));
  if (fresh.length > 0) saved.set(JSON.stringify([...fresh, ...list]));
  return fresh.length;
}

/** Most recently saved first. */
export function useSavedVerses(): SavedVerse[] {
  const text = saved.use();
  return useMemo(() => parse(text), [text]);
}
