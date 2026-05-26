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

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Score = typeof scores.$inferSelect;
export type NewScore = typeof scores.$inferInsert;
