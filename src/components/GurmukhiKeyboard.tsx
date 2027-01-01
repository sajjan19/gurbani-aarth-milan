"use client";

import { useEffect, useRef, type Ref } from "react";
import { useLanguage } from "./LanguageProvider";

const EK_ONKAR = "ੴ";
const NUMERALS = ["੧", "੨", "੩", "੪", "੫", "੬", "੭", "੮", "੯", "੦"];

// Two groups of five to a row, which is how the alphabet is taught and
// recited, so a letter is where a reader expects to find it.
const LETTER_ROWS = [
  ["ੳ", "ਅ", "ੲ", "ਸ", "ਹ", "ਕ", "ਖ", "ਗ", "ਘ", "ਙ"],
  ["ਚ", "ਛ", "ਜ", "ਝ", "ਞ", "ਟ", "ਠ", "ਡ", "ਢ", "ਣ"],
  ["ਤ", "ਥ", "ਦ", "ਧ", "ਨ", "ਪ", "ਫ", "ਬ", "ਭ", "ਮ"],
  ["ਯ", "ਰ", "ਲ", "ਵ", "ੜ", "ਸ਼", "ਖ਼", "ਗ਼", "ਜ਼", "ਫ਼"],
];
const VOWEL_SIGNS = ["ਾ", "ਿ", "ੀ", "ੁ", "ੂ", "ੇ", "ੈ", "ੋ", "ੌ", "ੰ"];
const OTHER_SIGNS = ["ਂ", "ਃ", "ੱ", "਼", "੍"];
const OTHER_LETTERS = ["ਲ਼", "॥"];

// What each sign is called, for screen readers and as a tooltip: the mark
// alone is announced as nothing useful.
const SIGN_NAMES: Record<string, string> = {
  "ਾ": "ਕੰਨਾ",
  "ਿ": "ਸਿਹਾਰੀ",
  "ੀ": "ਬਿਹਾਰੀ",
  "ੁ": "ਔਂਕੜ",
  "ੂ": "ਦੁਲੈਂਕੜ",
  "ੇ": "ਲਾਂ",
  "ੈ": "ਦੁਲਾਂ",
  "ੋ": "ਹੋੜਾ",
  "ੌ": "ਕਨੌੜਾ",
  "ੰ": "ਟਿੱਪੀ",
  "ਂ": "ਬਿੰਦੀ",
  "ੱ": "ਅੱਧਕ",
};

// Vowel signs are combining marks with no letterform of their own, so their
// keys show them on a dotted circle.
const DOTTED_CIRCLE = "\u25cc";

const HOLD_MS = 400;
const REPEAT_MS = 70;

function BackspaceIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d="M9 5.5 H20 A1.5 1.5 0 0 1 21.5 7 V17 A1.5 1.5 0 0 1 20 18.5 H9 L2.5 12 Z M11.5 9.3 L17 14.7 M17 9.3 L11.5 14.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Deletes once when pressed, and keeps deleting while held down. */
function BackspaceKey({ label, onBackspace }: { label: string; onBackspace: () => void }) {
  // The timer outlives the render it started in, and each deletion has to
  // start from the text the last one left.
  const latest = useRef(onBackspace);
  useEffect(() => {
    latest.current = onBackspace;
  });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const repeated = useRef(false);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);

  function repeat() {
    repeated.current = true;
    latest.current();
    timer.current = setTimeout(repeat, REPEAT_MS);
  }

  return (
    <button
      type="button"
      className="keyboard-key command backspace"
      aria-label={label}
      title={label}
      onPointerDown={() => {
        repeated.current = false;
        stop();
        timer.current = setTimeout(repeat, HOLD_MS);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        // Letting go after a hold is a click too, but has done its work.
        if (!repeated.current) onBackspace();
        repeated.current = false;
      }}
    >
      <BackspaceIcon />
    </button>
  );
}

export default function GurmukhiKeyboard({
  ref,
  numeralsOnly,
  onInsert,
  onBackspace,
  onClear,
  onSearch,
}: {
  ref?: Ref<HTMLDivElement>;
  /** An Ang number has no use for the letters. */
  numeralsOnly: boolean;
  onInsert: (char: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onSearch: () => void;
}) {
  const { t } = useLanguage();

  const key = (value: string, kind = "") => (
    <button
      key={value}
      type="button"
      className={`keyboard-key ${kind}`}
      aria-label={SIGN_NAMES[value]}
      title={SIGN_NAMES[value]}
      onClick={() => onInsert(value)}
    >
      <span className="keyboard-key-glyph">{kind === "sign" ? DOTTED_CIRCLE + value : value}</span>
    </button>
  );
  const backspace = <BackspaceKey label={t.keyboard.backspace} onBackspace={onBackspace} />;

  return (
    <div
      className={numeralsOnly ? "gurmukhi-keyboard numerals" : "gurmukhi-keyboard"}
      ref={ref}
      id="gurmukhi-keyboard"
      role="group"
      aria-label={t.search.toggleKeyboard}
      // Keeps the cursor where it is in the box while keys are pressed.
      onMouseDown={(e) => e.preventDefault()}
    >
      <div lang="pa">
        {numeralsOnly ? (
          <>
            <div className="keyboard-row">{NUMERALS.slice(0, 5).map((v) => key(v))}</div>
            <div className="keyboard-row">{NUMERALS.slice(5).map((v) => key(v))}</div>
          </>
        ) : (
          <>
            <div className="keyboard-row numbers">
              {key(EK_ONKAR, "ek-onkar")}
              {NUMERALS.map((v) => key(v))}
            </div>
            {LETTER_ROWS.map((row) => (
              <div key={row[0]} className="keyboard-row fives">
                {row.map((v) => key(v))}
              </div>
            ))}
            <div className="keyboard-row fives">{VOWEL_SIGNS.map((v) => key(v, "sign"))}</div>
            <div className="keyboard-row">
              {OTHER_SIGNS.map((v) => key(v, "sign"))}
              {OTHER_LETTERS.map((v) => key(v))}
              {backspace}
            </div>
          </>
        )}
      </div>
      <div className="keyboard-row">
        <button type="button" className="keyboard-key command" onClick={onClear}>
          {t.keyboard.clear}
        </button>
        {numeralsOnly ? (
          backspace
        ) : (
          <button type="button" className="keyboard-key space" onClick={() => onInsert(" ")}>
            {t.keyboard.space}
          </button>
        )}
        <button type="button" className="keyboard-key command enter" onClick={onSearch}>
          {t.search.searchAction}
        </button>
      </div>
    </div>
  );
}
