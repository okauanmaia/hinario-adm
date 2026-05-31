"use server";

import { revalidatePath } from "next/cache";
import { and, asc, eq, isNull, like, max } from "drizzle-orm";
import { db } from "@/db";
import { packages, packageItems, packageCategories, extraHymns, scores } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { filterValidCategoryIds } from "@/lib/categories";

export type PackageResult = { error?: string; success?: string; slug?: string };

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

async function uniqueSlug(base: string): Promise<string> {
  const root = base || "pacote";
  const existing = await db
    .select({ slug: packages.slug })
    .from(packages)
    .where(like(packages.slug, `${root}%`));
  const taken = new Set(existing.map((r) => r.slug));
  if (!taken.has(root)) return root;
  let n = 2;
  while (taken.has(`${root}-${n}`)) n++;
  return `${root}-${n}`;
}

/* ----------------------------------------------------------- create / edit */

export async function createPackageAction(
  _prev: PackageResult | undefined,
  formData: FormData,
): Promise<PackageResult> {
  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    return { error: "Apenas administradores podem criar pacotes." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;

  if (!title || title.length > 200) {
    return { error: "Informe um título (até 200 caracteres)." };
  }
  if (description && description.length > 2000) {
    return { error: "Descrição muito longa (máx. 2000 caracteres)." };
  }

  const slug = await uniqueSlug(slugify(title));

  await db.insert(packages).values({
    title,
    slug,
    description,
    createdByUserId: admin.id,
  });

  revalidatePath("/hinos/pacotes");
  return { success: "Pacote criado!", slug };
}

export async function updatePackageAction(
  packageId: number,
  formData: FormData,
): Promise<PackageResult> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Apenas administradores podem editar pacotes." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;

  if (!title || title.length > 200) return { error: "Título inválido." };
  if (description && description.length > 2000) return { error: "Descrição muito longa." };

  const rows = await db
    .select({ slug: packages.slug })
    .from(packages)
    .where(eq(packages.id, packageId))
    .limit(1);
  if (!rows.length) return { error: "Pacote não encontrado." };

  await db.update(packages).set({ title, description }).where(eq(packages.id, packageId));

  revalidatePath(`/hinos/pacotes/${rows[0].slug}`);
  revalidatePath("/hinos/pacotes");
  return { success: "Pacote atualizado." };
}

export async function setPackageCategoriesAction(
  packageId: number,
  categoryIds: number[],
): Promise<PackageResult> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Apenas administradores." };
  }

  const pkg = await db
    .select({ slug: packages.slug })
    .from(packages)
    .where(eq(packages.id, packageId))
    .limit(1);
  if (!pkg.length) return { error: "Pacote não encontrado." };

  const validIds = await filterValidCategoryIds(
    categoryIds.filter((n) => Number.isInteger(n) && n > 0),
  );

  await db.delete(packageCategories).where(eq(packageCategories.packageId, packageId));
  if (validIds.length) {
    await db
      .insert(packageCategories)
      .values(validIds.map((categoryId) => ({ packageId, categoryId })));
  }

  revalidatePath(`/hinos/pacotes/${pkg[0].slug}`);
  revalidatePath("/hinos/pacotes");
  return { success: "Categorias do pacote atualizadas." };
}

export async function deletePackageAction(packageId: number): Promise<PackageResult> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Apenas administradores podem remover pacotes." };
  }
  await db.delete(packages).where(eq(packages.id, packageId)); // items cascade
  revalidatePath("/hinos/pacotes");
  return { success: "Pacote removido." };
}

/* ------------------------------------------------------------- items */

export async function addHymnToPackageAction(
  packageId: number,
  extraHymnId: number,
): Promise<PackageResult> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Apenas administradores." };
  }

  const pkg = await db
    .select({ slug: packages.slug })
    .from(packages)
    .where(eq(packages.id, packageId))
    .limit(1);
  if (!pkg.length) return { error: "Pacote não encontrado." };

  const hymn = await db
    .select({ id: extraHymns.id })
    .from(extraHymns)
    .where(and(eq(extraHymns.id, extraHymnId), eq(extraHymns.status, "approved")))
    .limit(1);
  if (!hymn.length) return { error: "Hino não encontrado ou não aprovado." };

  // Already present? (No DB unique constraint after the mixed-items rebuild,
  // so the check is explicit.)
  const dup = await db
    .select({ id: packageItems.id })
    .from(packageItems)
    .where(and(eq(packageItems.packageId, packageId), eq(packageItems.extraHymnId, extraHymnId)))
    .limit(1);
  if (dup.length) return { error: "Este hino já está no pacote." };

  // Next position = current max + 1
  const [{ m }] = await db
    .select({ m: max(packageItems.position) })
    .from(packageItems)
    .where(eq(packageItems.packageId, packageId));

  await db.insert(packageItems).values({ packageId, extraHymnId, position: (m ?? 0) + 1 });

  revalidatePath(`/hinos/pacotes/${pkg[0].slug}`);
  return { success: "Hino adicionado." };
}

export async function addScoreToPackageAction(
  packageId: number,
  scoreId: number,
): Promise<PackageResult> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Apenas administradores." };
  }

  const pkg = await db
    .select({ slug: packages.slug })
    .from(packages)
    .where(eq(packages.id, packageId))
    .limit(1);
  if (!pkg.length) return { error: "Pacote não encontrado." };

  // Must be an approved standalone score (no hymn attached).
  const score = await db
    .select({ id: scores.id })
    .from(scores)
    .where(
      and(
        eq(scores.id, scoreId),
        eq(scores.status, "approved"),
        isNull(scores.hymnId),
        isNull(scores.extraHymnId),
      ),
    )
    .limit(1);
  if (!score.length) return { error: "Partitura não encontrada ou não aprovada." };

  // Already present?
  const dup = await db
    .select({ id: packageItems.id })
    .from(packageItems)
    .where(and(eq(packageItems.packageId, packageId), eq(packageItems.scoreId, scoreId)))
    .limit(1);
  if (dup.length) return { error: "Esta partitura já está no pacote." };

  const [{ m }] = await db
    .select({ m: max(packageItems.position) })
    .from(packageItems)
    .where(eq(packageItems.packageId, packageId));

  await db.insert(packageItems).values({ packageId, scoreId, position: (m ?? 0) + 1 });

  revalidatePath(`/hinos/pacotes/${pkg[0].slug}`);
  return { success: "Partitura adicionada." };
}

export async function removeItemAction(itemId: number): Promise<PackageResult> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Apenas administradores." };
  }
  const rows = await db
    .select({ packageId: packageItems.packageId })
    .from(packageItems)
    .where(eq(packageItems.id, itemId))
    .limit(1);
  if (!rows.length) return { error: "Item não encontrado." };

  await db.delete(packageItems).where(eq(packageItems.id, itemId));

  const pkg = await db
    .select({ slug: packages.slug })
    .from(packages)
    .where(eq(packages.id, rows[0].packageId))
    .limit(1);
  if (pkg.length) revalidatePath(`/hinos/pacotes/${pkg[0].slug}`);
  return { success: "Hino removido." };
}

/** Persist a full ordering after a drag-and-drop. orderedItemIds = new order. */
export async function reorderItemsAction(
  packageId: number,
  orderedItemIds: number[],
): Promise<PackageResult> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Apenas administradores." };
  }

  // Only reorder items that genuinely belong to this package.
  const existing = await db
    .select({ id: packageItems.id })
    .from(packageItems)
    .where(eq(packageItems.packageId, packageId));
  const valid = new Set(existing.map((r) => r.id));
  const order = orderedItemIds.filter((id) => valid.has(id));
  if (order.length === 0) return { success: "Sem alteração." };

  await db.transaction(async (tx) => {
    for (let i = 0; i < order.length; i++) {
      await tx
        .update(packageItems)
        .set({ position: i + 1 })
        .where(eq(packageItems.id, order[i]));
    }
  });

  const pkg = await db
    .select({ slug: packages.slug })
    .from(packages)
    .where(eq(packages.id, packageId))
    .limit(1);
  if (pkg.length) revalidatePath(`/hinos/pacotes/${pkg[0].slug}`);
  return { success: "Ordem atualizada." };
}

/** Move an item up (-1) or down (+1) by swapping positions with its neighbour. */
export async function moveItemAction(
  itemId: number,
  direction: "up" | "down",
): Promise<PackageResult> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Apenas administradores." };
  }

  const current = await db
    .select({ id: packageItems.id, packageId: packageItems.packageId, position: packageItems.position })
    .from(packageItems)
    .where(eq(packageItems.id, itemId))
    .limit(1);
  if (!current.length) return { error: "Item não encontrado." };
  const cur = current[0];

  // Find the full ordered list for this package
  const all = await db
    .select({ id: packageItems.id, position: packageItems.position })
    .from(packageItems)
    .where(eq(packageItems.packageId, cur.packageId))
    .orderBy(asc(packageItems.position), asc(packageItems.id));

  const idx = all.findIndex((r) => r.id === cur.id);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= all.length) return { success: "Sem alteração." };

  const neighbour = all[swapIdx];

  // Swap positions transactionally
  await db.transaction(async (tx) => {
    await tx.update(packageItems).set({ position: neighbour.position }).where(eq(packageItems.id, cur.id));
    await tx.update(packageItems).set({ position: cur.position }).where(eq(packageItems.id, neighbour.id));
  });

  const pkg = await db
    .select({ slug: packages.slug })
    .from(packages)
    .where(eq(packages.id, cur.packageId))
    .limit(1);
  if (pkg.length) revalidatePath(`/hinos/pacotes/${pkg[0].slug}`);
  return { success: "Ordem atualizada." };
}
