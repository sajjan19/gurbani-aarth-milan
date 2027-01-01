// Reads every xlsx file in data/source-xlsx and loads it into data/gurbani.db.
// Re-run any time the source spreadsheets change: `npm run import`.
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import * as XLSX from "xlsx";
import { findAuthor, findRaag } from "../src/lib/authorship";
import { computeInitials } from "../src/lib/initials";

const PROJECT_ROOT = path.join(__dirname, "..");
const SOURCE_DIR = path.join(PROJECT_ROOT, "data", "source-xlsx");
const DB_PATH = path.join(PROJECT_ROOT, "data", "gurbani.db");
const SCHEMA_PATH = path.join(PROJECT_ROOT, "data", "schema.sql");
const SHABADS_PATH = path.join(PROJECT_ROOT, "data", "shabads.json");

// Column order matches the spreadsheet headers exactly.
// The "shabdarath" key below is written with explicit \uXXXX escapes for
// the initial ਸ਼ (SHA): the source spreadsheet uses the precomposed
// codepoint U+0A36, and it's easy for an editor/terminal to silently
// normalize a literal ਸ਼ into the decomposed ਸ (U+0A38) + ਼ (U+0A3C)
// instead, which looks identical but fails to match and silently drops
// every translation from this researcher.
const SHABDARATH = "\u0A36\u0A2C\u0A26\u0A3E\u0A30\u0A25";
const RESEARCHERS: { key: string; displayName: string; language: "pa" | "en" }[] = [
  { key: SHABDARATH, displayName: SHABDARATH, language: "pa" },
  { key: "ਫਰੀਦਕੋਟੀ", displayName: "ਫਰੀਦਕੋਟੀ", language: "pa" },
  { key: "ਸੰਥਯਾ", displayName: "ਸੰਥਯਾ", language: "pa" },
  { key: "ਸਟੀਕ", displayName: "ਸਟੀਕ", language: "pa" },
  { key: "ਦਰਪਣ", displayName: "ਦਰਪਣ", language: "pa" },
  { key: "ਨਿਰਣੈ", displayName: "ਨਿਰਣੈ", language: "pa" },
  { key: "ਸਿਧਾਂਤਕ", displayName: "ਸਿਧਾਂਤਕ", language: "pa" },
  { key: "ਅਰਥ ਬੋਧ", displayName: "ਅਰਥ ਬੋਧ", language: "pa" },
  { key: "Gopal S", displayName: "Gopal S", language: "en" },
  // The spreadsheet column is misspelt "Manmahoan"; the key has to keep that
  // spelling to go on matching, but the name shown to readers is the
  // translator's actual name, Manmohan Singh.
  { key: "Manmahoan S", displayName: "Manmohan S", language: "en" },
  { key: "Talib", displayName: "Talib", language: "en" },
  { key: "Khalsa", displayName: "Khalsa", language: "en" },
  { key: "Darshan S", displayName: "Darshan S", language: "en" },
  { key: "Santhia Pothian", displayName: "Santhia Pothian", language: "en" },
  { key: "Kartar S", displayName: "Kartar S", language: "en" },
];

// Where each shabad begins, in order, with its author and raag. Everything up
// to the next one belongs to it. See data/shabads-source.md.
type Shabad = [page: number, verse: number, author: string | null, raag: string];

function readShabads(): Shabad[] {
  const shabads: Shabad[] = JSON.parse(fs.readFileSync(SHABADS_PATH, "utf8"));
  for (const [page, verse, author, raag] of shabads) {
    if ((author !== null && !findAuthor(author)) || !findRaag(raag)) {
      throw new Error(`Unknown author or raag in shabads.json at page ${page}, verse ${verse}`);
    }
  }
  return shabads;
}

function main() {
  if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);

  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.exec(fs.readFileSync(SCHEMA_PATH, "utf8"));

  const insertResearcher = db.prepare(
    "INSERT INTO researchers (key, display_name, language, sort_order) VALUES (?, ?, ?, ?)"
  );
  const researcherIds = new Map<string, number>();
  RESEARCHERS.forEach((r, i) => {
    const info = insertResearcher.run(r.key, r.displayName, r.language, i);
    researcherIds.set(r.key, info.lastInsertRowid as number);
  });

  const insertVerse = db.prepare(
    "INSERT INTO verses (page, verse, line, phrase, phrase_initials, phrase_initials_compact, shabad, author, raag) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  const insertTranslation = db.prepare(
    "INSERT INTO translations (verse_id, researcher_id, text) VALUES (?, ?, ?)"
  );
  const insertFts = db.prepare(
    "INSERT INTO search_fts (text, verse_id, source_type, researcher_id) VALUES (?, ?, ?, ?)"
  );

  const englishResearchers = RESEARCHERS.filter((r) => r.language === "en");
  const englishColumns = englishResearchers.map((r) => `r${researcherIds.get(r.key)}`);
  db.exec(
    `CREATE VIRTUAL TABLE translations_fts USING fts5(${englishColumns.join(", ")}, content = '', tokenize = 'unicode61 remove_diacritics 0')`
  );
  const insertTranslationsFts = db.prepare(
    `INSERT INTO translations_fts (rowid, ${englishColumns.join(", ")}) VALUES (?, ${englishColumns.map(() => "?").join(", ")})`
  );

  const files = fs
    .readdirSync(SOURCE_DIR)
    .filter((f) => f.endsWith(".xlsx"))
    .sort((a, b) => parseInt(a) - parseInt(b));

  const shabads = readShabads();
  // Counted from 1, so this is also how many have begun.
  let shabad = 0;

  let verseCount = 0;
  let translationCount = 0;
  let skipped = 0;

  // One transaction per spreadsheet rather than one around the whole
  // import. A single transaction spanning all 29 files forces SQLite to
  // hold every pending FTS index entry in memory until the end, which
  // pushed peak usage past 500MB -- more than a small deploy instance has.
  // Committing per file lets that memory be reclaimed as it goes.
  const importFile = db.transaction((rows: Record<string, unknown>[]) => {
    {
      for (const row of rows) {
        const page = row["Page"];
        const verse = row["Verse"];
        const line = row["Line"];
        const phrase = row["Phrase"];

        if (
          typeof page !== "number" ||
          typeof verse !== "number" ||
          typeof phrase !== "string" ||
          !phrase.trim()
        ) {
          skipped++;
          continue;
        }

        // The files and their rows are in reading order.
        const next = shabads[shabad];
        if (next && next[0] === page && next[1] === verse) shabad++;
        const [, , author, raag] = shabads[shabad - 1];

        const initials = computeInitials(phrase);
        const verseInfo = insertVerse.run(
          page,
          verse,
          typeof line === "number" ? line : null,
          phrase,
          initials.join(" "),
          initials.join(""),
          shabad,
          author,
          raag
        );
        const verseId = verseInfo.lastInsertRowid as number;
        verseCount++;

        insertFts.run(phrase, verseId, "phrase", null);

        for (const r of RESEARCHERS) {
          const text = row[r.key];
          if (typeof text !== "string" || !text.trim()) continue;
          const researcherId = researcherIds.get(r.key)!;
          insertTranslation.run(verseId, researcherId, text);
          translationCount++;
        }

        const english = englishResearchers.map((r) => {
          const text = row[r.key];
          return typeof text === "string" && text.trim() ? text : null;
        });
        if (english.some((text) => text !== null)) insertTranslationsFts.run(verseId, ...english);
      }
    }
  });

  for (const file of files) {
    const wb = XLSX.readFile(path.join(SOURCE_DIR, file));
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, {
      defval: null,
    });

    importFile(rows);

    // Fold this file's writes into the database before moving on, so the
    // write-ahead log doesn't grow to the size of the database itself.
    db.pragma("wal_checkpoint(TRUNCATE)");
  }

  // Every one is matched to an exact verse, so a spreadsheet that gains or
  // loses a verse would otherwise quietly give the rest the wrong author.
  if (shabad !== shabads.length) {
    throw new Error(`Only ${shabad} of ${shabads.length} shabads in shabads.json were found in the spreadsheets.`);
  }

  console.log(`Imported ${verseCount} verses, ${translationCount} translations from ${files.length} files.`);
  if (skipped) console.log(`Skipped ${skipped} rows with missing page/verse/phrase.`);

  // Fold the write-ahead log back into the database file and drop it.
  // close() normally checkpoints on its own, but only when nothing else
  // holds the database open -- and an import run while the dev server is
  // up leaves a WAL as large as the database itself sitting beside it.
  // Doing it explicitly keeps the deployed artifact to a single file.
  db.pragma("wal_checkpoint(TRUNCATE)");
  // Leave a single, compacted file: no WAL sidecar for the deploy bundle to
  // miss, and no free pages left over from the per-file commits.
  db.exec("INSERT INTO translations_fts (translations_fts) VALUES ('optimize')");
  db.pragma("journal_mode = DELETE");
  db.exec("VACUUM");
  db.close();
}

main();
