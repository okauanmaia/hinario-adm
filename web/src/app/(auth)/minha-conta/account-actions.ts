"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, emailVerificationTokens } from "@/db/schema";
import {
  hashPassword,
  randomToken,
  requireUser,
  verifyPassword,
} from "@/lib/auth";
import { validatePassword } from "@/lib/validators";
import { sendMail } from "@/lib/email";
import { env } from "@/lib/env";

export type ActionResult = { error?: string; success?: string };

const TOKEN_TTL_HOURS = 24;

export async function changePasswordAction(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  let user;
  try {
    user = await requireUser();
  } catch {
    return { error: "Sessão expirou. Entre novamente." };
  }
  const current = String(formData.get("current_password") ?? "");
  const next = String(formData.get("new_password") ?? "");

  const errPwd = validatePassword(next);
  if (errPwd) return { error: errPwd };

  const ok = await verifyPassword(current, user.passwordHash);
  if (!ok) return { error: "Senha atual incorreta." };

  const passwordHash = await hashPassword(next);
  await db.update(users).set({ passwordHash }).where(eq(users.id, user.id));
  return { success: "Senha atualizada." };
}

export async function resendVerificationAction(
  _prev: ActionResult | undefined,
  _formData: FormData,
): Promise<ActionResult> {
  let user;
  try {
    user = await requireUser();
  } catch {
    return { error: "Sessão expirou. Entre novamente." };
  }
  if (user.emailVerifiedAt) {
    return { success: "Seu e-mail já está confirmado." };
  }

  // Clean up any existing tokens for this user (best effort).
  await db
    .delete(emailVerificationTokens)
    .where(eq(emailVerificationTokens.userId, user.id));

  const token = randomToken();
  await db.insert(emailVerificationTokens).values({
    id: token,
    userId: user.id,
    expiresAt: new Date(Date.now() + TOKEN_TTL_HOURS * 3600 * 1000),
  });
  const url = `${env.appUrl}/verificar-email/${token}`;
  await sendMail({
    to: user.email,
    subject: "Confirme seu e-mail — Banco de Partituras",
    html: `<p>Olá, ${escapeHtml(user.name)}.</p>
      <p>Para confirmar seu e-mail, clique no link abaixo:</p>
      <p><a href="${url}">${url}</a></p>
      <p>O link expira em ${TOKEN_TTL_HOURS} horas.</p>`,
  });

  return { success: "Enviamos um novo e-mail de confirmação." };
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
