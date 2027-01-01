"use client";

import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";
import VerseReader, { useComparing } from "@/components/VerseReader";
import { findAuthor, findRaag, raagTitle } from "@/lib/authorship";
import { versePath } from "@/lib/citation";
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
  const author = findAuthor(shabad.author);
  const raag = raagTitle(findRaag(shabad.raag)!, lang);

  return (
    <main className={comparing ? "page comparing" : "page"}>
      <div className="shabad-heading">
        <h1>{t.shabad.title}</h1>
        <p>
          {author && `${author[lang]} · `}
          {raag}
          {" · "}
          <Link href={versePath(lines[0])} prefetch={false}>
            {t.shabad.pages(n(lines[0].page), n(lines[lines.length - 1].page))}
          </Link>
        </p>
      </div>

      <VerseReader
        lines={lines}
        researchers={researchers}
        source={`mode=shabad&q=${id}`}
        anchor={(line) => `verse-${line.page}-${line.verse}`}
      />

      <nav className="shabad-nav" aria-label={t.shabad.title}>
        {id > 1 && (
          <Link href={`/shabad/${id - 1}`} className="read-button" prefetch={false}>
            ← {t.shabad.previous}
          </Link>
        )}
        {id < last && (
          <Link href={`/shabad/${id + 1}`} className="read-button primary" prefetch={false}>
            {t.shabad.next} →
          </Link>
        )}
      </nav>
      <p className="shabad-source">
        {t.shabad.source}{" "}
        <a href="https://github.com/shabados/database" target="_blank" rel="noreferrer">
          Shabad OS
        </a>
      </p>
    </main>
  );
}
