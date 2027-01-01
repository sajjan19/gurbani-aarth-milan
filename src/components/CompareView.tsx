"use client";

import { Fragment } from "react";
import { ComparePair, ComparePickers } from "./Compare";
import { useLanguage } from "./LanguageProvider";
import type { AngLine, Researcher, VerseResult } from "@/lib/search";

/** A run of verses with two researchers' translations facing each other. */
export default function CompareView({
  lines,
  divider,
  verses,
  failed,
  researchers,
}: {
  lines: AngLine[];
  /** What goes above a line, where something new begins. */
  divider: (index: number) => React.ReactNode;
  /** Null while the translations are on their way. */
  verses: Map<number, VerseResult> | null;
  failed: boolean;
  researchers: Researcher[];
}) {
  const { t } = useLanguage();

  return (
    <div className="compare">
      <ComparePickers researchers={researchers} />
      {lines.map((line, i) => {
        const verse = verses?.get(line.id);
        return (
          <Fragment key={line.id}>
            {divider(i)}
            <section className="compare-verse">
              <p className="reading-phrase" lang="pa">
                {line.phrase}
              </p>
              {verse ? (
                <ComparePair verse={verse} researchers={researchers} />
              ) : (
                !failed && <p className="no-translations">{t.read.loadingTranslations}</p>
              )}
            </section>
          </Fragment>
        );
      })}
    </div>
  );
}
