"use client";

import { useLanguage } from "./LanguageProvider";

/** Shown only when reached with the Tab key, to get past the menu. */
export default function SkipLink() {
  const { t } = useLanguage();
  return (
    <a
      href="#content"
      className="skip-link"
      // Focus is moved by hand so the address keeps its own hash, which on
      // the Read page says which verse is marked.
      onClick={(e) => {
        e.preventDefault();
        document.getElementById("content")?.focus();
      }}
    >
      {t.nav.skip}
    </a>
  );
}
