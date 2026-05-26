"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { scores } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { deleteUpload } from "@/lib/storage";

export type AdminResult = { error?: string; success?: string };

export async function approveScoreAction(scoreId: number): Promise<AdminResult> {
  const admin = await requireAdmin();
  const updated = await db
    .update(scores)
    .set({
      status: "approved",
      reviewedAt: new Date(),
      reviewedByUserId: admin.id,
      reviewNotes: null,
    })
    .where(eq(scores.id, scoreId))
    .returning({ hymnId: scores.hymnId });
  if (updated.length && updated[0].hymnId) {
    revalidatePath("/hino/[number]", "page");
  }
  revalidatePath("/admin");
  return { success: "Partitura aprovada." };
}

export async function rejectScoreAction(
  scoreId: number,
  reason: string,
): Promise<AdminResult> {
  const admin = await requireAdmin();
  await db
    .update(scores)
    .set({
      status: "rejected",
      reviewedAt: new Date(),
      reviewedByUserId: admin.id,
      reviewNotes: reason.trim().slice(0, 2000) || null,
    })
    .where(eq(scores.id, scoreId));
  revalidatePath("/admin");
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
