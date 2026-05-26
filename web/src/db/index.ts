import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { resolve } from "node:path";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import * as schema from "./schema";

const DEFAULT_DB_PATH = resolve(process.cwd(), "data", "hinario.sqlite");
const MIGRATIONS_DIR = resolve(process.cwd(), "drizzle");

type DB = BetterSQLite3Database<typeof schema>;

declare global {
  // eslint-disable-next-line no-var
  var __hinarioDb: DB | undefined;
}

function createClient(): DB {
  const dbPath = process.env.DATABASE_URL ?? DEFAULT_DB_PATH;
  const dir = dbPath.includes("/")
    ? dbPath.split("/").slice(0, -1).join("/")
    : ".";
  if (dir && !existsSync(dir)) mkdirSync(dir, { recursive: true });

  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  // Make concurrent writers wait instead of failing with SQLITE_BUSY.
  sqlite.pragma("busy_timeout = 5000");

  const db = drizzle(sqlite, { schema });

  if (existsSync(MIGRATIONS_DIR)) {
    try {
      migrate(db, { migrationsFolder: MIGRATIONS_DIR });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!/already exists/i.test(msg)) throw err;
    }
  }

  // Seed hymns once. Cheap: counted-and-skip if already loaded.
  const row = sqlite
    .prepare("SELECT COUNT(*) AS n FROM hymns")
    .get() as { n: number };
  if (row.n === 0) {
    const jsonPath = resolve(process.cwd(), "src", "data", "hymns.json");
    if (existsSync(jsonPath)) {
      const hymnsJson = JSON.parse(readFileSync(jsonPath, "utf8")) as Array<{
        number: number;
        title: string;
        lyrics: string;
      }>;
      const stmt = sqlite.prepare(
        "INSERT OR IGNORE INTO hymns (number, title, lyrics) VALUES (?, ?, ?)",
      );
      const tx = sqlite.transaction((rows: typeof hymnsJson) => {
        for (const h of rows) stmt.run(h.number, h.title, h.lyrics);
      });
      tx(hymnsJson);
      console.log(`[db] seeded ${hymnsJson.length} hymns`);
    }
  }

  return db;
}

function getDb(): DB {
  if (globalThis.__hinarioDb) return globalThis.__hinarioDb;
  const created = createClient();
  // Cache always — even in production a single Node process should only
  // open the SQLite file once. (Without this, multiple imports would each
  // open a connection.)
  globalThis.__hinarioDb = created;
  return created;
}

// Lazy proxy: the actual DB connection is opened on first method call,
// not at module load. This avoids opening the file during `next build`'s
// page-data collection (which spawns many workers in parallel that would
// all race to migrate the same DB).
export const db: DB = new Proxy({} as DB, {
  get(_target, prop, receiver) {
    return Reflect.get(getDb(), prop, receiver);
  },
});

export { schema };
