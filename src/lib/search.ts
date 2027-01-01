import { getDb } from "./db";
import { ftsAllWords, ftsExactPhrase, translationWords } from "./translationTerms";

export type Researcher = {
  id: number;
  key: string;
  displayName: string;
  language: "pa" | "en";
  sortOrder: number;
};

export type VerseTranslation = {
  researcherId: number;
  displayName: string;
  language: "pa" | "en";
  text: string;
};

export type VerseResult = {
  id: number;
  page: number;
  verse: number;
  line: number | null;
  phrase: string;
  /** Which shabad it is in; null for a line that is not in our text. */
  shabad: number | null;
  /** Keys in authorship.ts. */
  author: string | null;
  raag: string | null;
  translations: VerseTranslation[];
};

/** Narrows a search to one author, one raag, or both. */
export type Within = { author: string | null; raag: string | null };
const ANYWHERE: Within = { author: null, raag: null };

const VERSE_COLUMNS = "v.id, v.page, v.verse, v.line, v.phrase, v.shabad, v.author, v.raag";

// Added to a WHERE clause over verses v.
function within({ author, raag }: Within): { sql: string; params: string[] } {
  return {
    sql: (author ? " AND v.author = ?" : "") + (raag ? " AND v.raag = ?" : ""),
    params: [author, raag].filter((key) => key !== null),
  };
}

export const PAGE_SIZE = 50;

type VerseRow = Omit<VerseResult, "translations">;

/** One screenful of results, and how many there are in all. */
export type SearchPage = { results: VerseResult[]; total: number };

export function getResearchers(): Researcher[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT id, key, display_name as displayName, language, sort_order as sortOrder FROM researchers ORDER BY sort_order"
    )
    .all() as Researcher[];
  return rows;
}

function attachTranslations(
  verses: Omit<VerseResult, "translations">[],
  researcherIds: number[] | null
): VerseResult[] {
  if (verses.length === 0) return [];

  const db = getDb();
  const verseIds = verses.map((v) => v.id);
  const idPlaceholders = verseIds.map(() => "?").join(",");

  let sql = `
    SELECT t.verse_id as verseId, t.researcher_id as researcherId,
           r.display_name as displayName, r.language as language, t.text as text
    FROM translations t
    JOIN researchers r ON r.id = t.researcher_id
    WHERE t.verse_id IN (${idPlaceholders})
  `;
  const params: unknown[] = [...verseIds];

  if (researcherIds !== null) {
    if (researcherIds.length === 0) {
      // Explicitly filtered down to zero researchers: no translations match.
      return verses.map((v) => ({ ...v, translations: [] }));
    }
    sql += ` AND t.researcher_id IN (${researcherIds.map(() => "?").join(",")})`;
    params.push(...researcherIds);
  }
  sql += " ORDER BY r.sort_order";

  const rows = db.prepare(sql).all(...params) as (VerseTranslation & { verseId: number })[];

  const byVerse = new Map<number, VerseTranslation[]>();
  for (const row of rows) {
    const list = byVerse.get(row.verseId) ?? [];
    list.push({
      researcherId: row.researcherId,
      displayName: row.displayName,
      language: row.language,
      text: row.text,
    });
    byVerse.set(row.verseId, list);
  }

  return verses.map((v) => ({ ...v, translations: byVerse.get(v.id) ?? [] }));
}

function escapeFtsPhrase(raw: string): string {
  return raw.trim().replace(/"/g, '""');
}

// Punctuation and verse numbers that hang off the ends of words in the
// phrase text (e.g. "ਚੀਤ ॥੨॥") and shouldn't count as part of the word
// when deciding whether a match is exact.
const WORD_EDGE_PUNCT = /^[॥੦-੯.,;:!?"'()]+|[॥੦-੯.,;:!?"'()]+$/g;

function phraseWords(text: string): string[] {
  return text
    .split(/\s+/)
    .map((w) => w.replace(WORD_EDGE_PUNCT, ""))
    .filter(Boolean);
}

// How closely a verse matches the term that was searched for, best first:
//   0 - the term appears as a whole word ("ਗੋਬਿੰਦ" in "ਗੋਬਿੰਦ ਪੂਰਨ ਆਸ")
//   1 - it appears as the start of a longer word ("ਗੋਬਿੰਦ" in "ਗੋਬਿੰਦੁ")
//   2 - neither, so this verse only turned up via a fuzzy alternate
// Multi-word terms follow the same rule the FTS query uses: every word but
// the last must match exactly, and the last may be a prefix.
const EXACT_WORD_MATCH = 0;
const PREFIX_MATCH = 1;
const ALTERNATE_ONLY_MATCH = 2;

function phraseMatchTier(phrase: string, term: string): number {
  const words = phraseWords(phrase);
  const termWords = phraseWords(term);
  if (termWords.length === 0) return ALTERNATE_ONLY_MATCH;

  const lastTerm = termWords[termWords.length - 1];
  let best = ALTERNATE_ONLY_MATCH;

  for (let i = 0; i + termWords.length <= words.length; i++) {
    let leadingWordsMatch = true;
    for (let j = 0; j < termWords.length - 1; j++) {
      if (words[i + j] !== termWords[j]) {
        leadingWordsMatch = false;
        break;
      }
    }
    if (!leadingWordsMatch) continue;

    const lastWord = words[i + termWords.length - 1];
    if (lastWord === lastTerm) return EXACT_WORD_MATCH;
    if (lastWord.startsWith(lastTerm)) best = PREFIX_MATCH;
  }
  return best;
}

// Accepts multiple candidate phrasings: a best reading of what was typed,
// plus one or two alternates for when a roman query is ambiguous.
//
// Everything that genuinely matches the best reading comes first, whole-word
// hits before longer words starting with it, in page order (1-1430) within
// each group. The order is worked out over every match rather than one
// screenful, so "show more" continues the list instead of reshuffling it.
//
// The alternates only fill out a short list. Mixing them in freely would
// let a common but unintended reading bury what was actually typed.
export function searchByPhrase(
  queries: string | string[],
  researcherIds: number[] | null,
  offset = 0,
  where = ANYWHERE
): SearchPage {
  const candidates = Array.isArray(queries) ? queries : [queries];
  const usable = candidates.filter((q) => q.trim().length > 0);
  if (usable.length === 0) return { results: [], total: 0 };

  const [primary, ...alternates] = usable;
  const { matches, loose } = phraseMatches(primary, where);

  if (matches.length < PAGE_SIZE) {
    const seen = new Set(matches.map((r) => r.id));
    const fillers = alternates.flatMap((term) => phraseMatches(term, where).matches);
    // Lookalikes are better than nothing, but only better than nothing.
    if (matches.length === 0 && fillers.length === 0) fillers.push(...loose);
    for (const row of fillers) {
      if (matches.length >= PAGE_SIZE) break;
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      matches.push(row);
    }
  }

  return {
    results: attachTranslations(matches.slice(offset, offset + PAGE_SIZE), researcherIds),
    total: matches.length,
  };
}

// Every verse the index returns for a term, split into real matches and
// loose ones. The index ignores some vowel signs, so it also returns verses
// that only share the consonants; those are kept apart rather than counted.
function phraseMatches(term: string, where: Within): { matches: VerseRow[]; loose: VerseRow[] } {
  const narrowed = within(where);
  const rows = getDb()
    .prepare(
      `
      SELECT ${VERSE_COLUMNS}
      FROM search_fts f
      JOIN verses v ON v.id = f.verse_id
      WHERE f.text MATCH ?${narrowed.sql}
      ORDER BY v.page, v.verse
      `
    )
    .all(`"${escapeFtsPhrase(term)}"*`, ...narrowed.params) as VerseRow[];

  const byTier: VerseRow[][] = [[], [], []];
  for (const row of rows) byTier[phraseMatchTier(row.phrase, term)].push(row);
  return {
    matches: [...byTier[EXACT_WORD_MATCH], ...byTier[PREFIX_MATCH]],
    loose: byTier[ALTERNATE_ONLY_MATCH],
  };
}

// Searches what the English researchers wrote. All the words have to appear
// in one researcher's translation -- "love" from one and "truth" from
// another is not a verse about both -- with verses containing them as typed,
// side by side, listed first. Within that, best match first.
//
// `researcherIds` narrows it to the researchers being shown. If none of
// those are English there is nothing to narrow to, so all seven are used.
export function searchByTranslation(
  query: string,
  researcherIds: number[] | null,
  offset = 0,
  where = ANYWHERE
): SearchPage {
  const words = translationWords(query);
  if (words.length === 0) return { results: [], total: 0 };

  const english = getResearchers()
    .filter((r) => r.language === "en")
    .map((r) => r.id);
  const wanted = researcherIds ? english.filter((id) => researcherIds.includes(id)) : english;
  const columns = wanted.length > 0 ? wanted : english;

  const db = getDb();
  const narrowed = within(where);
  const only = narrowed.sql ? `AND rowid IN (SELECT v.id FROM verses v WHERE 1${narrowed.sql})` : "";
  const find = db
    .prepare(`SELECT rowid FROM translations_fts WHERE translations_fts MATCH ? ${only} ORDER BY rank, rowid`)
    .pluck();
  const inOneColumn = (expression: string) =>
    columns.map((id) => `(r${id} : (${expression}))`).join(" OR ");

  const together = words.length > 1 ? (find.all(inOneColumn(ftsExactPhrase(query)), ...narrowed.params) as number[]) : [];
  const ids = [...new Set([...together, ...(find.all(inOneColumn(ftsAllWords(words)), ...narrowed.params) as number[])])];

  const shown = ids.slice(offset, offset + PAGE_SIZE);
  const rows = db
    .prepare(
      `SELECT ${VERSE_COLUMNS} FROM verses v WHERE v.id IN (${shown.map(() => "?").join(",")})`
    )
    .all(...shown) as VerseRow[];
  const byId = new Map(rows.map((r) => [r.id, r]));

  return {
    // Every translation is sent, not just the ones searched: the filter on
    // the page decides what is displayed, and can change without a refetch.
    results: attachTranslations(shown.map((id) => byId.get(id)!), null),
    total: ids.length,
  };
}

export type AngLine = Pick<VerseResult, "id" | "page" | "verse" | "phrase" | "shabad" | "author" | "raag">;
const LINE_COLUMNS = "v.id, v.page, v.verse, v.phrase, v.shabad, v.author, v.raag";

export type Ang = {
  lines: AngLine[];
  /** Whether the first shabad on it began on an earlier page. */
  continued: boolean;
  /** Where to go on from here when reading by shabad. */
  shabad: number;
};

/** The first shabad to begin on a page, or the one that fills it. */
export function shabadOnPage(ang: number): number {
  return getDb()
    .prepare(
      `SELECT v.shabad FROM verses v WHERE v.page = ?
       ORDER BY (SELECT MIN(w.page) FROM verses w WHERE w.shabad = v.shabad) < v.page, v.verse LIMIT 1`
    )
    .pluck()
    .get(ang) as number;
}

/** The text of one Ang, without its translations. */
export function getAng(ang: number): Ang {
  const db = getDb();
  const lines = db
    .prepare(`SELECT ${LINE_COLUMNS} FROM verses v WHERE v.page = ? ORDER BY v.verse`)
    .all(ang) as AngLine[];
  const begins = db.prepare("SELECT MIN(page) FROM verses WHERE shabad = ?").pluck().get(lines[0].shabad);
  return { lines, continued: begins !== ang, shabad: shabadOnPage(ang) };
}

/** The text of verses given by place, in the order asked; unknown ones are left out. */
export function getVerseTexts(places: { page: number; verse: number }[]) {
  const find = getDb().prepare("SELECT page, verse, phrase FROM verses WHERE page = ? AND verse = ?");
  return places
    .map(({ page, verse }) => find.get(page, verse))
    .filter((row) => row !== undefined) as Pick<VerseResult, "page" | "verse" | "phrase">[];
}

export function searchByPage(page: number, researcherIds: number[] | null): SearchPage {
  const rows = getDb()
    .prepare(`SELECT ${VERSE_COLUMNS} FROM verses v WHERE v.page = ? ORDER BY v.verse`)
    .all(page) as VerseRow[];

  return { results: attachTranslations(rows, researcherIds), total: rows.length };
}

export type Shabad = {
  id: number;
  author: string | null;
  raag: string;
  lines: AngLine[];
};

/** How many shabads there are, which is also the number of the last. */
export function countShabads(): number {
  return getDb().prepare("SELECT MAX(shabad) FROM verses").pluck().get() as number;
}

/** The text of one shabad, without its translations. */
export function getShabad(id: number): Shabad | null {
  const lines = getDb()
    .prepare(`SELECT ${LINE_COLUMNS} FROM verses v WHERE v.shabad = ? ORDER BY v.page, v.verse`)
    .all(id) as AngLine[];
  if (lines.length === 0) return null;
  return { id, author: lines[0].author, raag: lines[0].raag!, lines };
}

export function searchByShabad(id: number, researcherIds: number[] | null): SearchPage {
  const rows = getDb()
    .prepare(`SELECT ${VERSE_COLUMNS} FROM verses v WHERE v.shabad = ? ORDER BY v.page, v.verse`)
    .all(id) as VerseRow[];

  return { results: attachTranslations(rows, researcherIds), total: rows.length };
}

// One or two letters in a row turn up inside nearly every verse, so those
// are only looked for at the start.
const MIN_LETTERS_INSIDE = 3;

// Verses that begin with the letters come first, then those that have them
// partway through, each in page order.
export function searchByInitials(
  initials: string,
  researcherIds: number[] | null,
  offset = 0,
  where = ANYWHERE
): SearchPage {
  const compact = initials.replace(/\s+/g, "");
  if (!compact) return { results: [], total: 0 };

  const db = getDb();
  const narrowed = within(where);
  const starts = `${compact}%`;
  const anywhere = compact.length >= MIN_LETTERS_INSIDE ? `%${starts}` : starts;
  const from = `FROM verses v WHERE v.phrase_initials_compact LIKE ?${narrowed.sql}`;
  const total = db.prepare(`SELECT COUNT(*) ${from}`).pluck().get(anywhere, ...narrowed.params) as number;
  const rows = db
    .prepare(
      `SELECT ${VERSE_COLUMNS} ${from}
       ORDER BY v.phrase_initials_compact LIKE ? DESC, v.page, v.verse LIMIT ? OFFSET ?`
    )
    .all(anywhere, ...narrowed.params, starts, PAGE_SIZE, offset) as VerseRow[];

  return { results: attachTranslations(rows, researcherIds), total };
}

// The danda can differ between our phrase text and an external source's
// rendering of the same line without the line actually being different, so
// it is dropped before comparing.
//
// Digits are deliberately kept. They used to be stripped along with it,
// which quietly erased the one character that tells "ਸੋਰਠਿ ਮਹਲਾ ੯" from
// "ਸੋਰਠਿ ਮਹਲਾ ੫" -- the number naming which Guru composed the shabad. Both
// sides reduced to "ਸੋਰਠਿ ਮਹਲਾ", tied at distance zero, and whichever came
// first on the Ang won, so a Guru Tegh Bahadur reading could be headed as
// Guru Arjan's.
function normalizeForPhraseMatch(s: string): string {
  return s.replace(/॥/g, "").replace(/\s+/g, " ").trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

// Matches a run of lines from an external source (a Hukamnama API, whose
// text can differ from ours in trailing punctuation or the occasional
// word-level spelling) against the verses on one Ang, and returns each with
// our own researcher translations attached. Entries are null where nothing
// on the page is close enough.
//
// The lines are matched as a sequence rather than one at a time, because a
// single Ang repeats the same heading once per shabad -- Ang 631 carries
// three separate "ਸੋਰਠਿ ਮਹਲਾ ੯" lines. Matched alone, such a line ties
// against all of them and the first on the page wins, which attaches the
// translations of the wrong shabad. The reading is contiguous, so the lines
// that match unambiguously place the ones that don't.
export type HukamnamaLine = {
  phrase: string;
  /** The line of the Ang this sits on, where the source supplies it. */
  lineNo?: number | null;
};

export function matchVersesInOrder(
  lines: HukamnamaLine[],
  page: number,
  researcherIds: number[] | null
): (VerseResult | null)[] {
  const targetPhrases = lines.map((l) => l.phrase);
  const db = getDb();
  const rows = db
    .prepare(`SELECT ${VERSE_COLUMNS} FROM verses v WHERE v.page = ? ORDER BY v.verse`)
    .all(page) as Omit<VerseResult, "translations">[];
  if (rows.length === 0) return targetPhrases.map(() => null);

  // When the source gives a line number, an exact text match on that line is
  // not a guess -- it is the verse. This settles the case the fuzzy matcher
  // cannot: an Ang repeats the same heading once per shabad (Ang 877 carries
  // "ਰਾਮਕਲੀ ਮਹਲਾ ੧ ॥" three times, on lines 2, 9 and 14), and the line number
  // says which. Anything it cannot place falls through to the fuzzy pass.
  const exact: (Omit<VerseResult, "translations"> | null)[] = lines.map((line) => {
    if (line.lineNo == null) return null;
    const hits = rows.filter((r) => r.line === line.lineNo && r.phrase === line.phrase);
    return hits.length === 1 ? hits[0] : null;
  });

  // Every verse that ties for the closest match to each line.
  const tied = targetPhrases.map((phrase) => {
    const target = normalizeForPhraseMatch(phrase);
    let bestDist = Infinity;
    let best: Omit<VerseResult, "translations">[] = [];
    for (const row of rows) {
      const dist = levenshtein(target, normalizeForPhraseMatch(row.phrase));
      if (dist < bestDist) {
        bestDist = dist;
        best = [row];
      } else if (dist === bestDist) {
        best.push(row);
      }
    }
    const maxAllowed = Math.max(3, target.length * 0.35);
    return bestDist > maxAllowed ? [] : best;
  });

  // A line matching exactly one verse is taken as settled; those anchor the
  // rest.
  const chosen: (Omit<VerseResult, "translations"> | null)[] = tied.map(
    (c, i) => exact[i] ?? (c.length === 1 ? c[0] : null)
  );

  for (let i = 0; i < tied.length; i++) {
    if (chosen[i] || tied[i].length === 0) continue;

    // Nearest settled line in either direction. The reading runs in verse
    // order, so that line's position implies where this one belongs.
    let anchor = -1;
    for (let step = 1; step < tied.length && anchor === -1; step++) {
      if (chosen[i - step]) anchor = i - step;
      else if (chosen[i + step]) anchor = i + step;
    }
    if (anchor === -1) {
      chosen[i] = tied[i][0];
      continue;
    }
    const expected = chosen[anchor]!.verse + (i - anchor);
    chosen[i] = tied[i].reduce((best, row) =>
      Math.abs(row.verse - expected) < Math.abs(best.verse - expected) ? row : best
    );
  }

  // One query for the whole reading rather than one per line.
  const found = chosen.filter((row): row is Omit<VerseResult, "translations"> => row !== null);
  const withTranslations = new Map(
    attachTranslations(found, researcherIds).map((verse) => [verse.id, verse])
  );
  return chosen.map((row) => (row ? withTranslations.get(row.id) ?? null : null));
}
