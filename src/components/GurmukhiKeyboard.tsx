"use client";

import type { Ref } from "react";
import { useLanguage } from "./LanguageProvider";

const LETTERS = [
  "ੳ", "ਅ", "ੲ", "ਸ", "ਹ", "ਕ", "ਖ", "ਗ", "ਘ", "ਙ",
  "ਚ", "ਛ", "ਜ", "ਝ", "ਞ", "ਟ", "ਠ", "ਡ", "ਢ", "ਣ",
  "ਤ", "ਥ", "ਦ", "ਧ", "ਨ", "ਪ", "ਫ", "ਬ", "ਭ", "ਮ",
  "ਯ", "ਰ", "ਲ", "ਵ", "ੜ", "ਲ਼", "ਸ਼", "ਖ਼", "ਗ਼", "ਜ਼", "ਫ਼",
];
const VOWEL_SIGNS = ["ਾ", "ਿ", "ੀ", "ੁ", "ੂ", "ੇ", "ੈ", "ੋ", "ੌ", "ਂ", "ਃ", "ੰ", "ੱ", "਼", "੍"];
const SYMBOLS = ["॥", "ੴ"];
const NUMERALS = ["੦", "੧", "੨", "੩", "੪", "੫", "੬", "੭", "੮", "੯"];

// Vowel signs are combining marks with no letterform of their own, so their
// keys show them on a dotted circle.
const DOTTED_CIRCLE = "\u25cc";

type Key = { value: string; label: string };
const plain = (values: string[]): Key[] => values.map((value) => ({ value, label: value }));

const NUMERAL_KEYS = plain(NUMERALS);
const ALL_KEYS: Key[] = [
  ...plain(LETTERS),
  ...VOWEL_SIGNS.map((value) => ({ value, label: DOTTED_CIRCLE + value })),
  ...plain(SYMBOLS),
  ...NUMERAL_KEYS,
];

export default function GurmukhiKeyboard({
  ref,
  numeralsOnly,
  onInsert,
  onBackspace,
  onClear,
}: {
  ref?: Ref<HTMLDivElement>;
  /** An Ang number has no use for the letters. */
  numeralsOnly: boolean;
  onInsert: (char: string) => void;
  onBackspace: () => void;
  onClear: () => void;
}) {
  const { t } = useLanguage();
  const keys = numeralsOnly ? NUMERAL_KEYS : ALL_KEYS;

  return (
    <div
      className="gurmukhi-keyboard"
      ref={ref}
      id="gurmukhi-keyboard"
      role="group"
      aria-label={t.search.toggleKeyboard}
    >
      {/* Space sits up here with the other controls: below the letters it
          would be off the bottom of a phone screen. */}
      <div className="keyboard-controls">
        {!numeralsOnly && (
          <button type="button" className="keyboard-key special space" onClick={() => onInsert(" ")}>
            {t.keyboard.space}
          </button>
        )}
        <button type="button" className="keyboard-key special" onClick={onBackspace}>
          ⌫ {t.keyboard.backspace}
        </button>
        <button type="button" className="keyboard-key special" onClick={onClear}>
          {t.keyboard.clear}
        </button>
      </div>
      <div className={numeralsOnly ? "keyboard-grid numerals" : "keyboard-grid"} lang="pa">
        {keys.map((key) => (
          <button
            key={key.value}
            type="button"
            className="keyboard-key"
            onClick={() => onInsert(key.value)}
          >
            <span className="keyboard-key-glyph">{key.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
