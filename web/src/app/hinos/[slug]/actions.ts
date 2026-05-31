"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { extraHymns, scores, videos } from "@/db/schema";
import { requireUser, requireAdmin } from "@/lib/auth";
import { saveUpload } from "@/lib/storage";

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

function parseYoutubeId(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");
    if (host === "youtu.be") {
      const id = u.pathname.slice(1).split("/")[0];
      return id.length === 11 ? id : null;
    }
    if (host === "youtube.com") {
      for (const prefix of ["/embed/", "/shorts/", "/live/"]) {
        if (u.pathname.startsWith(prefix)) {
          const id = u.pathname.slice(prefix.length).split("/")[0] ?? "";
          return id.length === 11 ? id : null;
        }
      }
      const v = u.searchParams.get("v");
      return v && v.length === 11 ? v : null;
    }
  } catch {
    // invalid URL
  }
  return null;
}

/* -------------------------------------------------- hide / unhide (admin) */

export async function setExtraHymnHiddenAction(
  extraHymnId: number,
  hidden: boolean,
): Promise<{ error?: string; success?: string }> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Apenas administradores podem ocultar hinos." };
  }

  const res = await db
    .update(extraHymns)
    .set({ hidden })
    .where(eq(extraHymns.id, extraHymnId))
    .returning({ slug: extraHymns.slug });
  if (!res.length) return { error: "Hino não encontrado." };

  revalidatePath(`/hinos/${res[0].slug}`);
  revalidatePath("/hinos");
  return { success: hidden ? "Hino ocultado." : "Hino reexibido." };
}

/* -------------------------------------------------- score upload */

export async function uploadExtraScoreAction(
  extraHymnId: number,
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

  if (!title || title.length > 200) return { error: "Informe um título (até 200 caracteres)." };
  if (!ALLOWED_ARRANGEMENTS.has(arrangementType)) return { error: "Selecione o tipo de arranjo." };
  if (keySignature && !ALLOWED_KEY_SIGNATURES.has(keySignature)) return { error: "Tom inválido." };
  if (notes && notes.length > 2000) return { error: "Observações muito longas (máx. 2000 caracteres)." };
  if (accept !== "on") return { error: "Você precisa aceitar a declaração de autoria." };
  if (!(file instanceof File)) return { error: "Anexe o arquivo da partitura." };

  const hymnRow = await db
    .select({ id: extraHymns.id })
    .from(extraHymns)
    .where(eq(extraHymns.id, extraHymnId))
    .limit(1);
  if (!hymnRow.length) return { error: "Hino não encontrado." };

  let saved;
  try {
    saved = await saveUpload(file);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Falha ao salvar arquivo." };
  }

  const isAdmin = user.role === "admin";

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
    extraHymnId,
    status: isAdmin ? "approved" : "pending",
    reviewedByUserId: isAdmin ? user.id : null,
    reviewedAt: isAdmin ? new Date() : null,
  });

  revalidatePath("/hinos/[slug]", "page");
  revalidatePath("/admin");

  return {
    success: isAdmin
      ? "Partitura publicada com sucesso!"
      : "Partitura enviada! Um administrador vai revisar e aprovar antes de publicar.",
  };
}

/* -------------------------------------------------- video submit */

export async function submitExtraVideoAction(
  extraHymnId: number,
  _prev: UploadResult | undefined,
  formData: FormData,
): Promise<UploadResult> {
  let user;
  try {
    user = await requireUser();
  } catch {
    return { error: "Você precisa estar logado para indicar vídeos." };
  }
  if (!user.emailVerifiedAt) {
    return { error: "Confirme seu e-mail antes de indicar vídeos." };
  }
  if (user.status === "suspenso") {
    return { error: "Sua conta está suspensa." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const youtubeUrl = String(formData.get("youtube_url") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!title || title.length > 200) return { error: "Informe um título (até 200 caracteres)." };
  if (notes && notes.length > 1000) return { error: "Observações muito longas (máx. 1000 caracteres)." };

  const videoId = parseYoutubeId(youtubeUrl);
  if (!videoId) {
    return {
      error: "URL inválida. Use um link do YouTube como https://youtube.com/watch?v=... ou https://youtu.be/...",
    };
  }

  const hymnRow = await db
    .select({ id: extraHymns.id })
    .from(extraHymns)
    .where(eq(extraHymns.id, extraHymnId))
    .limit(1);
  if (!hymnRow.length) return { error: "Hino não encontrado." };

  const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const isAdmin = user.role === "admin";

  await db.insert(videos).values({
    title,
    youtubeUrl: canonicalUrl,
    notes,
    addedByUserId: user.id,
    extraHymnId,
    status: isAdmin ? "approved" : "pending",
    reviewedByUserId: isAdmin ? user.id : null,
    reviewedAt: isAdmin ? new Date() : null,
  });

  revalidatePath("/hinos/[slug]", "page");
  revalidatePath("/admin");

  return {
    success: isAdmin
      ? "Vídeo publicado com sucesso!"
      : "Vídeo indicado! Um administrador vai revisar antes de publicar.",
  };
}
