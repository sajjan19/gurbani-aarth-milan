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
const EK_ONKAR = "ੴ";
const DANDA = "॥";
const NUMERALS = ["੦", "੧", "੨", "੩", "੪", "੫", "੬", "੭", "੮", "੯"];

// Vowel signs are combining marks with no letterform of their own, so their
// keys show them on a dotted circle.
const DOTTED_CIRCLE = "\u25cc";

// `kind` sets how wide a key is, which is what makes every row come out
// full: see .keyboard-grid in globals.css before adding or removing keys.
type Key = { value: string; label: string; kind: "letter" | "symbol" | "symbol first" | "numeral" };
const plain = (values: string[], kind: Key["kind"]): Key[] =>
  values.map((value) => ({ value, label: value, kind }));

const NUMERAL_KEYS = plain(NUMERALS, "numeral");
const ALL_KEYS: Key[] = [
  ...plain([EK_ONKAR], "symbol first"),
  ...plain(LETTERS, "letter"),
  ...VOWEL_SIGNS.map((value): Key => ({ value, label: DOTTED_CIRCLE + value, kind: "letter" })),
  ...plain([DANDA], "symbol"),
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

  // Under the letters where there is room for it, as on any keyboard. On a
  // phone that would be off the bottom of the screen, so it moves up beside
  // Backspace; only one of the two is ever displayed.
  const space = (position: "above" | "below") =>
    !numeralsOnly && (
      <button
        type="button"
        className={`keyboard-key special space ${position}`}
        onClick={() => onInsert(" ")}
      >
        {t.keyboard.space}
      </button>
    );

  return (
    <div
      className="gurmukhi-keyboard"
      ref={ref}
      id="gurmukhi-keyboard"
      role="group"
      aria-label={t.search.toggleKeyboard}
    >
      <div className="keyboard-controls">
        {space("above")}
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
            className={`keyboard-key ${key.kind}`}
            onClick={() => onInsert(key.value)}
          >
            <span className="keyboard-key-glyph">{key.label}</span>
          </button>
        ))}
      </div>
      {space("below")}
    </div>
  );
}
