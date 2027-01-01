"use client";

import { useEffect, useState } from "react";
import type { VerseSuggestion } from "@/lib/suggestions";

// Long enough that a fast typist sends a few requests a word, not one a key.
const PAUSE_MS = 120;
/** Words to search for, or in the first-letters tab, whole verses. */
export type Suggestion = string | VerseSuggestion;

const NONE: Suggestion[] = [];
const cache = new Map<string, Suggestion[]>();

/** Ways to finish `typed`, or nothing while it is null. */
export function useSuggestions(mode: string, typed: string | null): Suggestion[] {
  const [shown, setShown] = useState<{ mode: string; items: Suggestion[] }>({ mode, items: NONE });
  const text = typed?.trim() ?? "";
  // One roman letter could begin almost anything; one Gurmukhi letter says
  // rather more, and a first letter is all there is to say about a word.
  const wanted = text.length >= (mode !== "initials" && /[a-z]/i.test(text) ? 2 : 1);

  useEffect(() => {
    if (!wanted) return;
    const key = JSON.stringify([mode, text]);
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        try {
          let items = cache.get(key);
          if (!items) {
            const params = new URLSearchParams({ mode, q: text });
            const res = await fetch(`/api/suggest?${params}`, { signal: controller.signal });
            if (!res.ok) throw new Error(`Suggestions failed: ${res.status}`);
            items = (await res.json()).suggestions as Suggestion[];
            cache.set(key, items);
          }
          if (!controller.signal.aborted) setShown({ mode, items });
        } catch {
          // Suggestions are a convenience: without them the box still works.
          if (!controller.signal.aborted) setShown({ mode, items: NONE });
        }
      },
      cache.has(key) ? 0 : PAUSE_MS
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [mode, text, wanted]);

  // The last answer stays up until the next arrives, so the list doesn't
  // blink between keystrokes.
  return wanted && shown.mode === mode ? shown.items : NONE;
}
