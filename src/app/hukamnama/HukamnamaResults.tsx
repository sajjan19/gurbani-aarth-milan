"use client";

import { useEffect, useMemo, useState } from "react";
import type { Researcher, VerseResult } from "@/lib/search";
import FilterFab from "@/components/FilterFab";
import { useLanguage } from "@/components/LanguageProvider";
import { numberResearchers } from "@/lib/researcherNumbers";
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
  const [selectedIds, setSelectedIds] = useState<Set<number>>(
    () => new Set(researchers.map((r) => r.id))
  );
  const [showFilterModal, setShowFilterModal] = useState(false);
  // Verse ids whose translations are expanded -- the reading lists only the
  // Gurmukhi lines by default, same as search results. Each line toggles
  // independently so several can be compared at once.
  const [expandedVerseIds, setExpandedVerseIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!showFilterModal) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setShowFilterModal(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showFilterModal]);

  const punjabiResearchers = useMemo(() => researchers.filter((r) => r.language === "pa"), [researchers]);
  const englishResearchers = useMemo(() => researchers.filter((r) => r.language === "en"), [researchers]);

  // Listing every selected researcher -- rather than only those who have a
  // translation for this verse -- keeps the numbering contiguous and makes a
  // gap in the coverage visible instead of silently absent.
  const visibleResearchers = useMemo(
    () => researchers.filter((r) => selectedIds.has(r.id)),
    [researchers, selectedIds]
  );
  const translationsFor = (verse: VerseResult) =>
    new Map(verse.translations.map((tr) => [tr.researcherId, tr]));

  // Researchers are numbered by position so one can be referred to as
  // "number 4" -- the same number in the filter list and on every
  // translation line. Falls back to the bare name before the list has
  // loaded, rather than showing a meaningless 0.
  const researcherNumbers = useMemo(() => numberResearchers(researchers), [researchers]);
  function labelFor(id: number, name: string) {
    const position = researcherNumbers.get(id);
    return position ? `${n(position)}. ${name}` : name;
  }

  function toggleResearcher(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleGroup(ids: number[], selectAll: boolean) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (selectAll) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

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
        {t.hukamnama.ang} {n(pageNo)}
        {writerName && ` \u00b7 ${writerName}`}
        {raag && ` \u00b7 ${raag}`}
      </p>

      <button type="button" className="filters-trigger" onClick={() => setShowFilterModal(true)}>
        {t.filters.trigger}{" "}
        <span className={selectedIds.size === 0 ? "filter-count filter-count-zero" : "filter-count"}>
          {t.filters.selectedCount(selectedIds.size, researchers.length)}
        </span>
      </button>

      {verses.length > 0 && (
        <FilterFab
          selectedCount={selectedIds.size}
          totalCount={researchers.length}
          onClick={() => setShowFilterModal(true)}
        />
      )}

      {showFilterModal && (
        <div className="modal-overlay" onClick={() => setShowFilterModal(false)}>
          <div
            className="modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={t.filters.trigger}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>{t.filters.trigger}</h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowFilterModal(false)}
                aria-label={t.filters.close}
              >
                ✕
              </button>
            </div>

            {selectedIds.size === 0 && (
              <p className="filter-warning">{t.filters.noneWarning}</p>
            )}

            <div className="filter-toolbar">
              <button
                type="button"
                className="filter-toolbar-action"
                onClick={() => toggleGroup(researchers.map((r) => r.id), true)}
              >
                {t.filters.selectAll}
              </button>
              <span className="filter-toolbar-divider" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                className="filter-toolbar-action"
                onClick={() => toggleGroup(researchers.map((r) => r.id), false)}
              >
                {t.filters.clearAll}
              </button>
            </div>

            <div className="filter-groups">
              <fieldset>
                <legend>{t.filters.punjabi}</legend>
                <div className="filter-group-actions">
                  <button type="button" onClick={() => toggleGroup(punjabiResearchers.map((r) => r.id), true)}>
                    {t.filters.all}
                  </button>
                  <button type="button" onClick={() => toggleGroup(punjabiResearchers.map((r) => r.id), false)}>
                    {t.filters.none}
                  </button>
                </div>
                {punjabiResearchers.map((r) => (
                  <label key={r.id} className="researcher-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(r.id)}
                      onChange={() => toggleResearcher(r.id)}
                    />
                    {labelFor(r.id, r.displayName)}
                  </label>
                ))}
              </fieldset>
              <fieldset>
                <legend>{t.filters.english}</legend>
                <div className="filter-group-actions">
                  <button type="button" onClick={() => toggleGroup(englishResearchers.map((r) => r.id), true)}>
                    {t.filters.all}
                  </button>
                  <button type="button" onClick={() => toggleGroup(englishResearchers.map((r) => r.id), false)}>
                    {t.filters.none}
                  </button>
                </div>
                {englishResearchers.map((r) => (
                  <label key={r.id} className="researcher-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(r.id)}
                      onChange={() => toggleResearcher(r.id)}
                    />
                    {labelFor(r.id, r.displayName)}
                  </label>
                ))}
              </fieldset>
            </div>

            <button type="button" className="modal-done" onClick={() => setShowFilterModal(false)}>
              {t.filters.done}
            </button>
          </div>
        </div>
      )}

      <div className="results">
        {verses.map((v) => {
          const expanded = expandedVerseIds.has(v.id);
          return (
            <article key={v.id} className="verse-card accordion">
              <button
                type="button"
                className="verse-toggle"
                onClick={() => toggleVerseExpanded(v.id)}
                aria-expanded={expanded}
                aria-controls={`hukamnama-translations-${v.id}`}
              >
                <span className="verse-toggle-text">
                  <span className="verse-phrase">{v.phrase}</span>
                </span>
                <span className={expanded ? "verse-chevron open" : "verse-chevron"} aria-hidden="true">
                  ⌄
                </span>
              </button>

              {expanded && (
                <div id={`hukamnama-translations-${v.id}`} className="verse-translations">
                  {/* A line the fuzzy match couldn't place in our own text
                      carries a synthetic negative id and no translations.
                      Listing every researcher there would blame them for a
                      gap that is ours, so it says so plainly instead. */}
                  {v.id < 0 && <p className="no-translations">{t.hukamnama.noMatch}</p>}
                  {v.id >= 0 && selectedIds.size === 0 && (
                    <p className="no-translations">{t.filters.noTranslations}</p>
                  )}
                  {v.id >= 0 && selectedIds.size > 0 && (
                    <ul className="translation-list">
                      {visibleResearchers.map((r) => {
                        const translation = translationsFor(v).get(r.id);
                        return (
                          <li key={r.id}>
                            <span className="translation-source">
                              {labelFor(r.id, r.displayName)}:
                            </span>{" "}
                            {translation ? (
                              translation.text
                            ) : (
                              <span className="translation-absent">
                                {t.filters.noTranslationYet}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </article>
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
