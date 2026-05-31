"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { scores, videos, users, hymns as hymnsTable, extraHymns } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { deleteUpload } from "@/lib/storage";
import {
  notifyUploaderScoreReviewed,
  notifyUploaderVideoReviewed,
} from "@/lib/notifications";

export type AdminResult = { error?: string; success?: string };

/* ----------------------------------------------------------------- scores */

export async function approveScoreAction(scoreId: number): Promise<AdminResult> {
  const admin = await requireAdmin();

  // Fetch score + uploader + hymn info for notification
  const rows = await db
    .select({
      id: scores.id,
      title: scores.title,
      hymnId: scores.hymnId,
      uploadedByUserId: scores.uploadedByUserId,
      uploaderEmail: users.email,
      uploaderName: users.name,
      hymnNumber: hymnsTable.number,
    })
    .from(scores)
    .innerJoin(users, eq(users.id, scores.uploadedByUserId))
    .leftJoin(hymnsTable, eq(hymnsTable.id, scores.hymnId))
    .where(eq(scores.id, scoreId))
    .limit(1);

  if (!rows.length) return { error: "Partitura não encontrada." };
  const row = rows[0];

  await db
    .update(scores)
    .set({
      status: "approved",
      reviewedAt: new Date(),
      reviewedByUserId: admin.id,
      reviewNotes: null,
    })
    .where(eq(scores.id, scoreId));

  revalidatePath("/hino/[number]", "page");
  revalidatePath("/admin");

  notifyUploaderScoreReviewed({
    uploaderEmail: row.uploaderEmail,
    uploaderName: row.uploaderName,
    scoreTitle: row.title,
    hymnNumber: row.hymnNumber ?? null,
    status: "approved",
    reviewNotes: null,
  });

  return { success: "Partitura aprovada." };
}

export async function rejectScoreAction(
  scoreId: number,
  reason: string,
): Promise<AdminResult> {
  const admin = await requireAdmin();
  const trimmedReason = reason.trim().slice(0, 2000) || null;

  const rows = await db
    .select({
      title: scores.title,
      hymnId: scores.hymnId,
      uploaderEmail: users.email,
      uploaderName: users.name,
      hymnNumber: hymnsTable.number,
    })
    .from(scores)
    .innerJoin(users, eq(users.id, scores.uploadedByUserId))
    .leftJoin(hymnsTable, eq(hymnsTable.id, scores.hymnId))
    .where(eq(scores.id, scoreId))
    .limit(1);

  if (!rows.length) return { error: "Partitura não encontrada." };
  const row = rows[0];

  await db
    .update(scores)
    .set({
      status: "rejected",
      reviewedAt: new Date(),
      reviewedByUserId: admin.id,
      reviewNotes: trimmedReason,
    })
    .where(eq(scores.id, scoreId));

  revalidatePath("/admin");

  notifyUploaderScoreReviewed({
    uploaderEmail: row.uploaderEmail,
    uploaderName: row.uploaderName,
    scoreTitle: row.title,
    hymnNumber: row.hymnNumber ?? null,
    status: "rejected",
    reviewNotes: trimmedReason,
  });

  return { success: "Partitura rejeitada." };
}

export async function deleteScoreAction(scoreId: number): Promise<AdminResult> {
  await requireAdmin();
  const rows = await db.select().from(scores).where(eq(scores.id, scoreId)).limit(1);
  if (!rows.length) return { error: "Partitura não encontrada." };
  await deleteUpload(rows[0].fileName);
  await db.delete(scores).where(eq(scores.id, scoreId));
  revalidatePath("/admin");
  revalidatePath("/hino/[number]", "page");
  return { success: "Partitura removida." };
}

/* ----------------------------------------------------------------- videos */

export async function approveVideoAction(videoId: number): Promise<AdminResult> {
  const admin = await requireAdmin();

  const rows = await db
    .select({
      id: videos.id,
      title: videos.title,
      hymnId: videos.hymnId,
      adderEmail: users.email,
      adderName: users.name,
      hymnNumber: hymnsTable.number,
    })
    .from(videos)
    .innerJoin(users, eq(users.id, videos.addedByUserId))
    .leftJoin(hymnsTable, eq(hymnsTable.id, videos.hymnId))
    .where(eq(videos.id, videoId))
    .limit(1);

  if (!rows.length) return { error: "Vídeo não encontrado." };
  const row = rows[0];

  await db
    .update(videos)
    .set({
      status: "approved",
      reviewedAt: new Date(),
      reviewedByUserId: admin.id,
      reviewNotes: null,
    })
    .where(eq(videos.id, videoId));

  revalidatePath("/hino/[number]", "page");
  revalidatePath("/admin");

  notifyUploaderVideoReviewed({
    uploaderEmail: row.adderEmail,
    uploaderName: row.adderName,
    videoTitle: row.title,
    hymnNumber: row.hymnNumber ?? null,
    status: "approved",
    reviewNotes: null,
  });

  return { success: "Vídeo aprovado." };
}

export async function rejectVideoAction(
  videoId: number,
  reason: string,
): Promise<AdminResult> {
  const admin = await requireAdmin();
  const trimmedReason = reason.trim().slice(0, 2000) || null;

  const rows = await db
    .select({
      title: videos.title,
      hymnId: videos.hymnId,
      adderEmail: users.email,
      adderName: users.name,
      hymnNumber: hymnsTable.number,
    })
    .from(videos)
    .innerJoin(users, eq(users.id, videos.addedByUserId))
    .leftJoin(hymnsTable, eq(hymnsTable.id, videos.hymnId))
    .where(eq(videos.id, videoId))
    .limit(1);

  if (!rows.length) return { error: "Vídeo não encontrado." };
  const row = rows[0];

  await db
    .update(videos)
    .set({
      status: "rejected",
      reviewedAt: new Date(),
      reviewedByUserId: admin.id,
      reviewNotes: trimmedReason,
    })
    .where(eq(videos.id, videoId));

  revalidatePath("/admin");

  notifyUploaderVideoReviewed({
    uploaderEmail: row.adderEmail,
    uploaderName: row.adderName,
    videoTitle: row.title,
    hymnNumber: row.hymnNumber ?? null,
    status: "rejected",
    reviewNotes: trimmedReason,
  });

  return { success: "Vídeo rejeitado." };
}

export async function deleteVideoAction(videoId: number): Promise<AdminResult> {
  await requireAdmin();
  await db.delete(videos).where(eq(videos.id, videoId));
  revalidatePath("/admin");
  revalidatePath("/hino/[number]", "page");
  return { success: "Vídeo removido." };
}

/* --------------------------------------------------------- extra hymns */

export async function approveExtraHymnAction(hymnId: number): Promise<AdminResult> {
  const admin = await requireAdmin();
  const rows = await db.select().from(extraHymns).where(eq(extraHymns.id, hymnId)).limit(1);
  if (!rows.length) return { error: "Hino não encontrado." };

  await db
    .update(extraHymns)
    .set({ status: "approved" })
    .where(eq(extraHymns.id, hymnId));

  revalidatePath("/hinos");
  revalidatePath("/admin");
  return { success: "Hino aprovado." };
}

export async function rejectExtraHymnAction(hymnId: number): Promise<AdminResult> {
  await requireAdmin();
  const rows = await db.select().from(extraHymns).where(eq(extraHymns.id, hymnId)).limit(1);
  if (!rows.length) return { error: "Hino não encontrado." };

  await db
    .update(extraHymns)
    .set({ status: "rejected" })
    .where(eq(extraHymns.id, hymnId));

  revalidatePath("/admin");
  return { success: "Hino rejeitado." };
}
