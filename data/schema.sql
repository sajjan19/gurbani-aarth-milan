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
  UNIQUE (page, verse)
);

CREATE INDEX idx_verses_initials_compact ON verses (phrase_initials_compact);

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

-- Full-text index over the Gurmukhi phrase of each verse. Translations are
-- deliberately not indexed: nothing searches them, and indexing all of them
-- more than doubled the size of the database.
CREATE VIRTUAL TABLE search_fts USING fts5(
  text,
  verse_id UNINDEXED,
  source_type UNINDEXED,           -- always 'phrase'
  researcher_id UNINDEXED,         -- always NULL
  tokenize = 'unicode61'
);
