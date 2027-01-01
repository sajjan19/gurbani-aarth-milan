"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AuthorRaagFilter from "@/components/AuthorRaagFilter";
import GurmukhiKeyboard from "@/components/GurmukhiKeyboard";
import { ChevronIcon } from "@/components/icons";
import { useLanguage } from "@/components/LanguageProvider";
import ResearcherFilter from "@/components/ResearcherFilter";
import TranslationList, { Highlighted } from "@/components/TranslationList";
import SearchOptions, { optionId, OPTIONS_ID, type SearchOption } from "@/components/SearchOptions";
import { useResearcherSelection } from "@/components/useResearcherSelection";
import {
  forgetAllSearches,
  forgetSearch,
  rememberSearch,
  useSearchHistory,
} from "@/components/useSearchHistory";
import { useSuggestions } from "@/components/useSuggestions";
import { findAuthor, findRaag, raagTitle } from "@/lib/authorship";
import { matchInitials } from "@/lib/initials";
import { numberResearchers } from "@/lib/researcherNumbers";
import { applyTypedInput, convertTyped, type TypingMode } from "@/lib/romanInput";
import type { Researcher, VerseResult, Within } from "@/lib/search";
import { joinStandingVowels } from "@/lib/standingVowels";
import { matchesAllWords, translationPattern, translationWords } from "@/lib/translationTerms";

function KeyboardIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <rect
        x="2"
        y="5"
        width="20"
        height="14"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx="6" cy="9.5" r="0.9" fill="currentColor" />
      <circle cx="10" cy="9.5" r="0.9" fill="currentColor" />
      <circle cx="14" cy="9.5" r="0.9" fill="currentColor" />
      <circle cx="18" cy="9.5" r="0.9" fill="currentColor" />
      <circle cx="6" cy="13" r="0.9" fill="currentColor" />
      <circle cx="10" cy="13" r="0.9" fill="currentColor" />
      <circle cx="14" cy="13" r="0.9" fill="currentColor" />
      <circle cx="18" cy="13" r="0.9" fill="currentColor" />
      <line x1="6" y1="16" x2="18" y2="16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <line
        x1="21"
        y1="21"
        x2="16.65"
        y2="16.65"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

type Mode = "phrase" | "translation" | "page" | "initials";

// Keyed off the mode so the wording follows the reader's language along
// with everything else. The examples are searches known to find something.
const MODES: {
  mode: Mode;
  label: "modePhrase" | "modeTranslation" | "modePage" | "modeInitials";
  placeholder:
    | "placeholderPhrase"
    | "placeholderTranslation"
    | "placeholderPage"
    | "placeholderInitials";
  hint: "hintPhrase" | "hintTranslation" | "hintPage" | "hintInitials";
  examples: string[];
}[] = [
  {
    mode: "phrase",
    label: "modePhrase",
    placeholder: "placeholderPhrase",
    hint: "hintPhrase",
    examples: ["waheguru", "ਸਤਿਨਾਮੁ"],
  },
  {
    mode: "translation",
    label: "modeTranslation",
    placeholder: "placeholderTranslation",
    hint: "hintTranslation",
    examples: ["humility", "divine light"],
  },
  {
    mode: "page",
    label: "modePage",
    placeholder: "placeholderPage",
    hint: "hintPage",
    examples: ["1", "462"],
  },
  {
    mode: "initials",
    label: "modeInitials",
    placeholder: "placeholderInitials",
    hint: "hintInitials",
    examples: ["ਸਸਨਹ"],
  },
];

function parseMode(value: string | null): Mode {
  return MODES.find((m) => m.mode === value)?.mode ?? "phrase";
}

// The Gurmukhi keyboard offers Gurmukhi numerals and the Punjabi interface
// writes Ang numbers with them, so a page number can legitimately be typed
// as "\u0a6d\u0a69\u0a6d". Folded to ASCII before validating.
function foldGurmukhiDigits(text: string): string {
  return text.replace(/[\u0a66-\u0a6f]/g, (d) => String(d.charCodeAt(0) - 0x0a66));
}

// How many past searches to list at once.
const MAX_RECENT = 6;

// The Guru Granth Sahib has 1430 pages (Angs).
const MAX_PAGE = 1430;

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parsePage(query: string): number | null {
  const page = Number(foldGurmukhiDigits(query));
  return Number.isInteger(page) && page >= 1 && page <= MAX_PAGE ? page : null;
}

// Plain substring matching is enough for the Gurmukhi: the search itself is
// a prefix match on whole words, so the term always shows up verbatim at the
// start of some word -- and matching a substring also nicely highlights just
// the "ਗੋਬਿੰਦ" part of a longer "ਗੋਬਿੰਦੁ".
function phrasePattern(terms: (string | null | undefined)[]): RegExp | null {
  const usable = terms.filter((t): t is string => !!t?.trim());
  if (usable.length === 0) return null;
  // Longest first so a longer term wins wherever two candidates overlap.
  const alternatives = usable.sort((a, b) => b.length - a.length).map(escapeRegExp);
  return new RegExp(`(${alternatives.join("|")})`, "g");
}

type SearchResponse = {
  results: VerseResult[];
  total: number;
  interpretedQuery?: string | null;
  exact?: boolean;
  alternateQuery?: string | null;
  searchedFor?: string | null;
  didYouMean?: string[];
};

// What the last finished request came back with, and which request that was.
// Everything else -- loading, showing an error, showing results -- follows
// from comparing its key with the search the address bar is asking for.
type Outcome = { key: string } & (
  | { failed: true }
  | { failed: false; mode: Mode; query: string; data: SearchResponse }
);

async function fetchSearch(
  mode: Mode,
  query: string,
  researcherIds: string,
  within: Within,
  offset: number,
  signal?: AbortSignal
): Promise<SearchResponse> {
  const params = new URLSearchParams({ mode, q: query });
  if (offset > 0) params.set("offset", String(offset));
  if (researcherIds) params.set("researchers", researcherIds);
  if (within.author) params.set("author", within.author);
  if (within.raag) params.set("raag", within.raag);
  const res = await fetch(`/api/search?${params}`, { signal });
  if (!res.ok) throw new Error(`Search failed: ${res.status}`);
  return res.json();
}

export function SearchFromUrl({ researchers }: { researchers: Researcher[] }) {
  const params = useSearchParams();
  return (
    <SearchPage
      researchers={researchers}
      urlMode={parseMode(params.get("mode"))}
      urlQuery={params.get("q")?.trim() ?? ""}
      author={findAuthor(params.get("author"))?.key ?? null}
      raag={findRaag(params.get("raag"))?.key ?? null}
    />
  );
}

// The search being shown lives in the address bar, so it survives a refresh,
// works with the Back button and can be sent to someone else. This component
// keeps only what is being typed towards the next one.
export default function SearchPage({
  researchers,
  urlMode,
  urlQuery,
  author,
  raag,
}: {
  researchers: Researcher[];
  urlMode: Mode;
  urlQuery: string;
  /** Keys in authorship.ts, when the search is narrowed to one. */
  author: string | null;
  raag: string | null;
}) {
  const { t, lang, n } = useLanguage();
  const { selectedIds, setSelectedIds } = useResearcherSelection(researchers);

  const [mode, setMode] = useState<Mode>(urlMode);
  const [query, setQuery] = useState("");
  // The roman letters behind what the box shows, when the reader is typing
  // Gurmukhi on a Latin keyboard. Kept because the search API guesses much
  // better from the letters than from their literal reading -- "nanak"
  // finds ਨਾਨਕ, where the ਨਨਕ in the box would find almost nothing. When
  // nothing is being transliterated this just tracks the box.
  const [romanSource, setRomanSource] = useState("");
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [retries, setRetries] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  // Verse ids whose translations are expanded. Results list only the
  // phrase by default; clicking one opens its translations. Each card
  // toggles independently rather than closing the others, since comparing
  // two verses' translations side by side is the point of the tool.
  const [expandedVerseIds, setExpandedVerseIds] = useState<Set<number>>(new Set());

  // The list under the box opens when the reader goes to use the box, and
  // not merely because it has focus: it would cover the hint on arrival.
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [activeOption, setActiveOption] = useState(-1);
  const history = useSearchHistory();

  const searchFormRef = useRef<HTMLFormElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const keyboardPanelRef = useRef<HTMLDivElement>(null);
  // The search the reader last asked for themselves, as opposed to one that
  // came from a link, Back, or paging through Angs. Only these are kept in
  // the history, and only once they turn out to have found something.
  const askedFor = useRef<string | null>(null);
  const scrollUpWhenLoaded = useRef(false);

  // Typing produces Gurmukhi only once the reader has asked for Punjabi --
  // in English the box stays roman, as it always was. Page numbers and
  // the English translations are exempt in either language.
  const typingGurmukhi = lang === "pa" && (mode === "phrase" || mode === "initials");


  // When the address changes -- a search is run, Back is pressed, a shared
  // link is opened -- the box follows it. Done while rendering rather than
  // in an effect, so the old text never flashes up beside the new results.
  const urlKey = JSON.stringify([urlMode, urlQuery]);
  const [syncedKey, setSyncedKey] = useState<string | null>(null);
  if (syncedKey !== urlKey) {
    setSyncedKey(urlKey);
    setMode(urlMode);
    setRomanSource(urlQuery);
    setQuery(
      lang === "pa" && (urlMode === "phrase" || urlMode === "initials")
        ? convertTyped(urlQuery, urlMode)
        : urlQuery
    );
    setExpandedVerseIds(new Set());
    setMoreFailed(false);
  }

  // Which page (Ang) is being shown -- drives the "Ang N" heading and
  // Previous/Next.
  const viewedPage = urlMode === "page" ? parsePage(urlQuery) : null;
  const invalidPage = urlMode === "page" && urlQuery !== "" && viewedPage === null;

  // Only the translation search looks at what particular researchers wrote,
  // so it is the only one that has to ask again when the filter changes.
  const searchedResearchers =
    urlMode === "translation"
      ? researchers
          .filter((r) => r.language === "en" && selectedIds.has(r.id))
          .map((r) => r.id)
          .join(",")
      : "";
  // A page is a place already, so there these wait for the next search.
  const withinAuthor = urlMode === "page" ? null : author;
  const withinRaag = urlMode === "page" ? null : raag;
  const requestKey = JSON.stringify([urlKey, searchedResearchers, withinAuthor, withinRaag, retries]);
  const wantsResults = urlQuery !== "" && !invalidPage;
  const loading = wantsResults && outcome?.key !== requestKey;
  const failed = wantsResults && !loading && outcome?.failed === true;
  // The previous results stay up, dimmed, while new ones load.
  const shown = wantsResults && outcome && !outcome.failed ? outcome : null;
  const results = shown?.data.results ?? [];

  useEffect(() => {
    if (!wantsResults) return;
    const controller = new AbortController();
    const within = { author: withinAuthor, raag: withinRaag };
    fetchSearch(urlMode, urlQuery, searchedResearchers, within, 0, controller.signal)
      .then((data) => {
        setOutcome({ key: requestKey, failed: false, mode: urlMode, query: urlQuery, data });
        if (data.total > 0 && askedFor.current === JSON.stringify([urlMode, urlQuery])) {
          rememberSearch({ mode: urlMode, q: urlQuery });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setOutcome({ key: requestKey, failed: true });
      });
    return () => controller.abort();
  }, [wantsResults, urlMode, urlQuery, searchedResearchers, withinAuthor, withinRaag, requestKey]);

  // The bottom Previous/Next leave the reader at the foot of the old page.
  // Scrolling waits for the new verses to be on screen: swapping them in
  // while a smooth scroll is under way makes the browser cancel it partway.
  useEffect(() => {
    if (!scrollUpWhenLoaded.current || outcome?.key !== requestKey) return;
    scrollUpWhenLoaded.current = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [outcome, requestKey]);

  // Clicking elsewhere closes the virtual keyboard and the list under the
  // box. The search bar is not "elsewhere": the cursor can be moved
  // mid-word, and the keyboard's own button would otherwise close it here,
  // on mousedown, only to reopen it on click.
  useEffect(() => {
    if (!showKeyboard && !optionsOpen) return;
    function handlePointerDown(e: MouseEvent) {
      const target = e.target as Node;
      if (keyboardPanelRef.current?.contains(target)) return;
      if (searchFormRef.current?.contains(target)) return;
      setShowKeyboard(false);
      setOptionsOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [showKeyboard, optionsOpen]);

  function goTo(nextMode: Mode, nextQuery: string) {
    const q = nextQuery.trim();
    // Asking for what is already showing: run it again, which is what
    // pressing Search after a failure should do.
    if (nextMode === urlMode && q === urlQuery) {
      if (failed) setRetries((r) => r + 1);
      return;
    }
    show(nextMode, q, author, raag);
  }

  /** Puts a search in the address bar, which is what runs it. */
  function show(nextMode: Mode, q: string, nextAuthor: string | null, nextRaag: string | null) {
    const params = new URLSearchParams();
    if (nextMode !== "phrase") params.set("mode", nextMode);
    if (q) params.set("q", q);
    if (nextAuthor) params.set("author", nextAuthor);
    if (nextRaag) params.set("raag", nextRaag);
    const search = params.toString();
    const address = search ? `/?${search}` : "/";
    // Back should return to earlier searches, not step through empty tabs.
    if (q || urlQuery) window.history.pushState(null, "", address);
    else window.history.replaceState(null, "", address);
  }

  /** Runs a search the reader asked for, as opposed to paging or Back. */
  function search(nextMode: Mode, nextQuery: string) {
    const q = nextQuery.trim();
    askedFor.current = JSON.stringify([nextMode, q]);
    setShowKeyboard(false);
    setOptionsOpen(false);
    setActiveOption(-1);
    // Puts a phone's own keyboard away, which would otherwise cover the
    // results it just produced.
    if (window.matchMedia("(pointer: coarse)").matches) searchInputRef.current?.blur();
    goTo(nextMode, q);
  }

  // Each tab expects something different in the box, so choosing one starts
  // afresh: the text goes, and so do the results it belonged to. Choosing
  // the tab already open does the same, as a quick way to start over.
  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setQuery("");
    setRomanSource("");
    setShowKeyboard(false);
    setOptionsOpen(false);
    setActiveOption(-1);
    goTo(nextMode, "");
    // Not on a phone, where this would throw its keyboard up unasked.
    if (window.matchMedia("(pointer: fine)").matches) searchInputRef.current?.focus();
  }

  function runSearch(e: React.FormEvent) {
    e.preventDefault();
    search(mode, typingGurmukhi ? romanSource : query);
  }

  function chooseOption({ mode: chosenMode, q }: { mode: string; q: string }) {
    const nextMode = parseMode(chosenMode);
    setMode(nextMode);
    // Put in the box here as well as by the address, which doesn't change
    // when the choice is the search already showing.
    setRomanSource(q);
    setQuery(
      lang === "pa" && (nextMode === "phrase" || nextMode === "initials") ? convertTyped(q, nextMode) : q
    );
    search(nextMode, q);
  }

  function handleOptionKeys(e: React.KeyboardEvent) {
    // Enter and the arrows belong to an input method while it is composing.
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!optionsOpen) {
        setOptionsOpen(true);
        return;
      }
      if (options.length === 0) return;
      e.preventDefault();
      // One step past either end is the box itself, with nothing chosen.
      const places = options.length + 1;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActiveOption(((activeOption + 1 + step + places) % places) - 1);
    } else if (e.key === "Enter" && showOptions && options[activeOption]) {
      e.preventDefault();
      chooseOption(options[activeOption]);
    } else if (e.key === "Escape" && showOptions) {
      e.preventDefault();
      setOptionsOpen(false);
      setActiveOption(-1);
    }
  }

  async function showMore() {
    if (!shown || loadingMore) return;
    const { key } = shown;
    setLoadingMore(true);
    setMoreFailed(false);
    try {
      const more = await fetchSearch(
        shown.mode,
        shown.query,
        searchedResearchers,
        { author: withinAuthor, raag: withinRaag },
        results.length
      );
      setOutcome((now) =>
        // Ignored if another search has been run in the meantime.
        now && !now.failed && now.key === key
          ? { ...now, data: { ...now.data, results: [...now.data.results, ...more.results] } }
          : now
      );
    } catch {
      setMoreFailed(true);
    } finally {
      setLoadingMore(false);
    }
  }

  function toggleVerseExpanded(id: number) {
    setExpandedVerseIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Emptying the box (typing it away, Backspace, or the keyboard panel's
  // Clear button) clears whatever's on screen too, rather than leaving the
  // previous search's results up until the next submit.
  function setQueryAndSync(next: string) {
    setQuery(next);
    setOptionsOpen(true);
    setActiveOption(-1);
    if (!next.trim() && urlQuery) goTo(mode, "");
  }

  // Sets the box directly, with the text as its own typed source: used by
  // the on-screen keyboard and Clear, which supply Gurmukhi rather than
  // letters to convert.
  function setQueryDirect(next: string) {
    setRomanSource(next);
    setQueryAndSync(next);
  }

  function handleSearchInput(nextValue: string) {
    if (!typingGurmukhi) {
      setQueryDirect(nextValue);
      return;
    }
    const next = applyTypedInput({ roman: romanSource, display: query }, nextValue, mode as TypingMode);
    setRomanSource(next.roman);
    setQueryAndSync(next.display);

    // The box now has to show the reading rather than the keystroke. When
    // the reading is unchanged -- the "a" of "ka" adds no glyph of its own
    // -- React sees the same value prop and leaves the DOM alone, stranding
    // the raw letter in the box, so the element is corrected directly.
    if (next.display !== nextValue) {
      const cursor = next.display.length;
      requestAnimationFrame(() => {
        const input = searchInputRef.current;
        if (!input) return;
        input.value = next.display;
        input.setSelectionRange(cursor, cursor);
      });
    }
  }

  function toggleKeyboard() {
    setShowKeyboard(!showKeyboard);
    if (showKeyboard) return;
    // After the panel is there, so the page is tall enough to scroll and a
    // phone knows not to raise its own keyboard.
    requestAnimationFrame(() => {
      searchInputRef.current?.focus({ preventScroll: true });
      if (window.matchMedia("(max-width: 640px)").matches) {
        searchFormRef.current?.scrollIntoView({ block: "start" });
      }
    });
  }

  function insertAtCursor(char: string) {
    const input = searchInputRef.current;
    const start = input?.selectionStart ?? query.length;
    const end = input?.selectionEnd ?? query.length;
    const before = joinStandingVowels(query.slice(0, start) + char);
    const cursor = before.length;
    const next = before + query.slice(end);
    setQueryDirect(next);
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(cursor, cursor);
    });
  }

  function backspaceAtCursor() {
    const input = searchInputRef.current;
    const start = input?.selectionStart ?? query.length;
    const end = input?.selectionEnd ?? query.length;
    const cursor = start === end ? Math.max(0, start - 1) : start;
    const next =
      start === end
        ? query.slice(0, Math.max(0, start - 1)) + query.slice(end)
        : query.slice(0, start) + query.slice(end);
    setQueryDirect(next);
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(cursor, cursor);
    });
  }

  const current = MODES.find((m) => m.mode === mode)!;
  const numbers = numberResearchers(researchers);

  // What was typed, in the letters it was typed in: the server makes more of
  // "nanak" than of the ਨਨਕ it reads as letter by letter.
  const typed = (typingGurmukhi ? romanSource : query).trim();
  const completions = useSuggestions(
    mode,
    optionsOpen && mode !== "page" ? typed : null
  );
  const tabName = (m: string) => t.search[MODES.find((x) => x.mode === parseMode(m))!.label];
  // With nothing typed, everything searched lately, whichever tab it was in.
  // While typing, only the closest, so the suggestions stay in view.
  const pastShown = typed
    ? history
        .filter(
          (h) =>
            h.mode === mode &&
            h.q.toLowerCase().startsWith(typed.toLowerCase()) &&
            h.q.toLowerCase() !== typed.toLowerCase()
        )
        .slice(0, 2)
    : history.slice(0, MAX_RECENT);
  const options: SearchOption[] = [
    ...pastShown.map((h) => ({ ...h, past: true, tab: tabName(h.mode) })),
    ...completions
      .map((c) =>
        typeof c === "string"
          ? { mode, q: c, past: false }
          : { mode, q: c.q, past: false, text: c.phrase, tab: `${t.nav2.page} ${n(c.page)}` }
      )
      // A verse is worth showing even when its letters are all typed.
      .filter((o) => !pastShown.some((h) => h.q === o.q) && ("text" in o || o.q !== typed)),
  ];
  // The keyboard leaves no room for a list, so there it is a single row,
  // whose space is kept while empty so the keys never move under a finger.
  const optionsInline = showKeyboard && mode !== "page";
  const showOptions = optionsOpen && options.length > 0 && (!showKeyboard || optionsInline);

  const suggestion = shown?.data.interpretedQuery ?? null;
  const searchedFor = shown?.data.searchedFor ?? null;
  const alternate = shown?.data.exact === false ? shown.data.alternateQuery : null;
  // A word in roman letters may have been meant as English all along.
  const maybeEnglish = shown?.mode === "phrase" && /[a-z]/i.test(shown.query);

  // For first letters, the words they stand for, which may be partway along.
  const letters =
    shown?.mode === "initials" ? (suggestion ?? shown.query).replace(/\s+/g, "") : null;
  const phraseTerms =
    shown?.mode === "phrase"
      ? phrasePattern([searchedFor ?? suggestion ?? shown.query, shown.data.alternateQuery])
      : null;
  const englishWords = shown?.mode === "translation" ? translationWords(shown.query) : [];
  const englishPattern = translationPattern(englishWords);

  // The translation that made this verse a match, shown under it so the
  // reason it is listed is visible without opening it.
  function matchedTranslation(verse: VerseResult) {
    const matches = verse.translations.filter(
      (tr) => tr.language === "en" && matchesAllWords(tr.text, englishWords)
    );
    return matches.find((tr) => selectedIds.has(tr.researcherId)) ?? matches[0];
  }

  const narrowed = withinAuthor !== null || withinRaag !== null;
  const noMatchesAdvice = narrowed ? null : {
    phrase: t.search.noMatchesPhrase,
    translation: t.search.noMatchesTranslation,
    page: null,
    initials: t.search.noMatchesInitials,
  }[urlMode];

  return (
    <main className="page">
      <div className={wantsResults ? "search-hero with-results" : "search-hero"}>
        <div className="page-title">
          <h1>{t.search.title}</h1>
          {/* The heading is already Gurmukhi in Punjabi mode, so the
              transliterated pairing underneath would just repeat it. */}
          {lang !== "pa" && (
            <p className="title-gurmukhi" lang="pa">
              ਗੁਰਬਾਣੀ ਅਰਥ ਮਿਲਾਨ
            </p>
          )}
          <p className="search-tagline">{t.search.tagline}</p>
        </div>

        <div className="mode-tabs" role="group" aria-label={t.search.modes}>
          {MODES.map((m) => (
            <button
              key={m.mode}
              type="button"
              className={m.mode === mode ? "mode-tab active" : "mode-tab"}
              aria-pressed={m.mode === mode}
              onClick={() => switchMode(m.mode)}
            >
              {t.search[m.label]}
            </button>
          ))}
        </div>

        <form ref={searchFormRef} className="search-form" role="search" onSubmit={runSearch}>
          <div className="search-bar">
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => handleSearchInput(e.target.value)}
              onClick={() => setOptionsOpen(true)}
              onKeyDown={handleOptionKeys}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showOptions}
              aria-controls={OPTIONS_ID}
              aria-activedescendant={showOptions && activeOption >= 0 ? optionId(activeOption) : undefined}
              placeholder={t.search[current.placeholder]}
              aria-label={t.search[current.label]}
              aria-describedby="search-hint"
              className="search-input"
              autoComplete="off"
              enterKeyHint="search"
              // "none" keeps a phone's own keyboard from sliding up over the
              // on-screen Gurmukhi one each time a key puts focus back here.
              inputMode={showKeyboard ? "none" : mode === "page" ? "numeric" : "text"}
              // Case is meaningful here -- the transliteration reads "t" as
              // ਤ but "T" as ਟ, "n" as ਨ but "N" as ਣ -- so a phone
              // capitalising the first letter silently changes the word
              // being searched for ("nanak" becomes ਣਨਕ rather than ਨਾਨਕ).
              // Autocorrect does the same kind of damage to romanised
              // Punjabi, which it reads as misspelt English.
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
            {mode !== "translation" && (
              <button
                type="button"
                className={showKeyboard ? "keyboard-toggle active" : "keyboard-toggle"}
                onClick={toggleKeyboard}
                aria-label={t.search.toggleKeyboard}
                aria-expanded={showKeyboard}
                aria-controls="gurmukhi-keyboard"
                title={t.search.toggleKeyboard}
              >
                <KeyboardIcon />
              </button>
            )}
            <button
              type="submit"
              className="search-button"
              aria-label={t.search.searchAction}
              title={t.search.searchAction}
            >
              <SearchIcon />
            </button>
          </div>
          {showOptions ? (
            <SearchOptions
              options={options}
              active={activeOption}
              inline={optionsInline}
              onChoose={chooseOption}
              onForget={forgetSearch}
              onClear={typed ? null : forgetAllSearches}
            />
          ) : (
            optionsInline && <div className="search-options inline" aria-hidden="true" />
          )}
        </form>

        <p className="search-hint" id="search-hint">
          {t.search[current.hint]}
        </p>
        {!urlQuery && !showKeyboard && (
          <p className="search-examples">
            {t.search.tryExample}
            {current.examples.map((example) => (
              <button
                key={example}
                type="button"
                className="search-example"
                lang={/[a-z]/i.test(example) ? "en" : "pa"}
                onClick={() => search(mode, example)}
              >
                {mode === "page" ? n(example) : example}
              </button>
            ))}
          </p>
        )}
      </div>

      {showKeyboard && (
        <GurmukhiKeyboard
          ref={keyboardPanelRef}
          numeralsOnly={mode === "page"}
          onInsert={insertAtCursor}
          onBackspace={backspaceAtCursor}
          onClear={() => setQueryDirect("")}
          onSearch={() => searchFormRef.current?.requestSubmit()}
        />
      )}

      <ResearcherFilter
        researchers={researchers}
        selectedIds={selectedIds}
        onChange={setSelectedIds}
        floating={results.length > 0}
      />

      {mode !== "page" && (
        <AuthorRaagFilter
          author={author}
          raag={raag}
          onChange={(nextAuthor, nextRaag) => show(urlMode, urlQuery, nextAuthor, nextRaag)}
        />
      )}

      {shown && !loading && (suggestion || searchedFor || maybeEnglish) && (
        <div className="search-suggestion">
          {searchedFor && <p>{t.search.notTogether(suggestion ?? shown.query)}</p>}
          {(searchedFor ?? suggestion) && results.length > 0 && (
            <p>
              {t.search.showingResultsFor}{" "}
              <span className="search-suggestion-gurmukhi" lang="pa">
                {searchedFor ?? suggestion}
              </span>
              {alternate && (
                <>
                  {` — ${t.search.didYouMean} `}
                  <button
                    type="button"
                    className="search-suggestion-alt"
                    lang="pa"
                    onClick={() => search("phrase", alternate)}
                  >
                    {alternate}
                  </button>
                  {"?"}
                </>
              )}
            </p>
          )}
          {maybeEnglish && (
            <button
              type="button"
              className="search-suggestion-alt"
              onClick={() => search("translation", shown.query)}
            >
              {t.search.searchTranslations(shown.query)}
            </button>
          )}
        </div>
      )}

      {(invalidPage || failed) && (
        <div className="search-message" role="alert">
          <p className="error">{invalidPage ? t.search.pageRangeError : t.search.searchFailed}</p>
          {failed && (
            <button type="button" className="pill-button" onClick={() => setRetries((r) => r + 1)}>
              {t.search.retry}
            </button>
          )}
        </div>
      )}

      {viewedPage !== null && (
        <nav className="page-nav" aria-label={t.nav2.page}>
          <button
            type="button"
            onClick={() => goTo("page", String(viewedPage - 1))}
            disabled={loading || viewedPage <= 1}
          >
            ← {t.nav2.previous}
          </button>
          <span className="page-nav-current">
            {t.nav2.page} {n(viewedPage)}
          </span>
          <button
            type="button"
            onClick={() => goTo("page", String(viewedPage + 1))}
            disabled={loading || viewedPage >= MAX_PAGE}
          >
            {t.nav2.next} →
          </button>
        </nav>
      )}

      {/* Always present, so a screen reader is already listening when the
          text inside it changes. */}
      <p className="results-status" role="status">
        {loading
          ? t.search.searching
          : shown && results.length > 0
            ? t.search.resultCount(results.length, shown.data.total)
            : null}
      </p>

      {shown && !loading && results.length === 0 && (
        <div className="search-message" role="status">
          <p>{narrowed ? t.search.noMatchesWithin : t.search.noMatches}</p>
          {narrowed && (
            <button type="button" className="pill-button" onClick={() => show(urlMode, urlQuery, null, null)}>
              {t.search.searchEverywhere}
            </button>
          )}
          {!!shown.data.didYouMean?.length && (
            <p className="search-examples">
              {t.search.didYouMean}
              {shown.data.didYouMean.map((other) => (
                <button
                  key={other}
                  type="button"
                  className="search-example"
                  lang={/[a-z]/i.test(other) ? "en" : "pa"}
                  onClick={() => search(shown.mode, other)}
                >
                  {other}
                </button>
              ))}
            </p>
          )}
          {noMatchesAdvice && <p className="search-advice">{noMatchesAdvice}</p>}
        </div>
      )}

      <div className={loading ? "results results-stale" : "results"} aria-busy={loading}>
        {!failed &&
          results.map((v) => {
            const expanded = expandedVerseIds.has(v.id);
            const gurmukhiPattern = letters ? phrasePattern([matchInitials(v.phrase, letters)]) : phraseTerms;
            const source = [findAuthor(v.author)?.[lang], raagTitle(findRaag(v.raag)!, lang)].filter(Boolean);
            const match = englishPattern ? matchedTranslation(v) : undefined;
            return (
              <article key={v.id} className="verse-card accordion">
                <button
                  type="button"
                  className="verse-toggle"
                  onClick={() => toggleVerseExpanded(v.id)}
                  aria-expanded={expanded}
                  aria-controls={`verse-translations-${v.id}`}
                >
                  <span className="verse-toggle-text">
                    <span className="verse-meta">
                      {t.nav2.page} {n(v.page)}, {t.nav2.verse} {n(v.verse)}
                      <span className="verse-source"> · {source.join(" · ")}</span>
                    </span>
                    <span className="verse-phrase" lang="pa">
                      <Highlighted text={v.phrase} pattern={gurmukhiPattern} />
                    </span>
                    {match && !expanded && (
                      <span className="verse-match" lang="en">
                        <span className="translation-source">
                          {n(numbers.get(match.researcherId) ?? "")}. {match.displayName}:
                        </span>{" "}
                        <Highlighted text={match.text} pattern={englishPattern} />
                      </span>
                    )}
                  </span>
                  <ChevronIcon open={expanded} />
                </button>

                {expanded && (
                  <div id={`verse-translations-${v.id}`} className="verse-translations">
                    <TranslationList
                      verse={v}
                      researchers={researchers}
                      selectedIds={selectedIds}
                      pattern={englishPattern}
                    />
                  </div>
                )}
              </article>
            );
          })}
      </div>

      {shown && !loading && results.length < shown.data.total && (
        <div className="show-more">
          {moreFailed && (
            <p className="error" role="alert">
              {t.search.searchFailed}
            </p>
          )}
          <button type="button" className="pill-button" onClick={showMore} disabled={loadingMore}>
            {loadingMore ? t.search.searching : t.search.showMore}
          </button>
        </div>
      )}

      {results.length > 0 && (
        <div className="page-nav page-nav-bottom">
          {viewedPage !== null && (
            <button
              type="button"
              onClick={() => {
                scrollUpWhenLoaded.current = true;
                goTo("page", String(viewedPage - 1));
              }}
              disabled={loading || viewedPage <= 1}
            >
              ← {t.nav2.previous}
            </button>
          )}
          <button
            type="button"
            className="page-nav-top"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            ↑ {t.nav2.returnToTop}
          </button>
          {viewedPage !== null && (
            <button
              type="button"
              onClick={() => {
                scrollUpWhenLoaded.current = true;
                goTo("page", String(viewedPage + 1));
              }}
              disabled={loading || viewedPage >= MAX_PAGE}
            >
              {t.nav2.next} →
            </button>
          )}
        </div>
      )}
    </main>
  );
}
