"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { hymns, scores } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { saveUpload } from "@/lib/storage";

export type UploadResult = { error?: string; success?: string };

const ALLOWED_ARRANGEMENTS = new Set([
  "voz",
  "voz-orgao",
  "orgao",
  "satb",
  "cifra",
  "banda",
  "instrumental",
  "outro",
]);

export async function uploadScoreAction(
  hymnNumber: number,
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
    return {
      error:
        "Confirme seu e-mail antes de enviar partituras. Veja sua caixa de entrada.",
    };
  }

  const title = String(formData.get("title") ?? "").trim();
  const arrangementType = String(formData.get("arrangement_type") ?? "").trim();
  const keySignature =
    String(formData.get("key_signature") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const accept = formData.get("accept_authorship");
  const file = formData.get("file");

  if (!title || title.length > 200) {
    return { error: "Informe um título (até 200 caracteres)." };
  }
  if (!ALLOWED_ARRANGEMENTS.has(arrangementType)) {
    return { error: "Selecione o tipo de arranjo." };
  }
  if (keySignature && keySignature.length > 20) {
    return { error: "Tom muito longo." };
  }
  if (notes && notes.length > 2000) {
    return { error: "Observações muito longas (máx. 2000 caracteres)." };
  }
  if (accept !== "on") {
    return { error: "Você precisa aceitar a declaração de autoria." };
  }
  if (!(file instanceof File)) {
    return { error: "Anexe o arquivo da partitura." };
  }

  // Resolve hymn id
  const hymnRow = await db
    .select({ id: hymns.id })
    .from(hymns)
    .where(eq(hymns.number, hymnNumber))
    .limit(1);
  if (!hymnRow.length) return { error: "Hino não encontrado." };

  let saved;
  try {
    saved = await saveUpload(file);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Falha ao salvar arquivo." };
  }

  await db.insert(scores).values({
    title,
    arrangementType,
    keySignature,
    notes,
    fileName: saved.fileName,
    originalFilename: saved.originalFilename,
    fileSize: saved.fileSize,
    mimeType: saved.mimeType,
    uploadedByUserId: user.id,
    hymnId: hymnRow[0].id,
    status: "pending",
  });

  revalidatePath(`/hino/${hymnNumber}`);
  revalidatePath("/admin");
  return {
    success:
      "Partitura enviada! Um administrador vai revisar e aprovar antes de publicar.",
  };
}
