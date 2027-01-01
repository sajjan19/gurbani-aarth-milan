"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "./LanguageProvider";

/** Runs `action`, then briefly says how it went in place of its label. */
export function useBriefStatus() {
  const [status, setStatus] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function show(message: string) {
    setStatus(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(null), 2000);
  }
  return [status, show] as const;
}

export default function CopyButton({
  text,
  label,
  title,
  className = "verse-action",
}: {
  /** Built when pressed, since it includes the site's own address. */
  text: () => string;
  label: React.ReactNode;
  title?: string;
  className?: string;
}) {
  const { t } = useLanguage();
  const [status, show] = useBriefStatus();

  return (
    <button
      type="button"
      className={className}
      // Once pressed, what it says is the outcome, not the button's name.
      aria-label={status ? undefined : title}
      title={title}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text());
          show(t.verse.copied);
        } catch {
          show(t.verse.copyFailed);
        }
      }}
    >
      <span aria-live="polite">{status ?? label}</span>
    </button>
  );
}
