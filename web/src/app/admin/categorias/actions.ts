"use server";

import { revalidatePath } from "next/cache";
import { eq, like } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export type CategoryResult = { error?: string; success?: string };

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
}

async function uniqueSlug(base: string, excludeId?: number): Promise<string> {
  const root = base || "categoria";
  const rows = await db
    .select({ id: categories.id, slug: categories.slug })
    .from(categories)
    .where(like(categories.slug, `${root}%`));
  const taken = new Set(
    rows.filter((r) => r.id !== excludeId).map((r) => r.slug),
  );
  if (!taken.has(root)) return root;
  let n = 2;
  while (taken.has(`${root}-${n}`)) n++;
  return `${root}-${n}`;
}

export async function createCategoryAction(
  _prev: CategoryResult | undefined,
  formData: FormData,
): Promise<CategoryResult> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Apenas administradores." };
  }
  const name = String(formData.get("name") ?? "").trim();
  if (!name || name.length > 60) {
    return { error: "Informe um nome (até 60 caracteres)." };
  }
  const slug = await uniqueSlug(slugify(name));
  await db.insert(categories).values({ name, slug });
  revalidatePath("/admin/categorias");
  revalidatePath("/");
  revalidatePath("/hinos");
  return { success: `Categoria "${name}" criada.` };
}

export async function renameCategoryAction(
  categoryId: number,
  name: string,
): Promise<CategoryResult> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Apenas administradores." };
  }
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 60) return { error: "Nome inválido." };

  const rows = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);
  if (!rows.length) return { error: "Categoria não encontrada." };

  await db.update(categories).set({ name: trimmed }).where(eq(categories.id, categoryId));
  revalidatePath("/admin/categorias");
  revalidatePath("/");
  revalidatePath("/hinos");
  return { success: "Categoria renomeada." };
}

export async function deleteCategoryAction(categoryId: number): Promise<CategoryResult> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Apenas administradores." };
  }
  // Associations (hymn_categories, extra_hymn_categories, package_categories)
  // are removed by ON DELETE CASCADE.
  await db.delete(categories).where(eq(categories.id, categoryId));
  revalidatePath("/admin/categorias");
  revalidatePath("/");
  revalidatePath("/hinos");
  return { success: "Categoria removida." };
}
