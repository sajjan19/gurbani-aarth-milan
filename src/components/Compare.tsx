"use client";

import { cite, versePath } from "@/lib/citation";
import { numberResearchers } from "@/lib/researcherNumbers";
import type { Researcher, VerseResult } from "@/lib/search";
import { storedValue } from "@/lib/storedValue";
import CopyButton from "./CopyButton";
import { CopyIcon } from "./icons";
import { useLanguage } from "./LanguageProvider";

// Shared by every comparison on the site. Saved by key: ids are only row
// numbers, and change when the data does.
const pairStore = storedValue("gam-compare");

/** The two researchers being compared. */
export function useComparePair(researchers: Researcher[]): Researcher[] {
  const { lang } = useLanguage();
  const savedKeys = (pairStore.use() ?? "").split("\n");
  const byKey = (key: string) => researchers.find((r) => r.key === key);
  // Until the reader chooses, two in their own language. In Punjabi these
  // are the two covering most of the text; the first in the list skips
  // four verses in ten.
  const own = researchers.filter((r) => r.language === lang);
  const [first, second] = lang === "pa" ? [own[1], own[7]] : own;
  return [byKey(savedKeys[0]) ?? first, byKey(savedKeys[1]) ?? second];
}

export function ComparePickers({ researchers }: { researchers: Researcher[] }) {
  const { t, n } = useLanguage();
  const pair = useComparePair(researchers);
  const numbers = numberResearchers(researchers);

  function choose(side: number, key: string) {
    const keys = pair.map((r) => r.key);
    // Picking the one on the other side swaps them: one researcher beside
    // themselves compares nothing.
    if (keys[1 - side] === key) keys[1 - side] = keys[side];
    keys[side] = key;
    pairStore.set(keys.join("\n"));
  }

  return (
    <div className="compare-pickers">
      {pair.map((chosen, side) => (
        <select
          key={side}
          aria-label={side === 0 ? t.compare.first : t.compare.second}
          value={chosen.key}
          onChange={(e) => choose(side, e.target.value)}
        >
          {(["pa", "en"] as const).map((language) => (
            <optgroup key={language} label={language === "pa" ? t.filters.punjabi : t.filters.english}>
              {researchers
                .filter((r) => r.language === language)
                .map((r) => (
                  <option key={r.key} value={r.key}>
                    {n(numbers.get(r.id) ?? "")}. {r.displayName}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      ))}
    </div>
  );
}

/** One verse's two translations, facing each other. */
export function ComparePair({ verse, researchers }: { verse: VerseResult; researchers: Researcher[] }) {
  const { t, lang } = useLanguage();
  const pair = useComparePair(researchers);

  return (
    <div className="compare-pair">
      {pair.map((r) => {
        const translation = verse.translations.find((tr) => tr.researcherId === r.id);
        return (
          <div key={r.key} lang={r.language}>
            <div className="compare-name">
              <span className="translation-source">{r.displayName}</span>
              {translation && (
                <CopyButton
                  className="translation-copy"
                  label={<CopyIcon />}
                  title={t.verse.copyWith(r.displayName)}
                  text={() => `${cite(verse, translation)}\n${location.origin}${versePath(verse)}`}
                />
              )}
            </div>
            {translation ? (
              <p>{translation.text}</p>
            ) : (
              <p className="translation-absent" lang={lang}>
                {t.filters.noTranslationYet}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
