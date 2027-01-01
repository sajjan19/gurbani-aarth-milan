"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronIcon } from "@/components/icons";
import { useLanguage } from "@/components/LanguageProvider";
import ResearcherFilter from "@/components/ResearcherFilter";
import TranslationList from "@/components/TranslationList";
import { useResearcherSelection } from "@/components/useResearcherSelection";
import { saveReadingPlace, useReadingPlace } from "@/components/useReadingPlace";
import type { AngLine, Researcher, VerseResult } from "@/lib/search";
import { FIRST_ANG, LAST_ANG } from "@/lib/ang";
import { storedValue } from "@/lib/storedValue";
import AngJump from "../AngJump";
import CompareView from "./CompareView";

// Kept, so that turning the page stays in the same view.
const viewStore = storedValue("gam-read-view");

function subscribeToHash(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

export default function AngReader({
  ang,
  lines,
  researchers,
  opening = false,
}: {
  ang: number;
  lines: AngLine[];
  researchers: Researcher[];
  /** Shown because Read was chosen, and not this page in particular. */
  opening?: boolean;
}) {
  const { t, n } = useLanguage();
  const router = useRouter();
  const { selectedIds, setSelectedIds } = useResearcherSelection(researchers);
  const [openIds, setOpenIds] = useState<Set<number>>(new Set());
  const allOpen = lines.length > 0 && lines.every((line) => openIds.has(line.id));

  // Fifteen translations of a whole Ang outweigh its text many times over,
  // so they are fetched when a line is first opened, for the Ang at once.
  const [verses, setVerses] = useState<Map<number, VerseResult> | null>(null);
  const [failed, setFailed] = useState(false);
  const requested = useRef(false);

  const place = useReadingPlace();
  const comparing = viewStore.use() === "compare";
  // The verse a link pointed to. CSS :target misses in-app navigation.
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash, () => "");

  const loadTranslations = useCallback(() => {
    if (requested.current) return;
    requested.current = true;
    fetch(`/api/search?mode=page&q=${ang}`)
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
  }, [ang]);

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

  // Opening Read, or following a link to one verse, shouldn't lose the place of someone partway through.
  useEffect(() => {
    if (!opening && !window.location.hash) saveReadingPlace(ang);
  }, [ang, opening]);

  // The arrow keys turn the page, unless they are wanted for something else.
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if ((e.target as HTMLElement).closest("input, textarea, select, dialog")) return;
      if (e.key === "ArrowLeft" && ang > FIRST_ANG) router.push(`/read/${ang - 1}`);
      if (e.key === "ArrowRight" && ang < LAST_ANG) router.push(`/read/${ang + 1}`);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [ang, router]);

  // At either end the button stays, greyed, so the other keeps its place.
  const turn = (to: number, label: string, className: string) =>
    to >= FIRST_ANG && to <= LAST_ANG ? (
      <Link href={`/read/${to}`} className={`read-button ${className}`}>
        {label}
      </Link>
    ) : (
      <span className={`read-button ${className} unavailable`} aria-hidden="true">
        {label}
      </span>
    );
  const pager = (heading: React.ReactNode) => (
    <nav className="pager" aria-label={t.nav2.page}>
      {turn(ang - 1, `← ${t.read.previousPage}`, "previous")}
      <div className="pager-place">
        {heading}
        <span>{t.read.ofPages}</span>
      </div>
      {turn(ang + 1, `${t.read.nextPage} →`, "primary")}
    </nav>
  );
  const elsewhere = (
    <div className="read-elsewhere">
      {ang > FIRST_ANG ? (
        <Link href={`/read/${FIRST_ANG}`} className="read-button">
          {t.read.start}
        </Link>
      ) : (
        opening &&
        place !== null &&
        place > FIRST_ANG && (
          <Link href={`/read/${place}`} className="read-button">
            {t.read.continueFrom(n(place))}
          </Link>
        )
      )}
      <AngJump />
    </div>
  );

  const loadError = (
    <p className="error" role="alert">
      {t.read.translationsFailed}{" "}
      <button type="button" className="pill-button" onClick={loadTranslations}>
        {t.search.retry}
      </button>
    </p>
  );

  return (
    <main className={comparing ? "page comparing" : "page"}>
      {pager(
        <h1>
          {t.nav2.page} {n(ang)}
        </h1>
      )}
      {elsewhere}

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
          <CompareView lines={lines} verses={verses} failed={failed} researchers={researchers} />
        </>
      ) : (
        <div className="reading">
          {lines.map((line) => {
            const open = openIds.has(line.id);
            const verse = verses?.get(line.id);
            return (
              <div
                key={line.id}
                id={`verse-${line.verse}`}
                className={`reading-line${open ? " open" : ""}${hash === `#verse-${line.verse}` ? " marked" : ""}`}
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
            );
          })}
        </div>
      )}

      {pager(
        <strong>
          {t.nav2.page} {n(ang)}
        </strong>
      )}
      {elsewhere}
    </main>
  );
}
