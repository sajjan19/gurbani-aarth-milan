"use client";

import { ComparePair, ComparePickers } from "@/components/Compare";
import { useLanguage } from "@/components/LanguageProvider";
import type { AngLine, Researcher, VerseResult } from "@/lib/search";

/** An Ang with two researchers' translations facing each other. */
export default function CompareView({
  lines,
  verses,
  failed,
  researchers,
}: {
  lines: AngLine[];
  /** Null while the translations are on their way. */
  verses: Map<number, VerseResult> | null;
  failed: boolean;
  researchers: Researcher[];
}) {
  const { t } = useLanguage();

  return (
    <div className="compare">
      <ComparePickers researchers={researchers} />
      {lines.map((line) => {
        const verse = verses?.get(line.id);
        return (
          <section key={line.id} className="compare-verse">
            <p className="reading-phrase" lang="pa">
              {line.phrase}
            </p>
            {verse ? (
              <ComparePair verse={verse} researchers={researchers} />
            ) : (
              !failed && <p className="no-translations">{t.read.loadingTranslations}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
