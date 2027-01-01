"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { authorAndRaag } from "@/lib/authorship";
import type { AngLine, Researcher, VerseResult } from "@/lib/search";
import { storedValue } from "@/lib/storedValue";
import CompareView from "./CompareView";
import { ChevronIcon } from "./icons";
import { useLanguage } from "./LanguageProvider";
import ResearcherFilter from "./ResearcherFilter";
import TranslationList from "./TranslationList";
import { useResearcherSelection } from "./useResearcherSelection";

// Kept, so that turning the page stays in the same view.
const viewStore = storedValue("gam-read-view");

function subscribeToHash(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

/** Whether two researchers are being compared, which needs a wider page. */
export function useComparing(): boolean {
  return viewStore.use() === "compare";
}

/**
 * Verses to read one after another, each opening to its translations, or all
 * of them with two researchers facing each other. Used for a page and for a
 * shabad; give it a key, so that moving to another starts afresh.
 */
export default function VerseReader({
  lines,
  researchers,
  source,
  anchor,
  divide,
  continued = false,
}: {
  lines: AngLine[];
  researchers: Researcher[];
  /** What to ask the search for, to get these verses' translations. */
  source: string;
  /** The id a link to a verse points at. */
  anchor: (line: AngLine) => string;
  /** What to mark the start of: each shabad on a page, or each new page in a shabad. */
  divide: "shabads" | "pages";
  /** Whether the first shabad began before these lines. */
  continued?: boolean;
}) {
  const { t, lang, n } = useLanguage();
  const { selectedIds, setSelectedIds } = useResearcherSelection(researchers);
  const [openIds, setOpenIds] = useState<Set<number>>(new Set());
  const allOpen = lines.length > 0 && lines.every((line) => openIds.has(line.id));

  // Fifteen translations of every line outweigh its text many times over,
  // so they are fetched when a line is first opened, for all of them at once.
  const [verses, setVerses] = useState<Map<number, VerseResult> | null>(null);
  const [failed, setFailed] = useState(false);
  const requested = useRef(false);

  const comparing = useComparing();
  // The verse a link pointed to. CSS :target misses in-app navigation.
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash, () => "");

  const loadTranslations = useCallback(() => {
    if (requested.current) return;
    requested.current = true;
    fetch(`/api/search?${source}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`Translations failed: ${res.status}`);
        const data: { results: VerseResult[] } = await res.json();
        setVerses(new Map(data.results.map((v) => [v.id, v])));
        setFailed(false);
      })
      .catch(() => {
        requested.current = false;
        setFailed(true);
      });
  }, [source]);

  useEffect(() => {
    if (comparing) loadTranslations();
  }, [comparing, loadTranslations]);

  function toggle(id: number) {
    loadTranslations();
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  function divider(i: number) {
    const line = lines[i];
    const before = lines[i - 1];
    if (divide === "pages") {
      return before && before.page !== line.page ? (
        <p className="reading-page">
          {t.nav2.page} {n(line.page)}
        </p>
      ) : null;
    }
    if (before?.shabad === line.shabad) return null;
    return (
      <div className="shabad-mark">
        <h2>
          {authorAndRaag(line, lang)}
          {i === 0 && continued && <span> ({t.shabad.continued})</span>}
        </h2>
        <Link href={`/shabad/${line.shabad}`} prefetch={false}>
          {t.shabad.whole}
        </Link>
      </div>
    );
  }

  const loadError = (
    <p className="error" role="alert">
      {t.read.translationsFailed}{" "}
      <button type="button" className="pill-button" onClick={loadTranslations}>
        {t.search.retry}
      </button>
    </p>
  );

  return (
    <>
      <div className="reading-tools">
        <div className="view-choice" role="group" aria-label={t.compare.view}>
          <button type="button" aria-pressed={!comparing} className={comparing ? undefined : "active"} onClick={() => viewStore.set(null)}>
            {t.compare.read}
          </button>
          <button type="button" aria-pressed={comparing} className={comparing ? "active" : undefined} onClick={() => viewStore.set("compare")}>
            {t.compare.compare}
          </button>
        </div>
        {!comparing && (
          <div>
            <ResearcherFilter
              researchers={researchers}
              selectedIds={selectedIds}
              onChange={setSelectedIds}
              floating={openIds.size > 0}
              compact
            />
            <button
              type="button"
              className="reading-tool"
              onClick={() => {
                loadTranslations();
                setOpenIds(allOpen ? new Set() : new Set(lines.map((line) => line.id)));
              }}
            >
              {allOpen ? t.hukamnama.collapseAll : t.hukamnama.expandAll}
            </button>
          </div>
        )}
      </div>

      {comparing ? (
        <>
          {failed && loadError}
          <CompareView lines={lines} divider={divider} verses={verses} failed={failed} researchers={researchers} />
        </>
      ) : (
        <div className="reading">
          {lines.map((line, i) => {
            const open = openIds.has(line.id);
            const verse = verses?.get(line.id);
            return (
              <Fragment key={line.id}>
                {divider(i)}
                <div
                  id={anchor(line)}
                  className={`reading-line${open ? " open" : ""}${hash === `#${anchor(line)}` ? " marked" : ""}`}
                >
                  <button
                    type="button"
                    className="reading-toggle"
                    onClick={() => toggle(line.id)}
                    aria-expanded={open}
                    aria-controls={`translations-${line.id}`}
                  >
                    <span className="reading-phrase" lang="pa">
                      {line.phrase}
                    </span>
                    <ChevronIcon open={open} />
                  </button>
                  {open && (
                    <div id={`translations-${line.id}`} className="reading-translations">
                      {verse ? (
                        <TranslationList verse={verse} researchers={researchers} selectedIds={selectedIds} />
                      ) : failed ? (
                        loadError
                      ) : (
                        <p className="no-translations" role="status">
                          {t.read.loadingTranslations}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </Fragment>
            );
          })}
        </div>
      )}
    </>
  );
}
