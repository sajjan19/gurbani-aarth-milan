-- Researchers who produced a translation (Punjabi or English)
CREATE TABLE researchers (
  id INTEGER PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,        -- original spreadsheet column header
  display_name TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('pa', 'en')),
  sort_order INTEGER NOT NULL
);

-- One row per verse of the Guru Granth Sahib
CREATE TABLE verses (
  id INTEGER PRIMARY KEY,
  page INTEGER NOT NULL,
  verse INTEGER NOT NULL,
  line INTEGER,
  phrase TEXT NOT NULL,
  phrase_initials TEXT NOT NULL,           -- space-separated first letter of each word
  phrase_initials_compact TEXT NOT NULL,   -- same, with spaces removed, for initials search
  shabad INTEGER NOT NULL,                 -- counted from 1 through the whole text
  author TEXT,                             -- key in src/lib/authorship.ts; absent for Raag Maalaa
  raag TEXT NOT NULL,                      -- likewise
  UNIQUE (page, verse)
);

CREATE INDEX idx_verses_initials_compact ON verses (phrase_initials_compact);
CREATE INDEX idx_verses_shabad ON verses (shabad);

-- A researcher's translation of a given verse (absent = not yet translated).
-- Clustered on (verse_id, researcher_id): every lookup is "translations for
-- these verses", so this one key serves it without any separate index --
-- which keeps the database small enough for a serverless function bundle.
CREATE TABLE translations (
  verse_id INTEGER NOT NULL REFERENCES verses (id),
  researcher_id INTEGER NOT NULL REFERENCES researchers (id),
  text TEXT NOT NULL,
  PRIMARY KEY (verse_id, researcher_id)
) WITHOUT ROWID;

-- Full-text index over the Gurmukhi phrase of each verse.
CREATE VIRTUAL TABLE search_fts USING fts5(
  text,
  verse_id UNINDEXED,
  source_type UNINDEXED,           -- always 'phrase'
  researcher_id UNINDEXED,         -- always NULL
  tokenize = 'unicode61'
);

-- translations_fts, the index behind the English translation search, is
-- created by scripts/import.ts because its columns depend on the list of
-- researchers: one per English researcher, named r<researcher id>, with the
-- verse id as its rowid. It is contentless -- the text already lives in
-- translations -- which keeps it to about 25MB. Indexing the Punjabi
-- translations as well would put the deployed function at Vercel's limit.
