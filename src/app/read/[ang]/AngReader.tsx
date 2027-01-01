"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { ContinueReading, Pager, ReadBy } from "@/components/ReadingNav";
import { useArrowKeys } from "@/components/useArrowKeys";
import { saveReadingPlace } from "@/components/useReadingPlace";
import VerseReader, { useComparing } from "@/components/VerseReader";
import { FIRST_ANG, LAST_ANG } from "@/lib/ang";
import type { Ang, Researcher } from "@/lib/search";
import AngJump from "../AngJump";

export default function AngReader({
  ang,
  text,
  researchers,
  opening = false,
}: {
  ang: number;
  text: Ang;
  researchers: Researcher[];
  /** Shown because Read was chosen, and not this page in particular. */
  opening?: boolean;
}) {
  const { t, n } = useLanguage();
  const comparing = useComparing();
  const previous = ang > FIRST_ANG ? `/read/${ang - 1}` : null;
  const next = ang < LAST_ANG ? `/read/${ang + 1}` : null;
  useArrowKeys(previous, next);

  // Opening Read, or following a link to one verse, shouldn't lose the place of someone partway through.
  useEffect(() => {
    if (!opening && !window.location.hash) saveReadingPlace(ang);
  }, [ang, opening]);

  const title = `${t.nav2.page} ${n(ang)}`;
  const pager = (heading: React.ReactNode) => (
    <Pager
      label={t.nav2.page}
      previous={{ href: previous, label: t.read.previousPage }}
      next={{ href: next, label: t.read.nextPage }}
    >
      {heading}
      <span>{t.read.ofPages}</span>
    </Pager>
  );
  const elsewhere = (
    <div className="read-elsewhere">
      {ang > FIRST_ANG ? (
        <Link href={`/read/${FIRST_ANG}`} className="read-button">
          {t.read.start}
        </Link>
      ) : (
        opening && <ContinueReading />
      )}
      <AngJump />
    </div>
  );

  return (
    <main className={comparing ? "page comparing" : "page"}>
      <ReadBy by="page" page={ang} shabad={text.shabad} />
      {pager(<h1>{title}</h1>)}
      {elsewhere}

      <VerseReader
        lines={text.lines}
        researchers={researchers}
        source={`mode=page&q=${ang}`}
        anchor={(line) => `verse-${line.verse}`}
        divide="shabads"
        continued={text.continued}
      />

      {pager(<strong>{title}</strong>)}
      {elsewhere}
    </main>
  );
}
