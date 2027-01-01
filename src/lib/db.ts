import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const DB_PATH = path.join(process.cwd(), "data", "gurbani.db");

declare global {
  var __gurbaniDb: Database.Database | undefined;
  var __gurbaniDbFile: number | undefined;
}

function openDb(): Database.Database {
  // Opened read-only and left in its default rollback-journal mode: the
  // deployed filesystem is read-only, and switching to WAL would need to
  // write to the file and create -wal/-shm sidecars beside it.
  return new Database(DB_PATH, { readonly: true, fileMustExist: true });
}

// An import replaces the file, and a development server left running would go
// on reading the one that was deleted. Deployed, the file never changes.
function wasReplaced(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  const file = fs.statSync(DB_PATH, { throwIfNoEntry: false })?.ino;
  // Nothing there means an import is under way: keep what is open for now.
  if (file === undefined || file === global.__gurbaniDbFile) return false;
  global.__gurbaniDbFile = file;
  return true;
}

export function getDb(): Database.Database {
  if (wasReplaced() || !global.__gurbaniDb) {
    global.__gurbaniDb = openDb();
  }
  return global.__gurbaniDb;
}
