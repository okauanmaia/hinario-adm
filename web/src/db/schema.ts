import {
  sqliteTable,
  text,
  integer,
  uniqueIndex,
  index,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

/* ------------------------------------------------------------------ users */

export const users = sqliteTable(
  "users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: ["musico", "admin"] })
      .notNull()
      .default("musico"),
    status: text("status", { enum: ["ativo", "suspenso"] })
      .notNull()
      .default("ativo"),
    emailVerifiedAt: integer("email_verified_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [uniqueIndex("users_email_unique").on(t.email)],
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const emailVerificationTokens = sqliteTable(
  "email_verification_tokens",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
);

export const passwordResetTokens = sqliteTable(
  "password_reset_tokens",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
);

/* ------------------------------------------------------------------ hymns */

// Hinário oficial — seeded from web/src/data/hymns.json at first migration.
export const hymns = sqliteTable(
  "hymns",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    number: integer("number").notNull(),
    title: text("title").notNull(),
    lyrics: text("lyrics").notNull(),
    // Admin can hide a hymn from public listing/search (reversible).
    hidden: integer("hidden", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [uniqueIndex("hymns_number_unique").on(t.number)],
);

/* --------------------------------------------------- extra hymns + categories */

export const categories = sqliteTable(
  "categories",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    parentId: integer("parent_id").references((): any => categories.id, {
      onDelete: "set null",
    }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [uniqueIndex("categories_slug_unique").on(t.slug)],
);

export const extraHymns = sqliteTable("extra_hymns", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  slug: text("slug").notNull(),
  lyrics: text("lyrics"),
  status: text("status", { enum: ["pending", "approved", "rejected"] })
    .notNull()
    .default("pending"),
  // Admin can hide an approved community hymn from public listing (reversible).
  hidden: integer("hidden", { mode: "boolean" }).notNull().default(false),
  createdByUserId: integer("created_by_user_id")
    .notNull()
    .references(() => users.id),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const extraHymnCategories = sqliteTable(
  "extra_hymn_categories",
  {
    extraHymnId: integer("extra_hymn_id")
      .notNull()
      .references(() => extraHymns.id, { onDelete: "cascade" }),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [
    uniqueIndex("extra_hymn_categories_unique").on(t.extraHymnId, t.categoryId),
  ],
);

// Join table for categorising the official hymnal (570 hinos).
export const hymnCategories = sqliteTable(
  "hymn_categories",
  {
    hymnId: integer("hymn_id")
      .notNull()
      .references(() => hymns.id, { onDelete: "cascade" }),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [uniqueIndex("hymn_categories_unique").on(t.hymnId, t.categoryId)],
);

/* ------------------------------------------------- packages (repertórios) */

// Admin-curated, ordered collections of community hymns. Public to read.
export const packages = sqliteTable(
  "packages",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    createdByUserId: integer("created_by_user_id")
      .notNull()
      .references(() => users.id),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [uniqueIndex("packages_slug_unique").on(t.slug)],
);

// A package item is EITHER a community hymn OR a standalone score (exactly one).
export const packageItems = sqliteTable(
  "package_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    packageId: integer("package_id")
      .notNull()
      .references(() => packages.id, { onDelete: "cascade" }),
    extraHymnId: integer("extra_hymn_id").references(() => extraHymns.id, {
      onDelete: "cascade",
    }),
    scoreId: integer("score_id").references(() => scores.id, {
      onDelete: "cascade",
    }),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("package_items_package_idx").on(t.packageId)],
);

// Categories for standalone scores (partituras avulsas — score with no hymn).
export const scoreCategories = sqliteTable(
  "score_categories",
  {
    scoreId: integer("score_id")
      .notNull()
      .references(() => scores.id, { onDelete: "cascade" }),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [uniqueIndex("score_categories_unique").on(t.scoreId, t.categoryId)],
);

// A package can carry one or more categories (browse/organise packages too).
export const packageCategories = sqliteTable(
  "package_categories",
  {
    packageId: integer("package_id")
      .notNull()
      .references(() => packages.id, { onDelete: "cascade" }),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [uniqueIndex("package_categories_unique").on(t.packageId, t.categoryId)],
);

export type Package = typeof packages.$inferSelect;
export type PackageItem = typeof packageItems.$inferSelect;

/* ------------------------------------------------------------------ scores */

export const scores = sqliteTable(
  "scores",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    // voz, organo, satb, cifra, banda, instrumental, outro
    arrangementType: text("arrangement_type").notNull(),
    keySignature: text("key_signature"),
    notes: text("notes"),

    fileName: text("file_name").notNull(), // random UUID-based on disk
    originalFilename: text("original_filename").notNull(),
    fileSize: integer("file_size").notNull(),
    mimeType: text("mime_type").notNull(),

    uploadedByUserId: integer("uploaded_by_user_id")
      .notNull()
      .references(() => users.id),

    // Exactly one of these is set
    hymnId: integer("hymn_id").references(() => hymns.id),
    extraHymnId: integer("extra_hymn_id").references(() => extraHymns.id),

    status: text("status", { enum: ["pending", "approved", "rejected"] })
      .notNull()
      .default("pending"),

    reviewedByUserId: integer("reviewed_by_user_id").references(
      () => users.id,
    ),
    reviewedAt: integer("reviewed_at", { mode: "timestamp" }),
    reviewNotes: text("review_notes"),

    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index("scores_hymn_status_idx").on(t.hymnId, t.status),
    index("scores_extra_status_idx").on(t.extraHymnId, t.status),
    index("scores_status_idx").on(t.status),
  ],
);

/* ------------------------------------------------------------------ videos */

export const videos = sqliteTable(
  "videos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    // Exactly one of these is set
    hymnId: integer("hymn_id").references(() => hymns.id),
    extraHymnId: integer("extra_hymn_id").references(() => extraHymns.id),

    youtubeUrl: text("youtube_url").notNull(),
    title: text("title").notNull(),
    notes: text("notes"),

    addedByUserId: integer("added_by_user_id")
      .notNull()
      .references(() => users.id),

    status: text("status", { enum: ["pending", "approved", "rejected"] })
      .notNull()
      .default("pending"),

    reviewedByUserId: integer("reviewed_by_user_id").references(
      () => users.id,
    ),
    reviewedAt: integer("reviewed_at", { mode: "timestamp" }),
    reviewNotes: text("review_notes"),

    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index("videos_hymn_status_idx").on(t.hymnId, t.status),
    index("videos_status_idx").on(t.status),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Score = typeof scores.$inferSelect;
export type NewScore = typeof scores.$inferInsert;
export type Video = typeof videos.$inferSelect;
export type NewVideo = typeof videos.$inferInsert;
