"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { saveReadingPlace, useReadingPlace } from "@/components/useReadingPlace";
import VerseReader, { useComparing } from "@/components/VerseReader";
import type { AngLine, Researcher } from "@/lib/search";
import { FIRST_ANG, LAST_ANG } from "@/lib/ang";
import AngJump from "../AngJump";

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
  const place = useReadingPlace();
  const comparing = useComparing();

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

  return (
    <main className={comparing ? "page comparing" : "page"}>
      {pager(
        <h1>
          {t.nav2.page} {n(ang)}
        </h1>
      )}
      {elsewhere}

      <VerseReader
        lines={lines}
        researchers={researchers}
        source={`mode=page&q=${ang}`}
        anchor={(line) => `verse-${line.verse}`}
      />

      {pager(
        <strong>
          {t.nav2.page} {n(ang)}
        </strong>
      )}
      {elsewhere}
    </main>
  );
}
