"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { scores, scoreCategories } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { saveUpload } from "@/lib/storage";
import { filterValidCategoryIds } from "@/lib/categories";
import { notifyAdminsNewScore } from "@/lib/notifications";

export type UploadResult = { error?: string; success?: string };

const ALLOWED_ARRANGEMENTS = new Set([
  "voz",
  "voz-orgao",
  "orgao",
  "satb",
  "cifra",
  "outro",
]);

const ALLOWED_KEY_SIGNATURES = new Set([
  "Dó maior", "Sol maior", "Ré maior", "Lá maior", "Mi maior", "Si maior",
  "Fá# maior", "Dó# maior",
  "Fá maior", "Si♭ maior", "Mi♭ maior", "Lá♭ maior", "Ré♭ maior", "Sol♭ maior",
  "Lá menor", "Mi menor", "Si menor", "Fá# menor", "Dó# menor", "Sol# menor", "Ré# menor",
  "Ré menor", "Sol menor", "Dó menor", "Fá menor", "Si♭ menor", "Mi♭ menor", "Lá♭ menor",
]);

export async function uploadStandaloneScoreAction(
  _prev: UploadResult | undefined,
  formData: FormData,
): Promise<UploadResult> {
  let user;
  try {
    user = await requireUser();
  } catch {
    return { error: "Você precisa estar logado para enviar partituras." };
  }
  if (!user.emailVerifiedAt) {
    return { error: "Confirme seu e-mail antes de enviar partituras." };
  }
  if (user.status === "suspenso") {
    return { error: "Sua conta está suspensa." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const arrangementType = String(formData.get("arrangement_type") ?? "").trim();
  const keySignature = String(formData.get("key_signature") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const accept = formData.get("accept_authorship");
  const file = formData.get("file");
  const categoryIds = formData
    .getAll("category_ids")
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n > 0);

  if (!title || title.length > 200) return { error: "Informe um título (até 200 caracteres)." };
  if (!ALLOWED_ARRANGEMENTS.has(arrangementType)) return { error: "Selecione o tipo de arranjo." };
  if (keySignature && !ALLOWED_KEY_SIGNATURES.has(keySignature)) return { error: "Tom inválido." };
  if (notes && notes.length > 2000) return { error: "Observações muito longas (máx. 2000 caracteres)." };
  if (accept !== "on") return { error: "Você precisa aceitar a declaração de autoria." };
  if (!(file instanceof File)) return { error: "Anexe o arquivo da partitura." };

  let saved;
  try {
    saved = await saveUpload(file);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Falha ao salvar arquivo." };
  }

  const isAdmin = user.role === "admin";

  // Standalone score: no hymnId, no extraHymnId.
  const [inserted] = await db
    .insert(scores)
    .values({
      title,
      arrangementType,
      keySignature,
      notes,
      fileName: saved.fileName,
      originalFilename: saved.originalFilename,
      fileSize: saved.fileSize,
      mimeType: saved.mimeType,
      uploadedByUserId: user.id,
      status: isAdmin ? "approved" : "pending",
      reviewedByUserId: isAdmin ? user.id : null,
      reviewedAt: isAdmin ? new Date() : null,
    })
    .returning({ id: scores.id });

  const validIds = await filterValidCategoryIds(categoryIds);
  if (validIds.length) {
    await db
      .insert(scoreCategories)
      .values(validIds.map((categoryId) => ({ scoreId: inserted.id, categoryId })));
  }

  revalidatePath("/hinos/partituras");
  revalidatePath("/admin");

  if (!isAdmin) {
    notifyAdminsNewScore({
      uploaderName: user.name,
      hymnNumber: null,
      hymnTitle: "Partitura avulsa",
      scoreTitle: title,
      arrangementType,
    });
  }

  return {
    success: isAdmin
      ? "Partitura publicada com sucesso!"
      : "Partitura enviada! Um administrador vai revisar antes de publicar.",
  };
}
