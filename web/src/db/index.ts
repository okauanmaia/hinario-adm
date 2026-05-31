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

  // Categorisation infra. Idempotent: create the official-hymn join table
  // (schema 0000 only shipped the extra-hymn join) and seed the fixed
  // category list. Both guarded by IF NOT EXISTS / INSERT OR IGNORE.
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS hymn_categories (
      hymn_id integer NOT NULL REFERENCES hymns(id) ON DELETE cascade,
      category_id integer NOT NULL REFERENCES categories(id) ON DELETE cascade
    );
    CREATE UNIQUE INDEX IF NOT EXISTS hymn_categories_unique
      ON hymn_categories (hymn_id, category_id);
  `);

  const CATEGORY_SEED: Array<{ name: string; slug: string }> = [
    { name: "Penitência", slug: "penitencia" },
    { name: "Ofertório", slug: "ofertorio" },
    { name: "Advento", slug: "advento" },
    { name: "Natal", slug: "natal" },
    { name: "Páscoa", slug: "pascoa" },
    { name: "Marianos", slug: "marianos" },
    { name: "Eucarísticos", slug: "eucaristicos" },
    { name: "Diversos", slug: "diversos" },
  ];
  const catStmt = sqlite.prepare(
    "INSERT OR IGNORE INTO categories (name, slug) VALUES (?, ?)",
  );
  const catTx = sqlite.transaction((rows: typeof CATEGORY_SEED) => {
    for (const c of rows) catStmt.run(c.name, c.slug);
  });
  catTx(CATEGORY_SEED);

  // Packages (admin-curated, ordered collections of community hymns).
  // Idempotent — shipped after the initial migrations.
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS packages (
      id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
      title text NOT NULL,
      slug text NOT NULL,
      description text,
      created_by_user_id integer NOT NULL REFERENCES users(id),
      created_at integer DEFAULT (unixepoch()) NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS packages_slug_unique ON packages (slug);
    CREATE TABLE IF NOT EXISTS package_items (
      id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
      package_id integer NOT NULL REFERENCES packages(id) ON DELETE cascade,
      extra_hymn_id integer REFERENCES extra_hymns(id) ON DELETE cascade,
      score_id integer REFERENCES scores(id) ON DELETE cascade,
      position integer DEFAULT 0 NOT NULL
    );
    CREATE INDEX IF NOT EXISTS package_items_package_idx ON package_items (package_id);
    CREATE TABLE IF NOT EXISTS package_categories (
      package_id integer NOT NULL REFERENCES packages(id) ON DELETE cascade,
      category_id integer NOT NULL REFERENCES categories(id) ON DELETE cascade
    );
    CREATE UNIQUE INDEX IF NOT EXISTS package_categories_unique ON package_categories (package_id, category_id);
  `);

  // 'hidden' flags: ALTER ADD COLUMN (SQLite lacks IF NOT EXISTS for columns,
  // so probe table_info first). Reversible admin hide.
  const hasCol = (table: string, col: string) =>
    (sqlite.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>)
      .some((c) => c.name === col);
  if (!hasCol("hymns", "hidden")) {
    sqlite.exec("ALTER TABLE hymns ADD COLUMN hidden integer DEFAULT 0 NOT NULL");
  }
  if (!hasCol("extra_hymns", "hidden")) {
    sqlite.exec("ALTER TABLE extra_hymns ADD COLUMN hidden integer DEFAULT 0 NOT NULL");
  }

  // Categories for standalone scores (partituras avulsas).
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS score_categories (
      score_id integer NOT NULL REFERENCES scores(id) ON DELETE cascade,
      category_id integer NOT NULL REFERENCES categories(id) ON DELETE cascade
    );
    CREATE UNIQUE INDEX IF NOT EXISTS score_categories_unique ON score_categories (score_id, category_id);
  `);

  // package_items v2: allow EITHER a community hymn OR a standalone score.
  // Original shipped with NOT NULL extra_hymn_id; SQLite can't relax NOT NULL
  // in place, so rebuild the table (guarded by absence of score_id column).
  if (!hasCol("package_items", "score_id")) {
    sqlite.exec("PRAGMA foreign_keys=OFF");
    const rebuild = sqlite.transaction(() => {
      sqlite.exec(`
        CREATE TABLE package_items_new (
          id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
          package_id integer NOT NULL REFERENCES packages(id) ON DELETE cascade,
          extra_hymn_id integer REFERENCES extra_hymns(id) ON DELETE cascade,
          score_id integer REFERENCES scores(id) ON DELETE cascade,
          position integer DEFAULT 0 NOT NULL
        );
        INSERT INTO package_items_new (id, package_id, extra_hymn_id, position)
          SELECT id, package_id, extra_hymn_id, position FROM package_items;
        DROP TABLE package_items;
        ALTER TABLE package_items_new RENAME TO package_items;
        CREATE INDEX IF NOT EXISTS package_items_package_idx ON package_items (package_id);
      `);
    });
    rebuild();
    sqlite.exec("PRAGMA foreign_keys=ON");
  }

  return db;
}

function getDb(): DB {
  if (globalThis.__hinarioDb) {
    return globalThis.__hinarioDb;
  }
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
