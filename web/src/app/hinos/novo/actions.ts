"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { extraHymns, extraHymnCategories } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { filterValidCategoryIds } from "@/lib/categories";
import { like } from "drizzle-orm";

export type CreateHymnResult = { error?: string; success?: string; slug?: string };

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

export async function createExtraHymnAction(
  _prev: CreateHymnResult | undefined,
  formData: FormData,
): Promise<CreateHymnResult> {
  let user;
  try {
    user = await requireUser();
  } catch {
    return { error: "Você precisa estar logado para submeter hinos." };
  }
  if (!user.emailVerifiedAt) {
    return { error: "Confirme seu e-mail antes de submeter hinos." };
  }
  if (user.status === "suspenso") {
    return { error: "Sua conta está suspensa." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const lyrics = String(formData.get("lyrics") ?? "").trim() || null;
  const accept = formData.get("accept_rights");
  const categoryIds = formData
    .getAll("category_ids")
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n > 0);

  if (!title || title.length > 200) {
    return { error: "Informe um título (até 200 caracteres)." };
  }
  if (lyrics && lyrics.length > 30000) {
    return { error: "Letra muito longa (máx. 30 000 caracteres)." };
  }
  if (accept !== "on") {
    return { error: "Você precisa confirmar os direitos autorais." };
  }

  // Generate unique slug
  const base = slugify(title) || "hino";
  let slug = base;
  const existing = await db
    .select({ slug: extraHymns.slug })
    .from(extraHymns)
    .where(like(extraHymns.slug, `${base}%`));
  const takenSlugs = new Set(existing.map((r) => r.slug));
  if (takenSlugs.has(slug)) {
    let n = 2;
    while (takenSlugs.has(`${base}-${n}`)) n++;
    slug = `${base}-${n}`;
  }

  const isAdmin = user.role === "admin";

  const [inserted] = await db
    .insert(extraHymns)
    .values({
      title,
      slug,
      lyrics,
      createdByUserId: user.id,
      status: isAdmin ? "approved" : "pending",
    })
    .returning({ id: extraHymns.id });

  // Attach categories (validated against the real category table).
  const validIds = await filterValidCategoryIds(categoryIds);
  if (validIds.length) {
    await db
      .insert(extraHymnCategories)
      .values(validIds.map((categoryId) => ({ extraHymnId: inserted.id, categoryId })));
  }

  revalidatePath("/hinos");
  revalidatePath("/admin");

  return {
    success: isAdmin
      ? "Hino publicado com sucesso!"
      : "Hino submetido! Um administrador irá revisar antes de publicar.",
    slug: isAdmin ? slug : undefined,
  };
}
