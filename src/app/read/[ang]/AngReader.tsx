"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronIcon } from "@/components/icons";
import { useLanguage } from "@/components/LanguageProvider";
import ResearcherFilter from "@/components/ResearcherFilter";
import TranslationList from "@/components/TranslationList";
import { useResearcherSelection } from "@/components/useResearcherSelection";
import { saveReadingPlace } from "@/components/useReadingPlace";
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
}: {
  ang: number;
  lines: AngLine[];
  researchers: Researcher[];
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

  // Following a link to one verse is looking something up, and shouldn't
  // lose the place of someone partway through.
  useEffect(() => {
    if (!window.location.hash) saveReadingPlace(ang);
  }, [ang]);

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

  const turn = (to: number, label: string) =>
    to >= FIRST_ANG && to <= LAST_ANG ? (
      <Link href={`/read/${to}`}>{label}</Link>
    ) : (
      <span className="page-nav-end" />
    );
  const previous = turn(ang - 1, `← ${t.nav2.previous}`);
  const next = turn(ang + 1, `${t.nav2.next} →`);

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
      <nav className="page-nav read-nav" aria-label={t.nav2.page}>
        {previous}
        <h1>
          {t.nav2.page} {n(ang)}
        </h1>
        {next}
      </nav>

      <div className="view-choice" role="group" aria-label={t.compare.view}>
        <button type="button" aria-pressed={!comparing} className={comparing ? undefined : "active"} onClick={() => viewStore.set(null)}>
          {t.compare.read}
        </button>
        <button type="button" aria-pressed={comparing} className={comparing ? "active" : undefined} onClick={() => viewStore.set("compare")}>
          {t.compare.compare}
        </button>
      </div>

      {comparing ? (
        <>
          {failed && loadError}
          <CompareView lines={lines} verses={verses} failed={failed} researchers={researchers} />
        </>
      ) : (
        <>
          <ResearcherFilter
            researchers={researchers}
            selectedIds={selectedIds}
            onChange={setSelectedIds}
            floating={openIds.size > 0}
          />
          <div className="reading-actions">
            <button
              type="button"
              className="pill-button"
              onClick={() => {
                loadTranslations();
                setOpenIds(allOpen ? new Set() : new Set(lines.map((line) => line.id)));
              }}
            >
              {allOpen ? t.hukamnama.collapseAll : t.hukamnama.expandAll}
            </button>
          </div>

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

        </>
      )}

      <nav className="page-nav page-nav-bottom" aria-label={t.nav2.page}>
        {previous}
        {next}
      </nav>
      <AngJump />
    </main>
  );
}
