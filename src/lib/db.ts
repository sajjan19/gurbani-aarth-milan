import path from "node:path";
import Database from "better-sqlite3";

const DB_PATH = path.join(process.cwd(), "data", "gurbani.db");

declare global {
  // eslint-disable-next-line no-var
  var __gurbaniDb: Database.Database | undefined;
}

function openDb(): Database.Database {
  // Opened read-only and left in its default rollback-journal mode: the
  // deployed filesystem is read-only, and switching to WAL would need to
  // write to the file and create -wal/-shm sidecars beside it.
  return new Database(DB_PATH, { readonly: true, fileMustExist: true });
}

export function getDb(): Database.Database {
  if (!global.__gurbaniDb) {
    global.__gurbaniDb = openDb();
  }
  return global.__gurbaniDb;
}
