import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  categories,
  hymns,
  hymnCategories,
  extraHymnCategories,
  packageCategories,
  scoreCategories,
} from "@/db/schema";

export type Category = { id: number; name: string; slug: string };

/** All categories, in seed order. Cached per request by React. */
export async function getAllCategories(): Promise<Category[]> {
  return db
    .select({ id: categories.id, name: categories.name, slug: categories.slug })
    .from(categories)
    .orderBy(asc(categories.id));
}

/** Category rows attached to a single official hymn. */
export async function getCategoriesForHymn(hymnId: number): Promise<Category[]> {
  return db
    .select({ id: categories.id, name: categories.name, slug: categories.slug })
    .from(hymnCategories)
    .innerJoin(categories, eq(categories.id, hymnCategories.categoryId))
    .where(eq(hymnCategories.hymnId, hymnId))
    .orderBy(asc(categories.id));
}

/** Category rows attached to a single community hymn. */
export async function getCategoriesForExtraHymn(
  extraHymnId: number,
): Promise<Category[]> {
  return db
    .select({ id: categories.id, name: categories.name, slug: categories.slug })
    .from(extraHymnCategories)
    .innerJoin(categories, eq(categories.id, extraHymnCategories.categoryId))
    .where(eq(extraHymnCategories.extraHymnId, extraHymnId))
    .orderBy(asc(categories.id));
}

/**
 * Map of official-hymn NUMBER → category slugs, for every hymn that has at
 * least one category. Keyed by number (not DB id) because that's what the
 * public hymn browser keys on.
 */
export async function getHymnCategoryMap(): Promise<Record<number, string[]>> {
  const rows = await db
    .select({ number: hymns.number, slug: categories.slug })
    .from(hymnCategories)
    .innerJoin(categories, eq(categories.id, hymnCategories.categoryId))
    .innerJoin(hymns, eq(hymns.id, hymnCategories.hymnId));

  const map: Record<number, string[]> = {};
  for (const r of rows) {
    (map[r.number] ??= []).push(r.slug);
  }
  return map;
}

/** Map of community-hymn id → its categories, for a set of hymn ids. */
export async function getCategoriesForExtraHymns(
  ids: number[],
): Promise<Record<number, Category[]>> {
  if (ids.length === 0) return {};
  const rows = await db
    .select({
      extraHymnId: extraHymnCategories.extraHymnId,
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
    })
    .from(extraHymnCategories)
    .innerJoin(categories, eq(categories.id, extraHymnCategories.categoryId))
    .where(inArray(extraHymnCategories.extraHymnId, ids))
    .orderBy(asc(categories.id));

  const map: Record<number, Category[]> = {};
  for (const r of rows) {
    (map[r.extraHymnId] ??= []).push({ id: r.id, name: r.name, slug: r.slug });
  }
  return map;
}

/** Categories attached to a single package. */
export async function getCategoriesForPackage(packageId: number): Promise<Category[]> {
  return db
    .select({ id: categories.id, name: categories.name, slug: categories.slug })
    .from(packageCategories)
    .innerJoin(categories, eq(categories.id, packageCategories.categoryId))
    .where(eq(packageCategories.packageId, packageId))
    .orderBy(asc(categories.id));
}

/** Map of package id → its categories, for a set of package ids. */
export async function getCategoriesForPackages(
  ids: number[],
): Promise<Record<number, Category[]>> {
  if (ids.length === 0) return {};
  const rows = await db
    .select({
      packageId: packageCategories.packageId,
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
    })
    .from(packageCategories)
    .innerJoin(categories, eq(categories.id, packageCategories.categoryId))
    .where(inArray(packageCategories.packageId, ids))
    .orderBy(asc(categories.id));

  const map: Record<number, Category[]> = {};
  for (const r of rows) {
    (map[r.packageId] ??= []).push({ id: r.id, name: r.name, slug: r.slug });
  }
  return map;
}

/** Map of standalone-score id → its categories, for a set of score ids. */
export async function getCategoriesForScores(
  ids: number[],
): Promise<Record<number, Category[]>> {
  if (ids.length === 0) return {};
  const rows = await db
    .select({
      scoreId: scoreCategories.scoreId,
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
    })
    .from(scoreCategories)
    .innerJoin(categories, eq(categories.id, scoreCategories.categoryId))
    .where(inArray(scoreCategories.scoreId, ids))
    .orderBy(asc(categories.id));

  const map: Record<number, Category[]> = {};
  for (const r of rows) {
    (map[r.scoreId] ??= []).push({ id: r.id, name: r.name, slug: r.slug });
  }
  return map;
}

/** Validate a list of incoming category ids against the real category table. */
export async function filterValidCategoryIds(ids: number[]): Promise<number[]> {
  if (ids.length === 0) return [];
  const rows = await db
    .select({ id: categories.id })
    .from(categories)
    .where(inArray(categories.id, ids));
  return rows.map((r) => r.id);
}
