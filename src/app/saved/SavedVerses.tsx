"use client";

import Link from "next/link";
import { useState } from "react";
import CopyButton from "@/components/CopyButton";
import { CloseIcon } from "@/components/icons";
import { useLanguage } from "@/components/LanguageProvider";
import { toggleSaved, useSavedVerses } from "@/components/useSavedVerses";
import { cite, versePath } from "@/lib/citation";
import { ArrivingVerses, MoveLink } from "./MoveSaved";

export default function SavedVerses() {
  const { t, n } = useLanguage();
  const verses = useSavedVerses();
  const [moving, setMoving] = useState(false);

  return (
    <main className="page">
      <h1>{t.saved.title}</h1>
      <ArrivingVerses />
      {verses.length === 0 ? (
        <div className="saved-empty">
          <p>{t.saved.empty}</p>
          <div>
            <Link href="/read" className="read-button primary">
              {t.saved.startReading}
            </Link>
            <Link href="/" className="read-button">
              {t.nav.search}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <p className="read-intro">{t.saved.note}</p>
          <div className="reading-actions saved-actions">
            <CopyButton
              className="pill-button"
              label={t.saved.copyAll}
              text={() => verses.map((v) => `${cite(v)}\n${location.origin}${versePath(v)}`).join("\n\n")}
            />
            <button
              type="button"
              className="pill-button"
              aria-expanded={moving}
              aria-controls="move-link"
              onClick={() => setMoving(!moving)}
            >
              {t.saved.move}
            </button>
          </div>
          {moving && <MoveLink verses={verses} />}
          <ul className="reading saved-list">
            {verses.map((v) => (
              <li key={`${v.page}-${v.verse}`}>
                <Link href={versePath(v)} prefetch={false}>
                  <span className="verse-meta">
                    {t.nav2.page} {n(v.page)}, {t.nav2.verse} {n(v.verse)}
                  </span>
                  <span className="reading-phrase" lang="pa">
                    {v.phrase}
                  </span>
                </Link>
                <button
                  type="button"
                  className="search-option-forget"
                  aria-label={`${t.saved.remove}: ${v.phrase}`}
                  title={t.saved.remove}
                  onClick={() => toggleSaved(v)}
                >
                  <CloseIcon />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
