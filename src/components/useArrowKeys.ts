"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** The left and right arrows go to these, unless wanted for something else. */
export function useArrowKeys(previous: string | null, next: string | null) {
  const router = useRouter();
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if ((e.target as HTMLElement).closest("input, textarea, select, dialog")) return;
      if (e.key === "ArrowLeft" && previous) router.push(previous);
      if (e.key === "ArrowRight" && next) router.push(next);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previous, next, router]);
}
