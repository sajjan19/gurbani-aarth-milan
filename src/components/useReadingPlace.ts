"use client";

import { FIRST_ANG, parseAng } from "@/lib/ang";
import { storedValue } from "@/lib/storedValue";

// The Ang last read, kept in this browser only, and the shabad too when it
// was being read by shabad.
const angStore = storedValue("gam-ang");
const shabadStore = storedValue("gam-shabad");

export function saveReadingPlace(ang: number, shabad: number | null = null) {
  angStore.set(String(ang));
  shabadStore.set(shabad === null ? null : String(shabad));
}

/** Null until something past the beginning has been read. */
export function useReadingPlace(): { ang: number; shabad: number | null } | null {
  const ang = parseAng(angStore.use() ?? "");
  const shabad = Number(shabadStore.use());
  if (ang === null) return null;
  if (Number.isInteger(shabad) && shabad > 1) return { ang, shabad };
  return ang > FIRST_ANG ? { ang, shabad: null } : null;
}
