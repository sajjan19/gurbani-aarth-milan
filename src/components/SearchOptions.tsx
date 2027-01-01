"use client";

import { CloseIcon } from "./icons";
import { useLanguage } from "./LanguageProvider";

/** `tab` names the tab a past search was made in, when that is another one. */
export type SearchOption = { mode: string; q: string; past: boolean; tab?: string };

export const OPTIONS_ID = "search-options";
export const optionId = (index: number) => `${OPTIONS_ID}-${index}`;

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 7.5 V12 L15 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function SmallSearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M20 20 L16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

// The list under the search box: past searches while it is empty, ways to
// finish the word once typing starts. `inline` sets it as one row above the
// on-screen keyboard, where a list would cover the keys.
export default function SearchOptions({
  options,
  active,
  inline,
  onChoose,
  onForget,
  onClear,
}: {
  options: SearchOption[];
  active: number;
  inline: boolean;
  onChoose: (option: SearchOption) => void;
  onForget: (option: SearchOption) => void;
  onClear: (() => void) | null;
}) {
  const { t, n } = useLanguage();
  const label = onClear ? t.search.recentSearches : t.search.suggestions;

  return (
    <div
      className={inline ? "search-options inline" : "search-options"}
      // Keeps the cursor in the box while an option is being clicked.
      onMouseDown={(e) => e.preventDefault()}
    >
      {onClear && !inline && (
        <div className="search-options-head">
          <span>{label}</span>
          <button type="button" onClick={onClear}>
            {t.search.clearHistory}
          </button>
        </div>
      )}
      <ul role="listbox" id={OPTIONS_ID} aria-label={label}>
        {options.map((option, i) => {
          const { mode, q, past, tab } = option;
          return (
          <li key={`${mode} ${q}`} role="presentation" className={i === active ? "search-option active" : "search-option"}>
            <div
              role="option"
              id={optionId(i)}
              aria-selected={i === active}
              className="search-option-text"
              lang={/[a-z]/i.test(q) ? "en" : "pa"}
              onClick={() => onChoose(option)}
            >
              {!inline && (past ? <ClockIcon /> : <SmallSearchIcon />)}
              <span>{/^[0-9]+$/.test(q) ? n(q) : q}</span>
              {tab && <small>{tab}</small>}
            </div>
            {past && !inline && (
              <button
                type="button"
                className="search-option-forget"
                aria-label={t.search.forgetSearch(q)}
                title={t.search.forgetSearch(q)}
                onClick={() => onForget(option)}
              >
                <CloseIcon />
              </button>
            )}
          </li>
          );
        })}
      </ul>
    </div>
  );
}
