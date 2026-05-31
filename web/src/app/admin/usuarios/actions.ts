"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export type UserAdminResult = { error?: string; success?: string };

export async function updateUserRoleAction(
  targetUserId: number,
  role: "musico" | "admin",
): Promise<UserAdminResult> {
  const admin = await requireAdmin();
  if (admin.id === targetUserId) {
    return { error: "Você não pode alterar seu próprio papel." };
  }
  await db
    .update(users)
    .set({ role })
    .where(eq(users.id, targetUserId));
  revalidatePath("/admin/usuarios");
  return { success: `Papel alterado para ${role}.` };
}

export async function updateUserStatusAction(
  targetUserId: number,
  status: "ativo" | "suspenso",
): Promise<UserAdminResult> {
  const admin = await requireAdmin();
  if (admin.id === targetUserId) {
    return { error: "Você não pode suspender sua própria conta." };
  }
  await db
    .update(users)
    .set({ status })
    .where(eq(users.id, targetUserId));
  revalidatePath("/admin/usuarios");
  return {
    success:
      status === "suspenso"
        ? "Usuário suspenso. Ele não poderá enviar conteúdo."
        : "Usuário reativado.",
  };
}
