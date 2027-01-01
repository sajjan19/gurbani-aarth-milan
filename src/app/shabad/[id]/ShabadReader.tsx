"use client";

import Link from "next/link";
import { useEffect } from "react";
import AngJump from "@/app/read/AngJump";
import { useLanguage } from "@/components/LanguageProvider";
import { ContinueReading, Pager, ReadBy } from "@/components/ReadingNav";
import { useArrowKeys } from "@/components/useArrowKeys";
import { saveReadingPlace } from "@/components/useReadingPlace";
import VerseReader, { useComparing } from "@/components/VerseReader";
import { authorAndRaag } from "@/lib/authorship";
import type { Researcher, Shabad } from "@/lib/search";

export default function ShabadReader({
  shabad,
  last,
  researchers,
}: {
  shabad: Shabad;
  /** The number of the last shabad. */
  last: number;
  researchers: Researcher[];
}) {
  const { t, lang, n } = useLanguage();
  const comparing = useComparing();
  const { id, lines } = shabad;
  const firstPage = lines[0].page;
  const previous = id > 1 ? `/shabad/${id - 1}` : null;
  const next = id < last ? `/shabad/${id + 1}` : null;
  useArrowKeys(previous, next);

  // As for a page: not when a link led to one verse, nor at the beginning,
  // which is where choosing to read by shabad may have led.
  useEffect(() => {
    if (id > 1 && !window.location.hash) saveReadingPlace(firstPage, id);
  }, [id, firstPage]);

  const pager = (heading: React.ReactNode) => (
    <Pager
      label={t.shabad.title}
      previous={{ href: previous, label: t.shabad.previous }}
      next={{ href: next, label: t.shabad.next }}
    >
      {heading}
      <span>{t.shabad.pages(n(firstPage), n(lines[lines.length - 1].page))}</span>
    </Pager>
  );
  const elsewhere = (
    <div className="read-elsewhere">
      {id > 1 ? (
        <Link href="/shabad/1" className="read-button" prefetch={false}>
          {t.shabad.start}
        </Link>
      ) : (
        <ContinueReading />
      )}
      <AngJump byShabad />
    </div>
  );

  return (
    <main className={comparing ? "page comparing" : "page"}>
      <ReadBy by="shabad" page={firstPage} shabad={id} />
      {pager(<h1>{t.shabad.title}</h1>)}
      <p className="shabad-by">{authorAndRaag(shabad, lang)}</p>
      {elsewhere}

      <VerseReader
        lines={lines}
        researchers={researchers}
        source={`mode=shabad&q=${id}`}
        anchor={(line) => `verse-${line.page}-${line.verse}`}
        divide="pages"
      />

      {pager(<strong>{t.shabad.title}</strong>)}
      {elsewhere}
      <p className="shabad-source">
        {t.shabad.source}{" "}
        <a href="https://github.com/shabados/database" target="_blank" rel="noreferrer">
          Shabad OS
        </a>
      </p>
    </main>
  );
}
