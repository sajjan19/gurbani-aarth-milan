"use client";

import { AUTHORS, RAAGS } from "@/lib/authorship";
import { useLanguage } from "./LanguageProvider";

const AUTHOR_GROUPS = ["gurus", "bhagats", "others", "bhatts"] as const;
const RAAG_GROUPS = ["raags", "compositions"] as const;

/** Two lists that narrow a search to one author, one raag, or both. */
export default function AuthorRaagFilter({
  author,
  raag,
  onChange,
}: {
  author: string | null;
  raag: string | null;
  onChange: (author: string | null, raag: string | null) => void;
}) {
  const { t, lang } = useLanguage();

  return (
    <div className="author-raag">
      <select
        aria-label={t.filters.author}
        className={author ? "chosen" : undefined}
        value={author ?? ""}
        onChange={(e) => onChange(e.target.value || null, raag)}
      >
        <option value="">{t.filters.allAuthors}</option>
        {AUTHOR_GROUPS.map((group) => (
          <optgroup key={group} label={t.filters[group]}>
            {AUTHORS.filter((a) => a.group === group).map((a) => (
              <option key={a.key} value={a.key}>
                {a[lang]}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <select
        aria-label={t.filters.raag}
        className={raag ? "chosen" : undefined}
        value={raag ?? ""}
        onChange={(e) => onChange(author, e.target.value || null)}
      >
        <option value="">{t.filters.allRaags}</option>
        {RAAG_GROUPS.map((group) => (
          <optgroup key={group} label={t.filters[group]}>
            {RAAGS.filter((r) => r.group === group).map((r) => (
              <option key={r.key} value={r.key}>
                {r[lang]}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
