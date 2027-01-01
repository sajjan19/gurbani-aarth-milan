"use client";

import { parseAng } from "@/lib/ang";
import { storedValue } from "@/lib/storedValue";

// The Ang last read, kept in this browser only.
const place = storedValue("gam-ang");

export function saveReadingPlace(ang: number) {
  place.set(String(ang));
}

/** Null until something has been read. */
export function useReadingPlace(): number | null {
  return parseAng(place.use() ?? "");
}
