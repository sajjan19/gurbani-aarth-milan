"use client";

import { useState } from "react";
import type { Researcher, VerseResult } from "@/lib/search";
import { numberResearchers } from "@/lib/researcherNumbers";
import { cite, versePath } from "@/lib/citation";
import { ComparePair, ComparePickers } from "./Compare";
import CopyButton from "./CopyButton";
import { CopyIcon } from "./icons";
import { useLanguage } from "./LanguageProvider";
import VerseActions from "./VerseActions";

// Wraps whatever `pattern` matches in <mark>. The pattern must have exactly
// one capture group, so split() leaves the matches at the odd indices.
export function Highlighted({ text, pattern }: { text: string; pattern: RegExp | null }) {
  if (!pattern) return text;
  return text.split(pattern).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="verse-highlight">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

// One verse's translations, for the researchers being shown.
//
// Every selected researcher is listed, rather than only those who have a
// translation for this verse: it keeps the numbering contiguous and makes a
// gap in the coverage visible instead of silently absent.
export default function TranslationList({
  verse,
  researchers,
  selectedIds,
  pattern = null,
}: {
  verse: VerseResult;
  researchers: Researcher[];
  selectedIds: Set<number>;
  /** Words to mark, in the English translations only. */
  pattern?: RegExp | null;
}) {
  const { t, lang, n } = useLanguage();

  const [comparing, setComparing] = useState(false);
  const actions = (
    <VerseActions verse={verse} comparing={comparing} onCompare={() => setComparing(!comparing)} />
  );

  // Chosen apart from the filter, so either can be used without the other.
  if (comparing) {
    return (
      <>
        {actions}
        <ComparePickers researchers={researchers} />
        <ComparePair verse={verse} researchers={researchers} />
      </>
    );
  }

  if (selectedIds.size === 0) {
    return (
      <>
        {actions}
        <p className="no-translations">{t.filters.noTranslations}</p>
      </>
    );
  }

  const numbers = numberResearchers(researchers);
  const byResearcher = new Map(verse.translations.map((tr) => [tr.researcherId, tr]));

  return (
    <>
      {actions}
      <ul className="translation-list">
        {researchers
          .filter((r) => selectedIds.has(r.id))
          .map((r) => {
            const translation = byResearcher.get(r.id);
            return (
              <li key={r.id} lang={r.language}>
                <div>
                  <span className="translation-source">
                    {n(numbers.get(r.id) ?? "")}. {r.displayName}:
                  </span>{" "}
                  {translation ? (
                    <Highlighted
                      text={translation.text}
                      pattern={r.language === "en" ? pattern : null}
                    />
                  ) : (
                    <span className="translation-absent" lang={lang}>
                      {t.filters.noTranslationYet}
                    </span>
                  )}
                </div>
                {translation && (
                  <CopyButton
                    className="translation-copy"
                    label={<CopyIcon />}
                    title={t.verse.copyWith(r.displayName)}
                    text={() => `${cite(verse, translation)}\n${location.origin}${versePath(verse)}`}
                  />
                )}
              </li>
            );
          })}
      </ul>
    </>
  );
}
