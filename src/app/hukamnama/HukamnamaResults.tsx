"use client";

import Link from "next/link";
import { useState } from "react";
import type { Researcher, VerseResult } from "@/lib/search";
import { ChevronIcon } from "@/components/icons";
import { useLanguage } from "@/components/LanguageProvider";
import ResearcherFilter from "@/components/ResearcherFilter";
import TranslationList from "@/components/TranslationList";
import { useResearcherSelection } from "@/components/useResearcherSelection";
import { writerInGurmukhi } from "@/lib/writers";

export default function HukamnamaResults({
  verses,
  researchers,
  loaded,
  weekday,
  month,
  day,
  year,
  isLatest,
  pageNo,
  writer,
  raag,
}: {
  verses: VerseResult[];
  researchers: Researcher[];
  loaded: boolean;
  weekday: number;
  month: number;
  day: number;
  year: number;
  isLatest: boolean;
  pageNo: number;
  writer: string;
  raag: string;
}) {
  const { t, lang, n } = useLanguage();
  const { selectedIds, setSelectedIds } = useResearcherSelection(researchers);
  // Lines whose translations are open. The reading starts as the Gurmukhi
  // alone, and each line toggles independently so several can be compared.
  const [expandedVerseIds, setExpandedVerseIds] = useState<Set<number>>(new Set());
  const allExpanded = verses.length > 0 && verses.every((v) => expandedVerseIds.has(v.id));

  function toggleVerseExpanded(id: number) {
    setExpandedVerseIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Built here rather than upstream, so the weekday and month are named in
  // the reader's language and the numerals follow it too.
  const dateLine = day
    ? `${t.hukamnama.weekdays[weekday]}, ${t.hukamnama.months[month - 1]} ${n(day)}, ${n(year)}`
    : "";

  // BaniDB names the author in English only, so Punjabi readers get the
  // Gurmukhi form from our own table.
  const writerName = lang === "pa" ? writerInGurmukhi(writer) : writer;

  if (!loaded) {
    return (
      <main className="page">
        <h1>{t.hukamnama.title}</h1>
        <p className="error">{t.hukamnama.loadError}</p>
      </main>
    );
  }

  return (
    <main className="page">
      <h1>{t.hukamnama.title}</h1>
      <p className="hukamnama-date">{dateLine}</p>
      {/* The reason this page was showing a days-old reading as though it
          were current: the old source went down while its CDN kept serving
          a stale copy, and nothing said so. BaniDB reports whether what it
          returned is actually today's. */}
      {!isLatest && <p className="hukamnama-stale">{t.hukamnama.notToday}</p>}
      <p className="hukamnama-meta">
        <Link href={`/read/${pageNo}`}>
          {t.hukamnama.ang} {n(pageNo)}
        </Link>
        {writerName && ` \u00b7 ${writerName}`}
        {raag && (
          <>
            {" \u00b7 "}
            <span lang="pa">{raag}</span>
          </>
        )}
      </p>

      <div className="reading-tools">
        <ResearcherFilter
          researchers={researchers}
          selectedIds={selectedIds}
          onChange={setSelectedIds}
          floating={verses.length > 0}
          compact
        />
        {verses.length > 0 && (
          <button
            type="button"
            className="reading-tool"
            onClick={() =>
              setExpandedVerseIds(allExpanded ? new Set() : new Set(verses.map((v) => v.id)))
            }
          >
            {allExpanded ? t.hukamnama.collapseAll : t.hukamnama.expandAll}
          </button>
        )}
      </div>

      {/* One continuous shabad, rather than a separate box for every line. */}
      <div className="reading">
        {verses.map((v) => {
          const expanded = expandedVerseIds.has(v.id);
          return (
            <div key={v.id} className={expanded ? "reading-line open" : "reading-line"}>
              <button
                type="button"
                className="reading-toggle"
                onClick={() => toggleVerseExpanded(v.id)}
                aria-expanded={expanded}
                aria-controls={`hukamnama-translations-${v.id}`}
              >
                <span className="reading-phrase" lang="pa">
                  {v.phrase}
                </span>
                <ChevronIcon open={expanded} />
              </button>

              {expanded && (
                <div id={`hukamnama-translations-${v.id}`} className="reading-translations">
                  {/* A line the fuzzy match couldn't place in our own text
                      carries a synthetic negative id and no translations.
                      Listing every researcher there would blame them for a
                      gap that is ours, so it says so plainly instead. */}
                  {v.id < 0 ? (
                    <p className="no-translations">{t.hukamnama.noMatch}</p>
                  ) : (
                    <TranslationList
                      verse={v}
                      researchers={researchers}
                      selectedIds={selectedIds}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {verses.length > 0 && (
        <div className="page-nav page-nav-bottom">
          <button
            type="button"
            className="page-nav-top"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            ↑ {t.nav2.returnToTop}
          </button>
        </div>
      )}
    </main>
  );
}
