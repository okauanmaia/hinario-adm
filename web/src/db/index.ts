import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { resolve } from "node:path";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import * as schema from "./schema";

const DEFAULT_DB_PATH = resolve(process.cwd(), "data", "hinario.sqlite");
const MIGRATIONS_DIR = resolve(process.cwd(), "drizzle");

declare global {
  // eslint-disable-next-line no-var
  var __hinarioDb: ReturnType<typeof createClient> | undefined;
}

function createClient() {
  const dbPath = process.env.DATABASE_URL ?? DEFAULT_DB_PATH;
  const dir = dbPath.includes("/")
    ? dbPath.split("/").slice(0, -1).join("/")
    : ".";
  if (dir && !existsSync(dir)) mkdirSync(dir, { recursive: true });

  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  const db = drizzle(sqlite, { schema });

  // Apply migrations on first import. Idempotent.
  if (existsSync(MIGRATIONS_DIR)) {
    migrate(db, { migrationsFolder: MIGRATIONS_DIR });
  }

  // Seed hymns once. Cheap: counted-and-skip if already loaded.
  const [{ n }] = sqlite
    .prepare("SELECT COUNT(*) AS n FROM hymns")
    .all() as Array<{ n: number }>;
  if (n === 0) {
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

export const db = globalThis.__hinarioDb ?? createClient();
if (process.env.NODE_ENV !== "production") globalThis.__hinarioDb = db;

export { schema };
