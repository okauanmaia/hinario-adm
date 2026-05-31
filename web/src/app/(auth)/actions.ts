"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  users,
  emailVerificationTokens,
  passwordResetTokens,
} from "@/db/schema";
import {
  createSession,
  destroySession,
  hashPassword,
  randomToken,
  revokeAllUserSessions,
  verifyPassword,
} from "@/lib/auth";
import {
  normalizeEmail,
  validateEmail,
  validateName,
  validatePassword,
} from "@/lib/validators";
import { sendMail } from "@/lib/email";
import { env } from "@/lib/env";

const TOKEN_TTL_HOURS = 24;

// Dummy hash used to prevent timing-based email enumeration on login.
const DUMMY_HASH =
  "$2b$10$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZ012";

export type ActionResult = { error?: string; success?: string };

/* ----------------------------------------------------------------- register */

export async function registerAction(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const name = String(formData.get("name") ?? "");
  const emailRaw = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const errEmail = validateEmail(emailRaw);
  if (errEmail) return { error: errEmail };
  const errName = validateName(name);
  if (errName) return { error: errName };
  const errPwd = validatePassword(password);
  if (errPwd) return { error: errPwd };

  const email = normalizeEmail(emailRaw);
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing.length) return { error: "Já existe uma conta com este e-mail." };

  const passwordHash = await hashPassword(password);
  const role = email === normalizeEmail(env.adminEmail) ? "admin" : "musico";
  const inserted = await db
    .insert(users)
    .values({ email, name: name.trim(), passwordHash, role })
    .returning({ id: users.id });
  const userId = inserted[0].id;

  // Email verification token
  const token = randomToken();
  await db.insert(emailVerificationTokens).values({
    id: token,
    userId,
    expiresAt: new Date(Date.now() + TOKEN_TTL_HOURS * 3600 * 1000),
  });
  const verifyUrl = `${env.appUrl}/verificar-email/${token}`;
  // Fire-and-forget: don't block the redirect on SMTP latency.
  sendMail({
    to: email,
    subject: "Confirme seu e-mail — Banco de Partituras",
    html: `<p>Olá, ${escapeHtml(name)}.</p>
      <p>Para confirmar seu cadastro no Banco de Partituras, clique no link abaixo:</p>
      <p><a href="${verifyUrl}">${verifyUrl}</a></p>
      <p>O link expira em ${TOKEN_TTL_HOURS} horas. Se não foi você, ignore.</p>`,
  }).catch((err) => console.error("[email] verification send failed:", err));

  await createSession(userId);
  redirect("/?bem-vindo=1");
}

/* -------------------------------------------------------------------- login */

export async function loginAction(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const emailRaw = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  if (validateEmail(emailRaw) || !password) {
    return { error: "E-mail ou senha inválidos." };
  }
  const email = normalizeEmail(emailRaw);
  const row = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  // Always run bcrypt to prevent timing-based email enumeration.
  const hash = row[0]?.passwordHash ?? DUMMY_HASH;
  const ok = await verifyPassword(password, hash);

  if (!row.length || !ok) return { error: "E-mail ou senha inválidos." };

  await createSession(row[0].id);
  redirect("/");
}

/* ------------------------------------------------------------------- logout */

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}

/* ---------------------------------------------------------- password reset */

export async function requestPasswordResetAction(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const emailRaw = String(formData.get("email") ?? "");
  const err = validateEmail(emailRaw);
  if (err) return { error: err };
  const email = normalizeEmail(emailRaw);

  const row = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  // Always return success to not leak existence of the account.
  if (row.length) {
    const token = randomToken();
    await db.insert(passwordResetTokens).values({
      id: token,
      userId: row[0].id,
      expiresAt: new Date(Date.now() + TOKEN_TTL_HOURS * 3600 * 1000),
    });
    const url = `${env.appUrl}/redefinir-senha/${token}`;
    // Fire-and-forget: return the success response immediately.
    sendMail({
      to: email,
      subject: "Redefinir senha — Banco de Partituras",
      html: `<p>Olá, ${escapeHtml(row[0].name)}.</p>
        <p>Recebemos um pedido para redefinir sua senha. Acesse:</p>
        <p><a href="${url}">${url}</a></p>
        <p>O link expira em ${TOKEN_TTL_HOURS} horas. Se não foi você, ignore.</p>`,
    }).catch((err) => console.error("[email] password reset send failed:", err));
  }

  return {
    success:
      "Se existe uma conta com esse e-mail, enviamos instruções para redefinir a senha.",
  };
}

export async function applyPasswordResetAction(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const errPwd = validatePassword(password);
  if (errPwd) return { error: errPwd };
  if (!token) return { error: "Link inválido." };

  const row = await db
    .select()
    .from(passwordResetTokens)
    .where(eq(passwordResetTokens.id, token))
    .limit(1);
  if (!row.length) return { error: "Link inválido ou já usado." };
  const tk = row[0];
  if (tk.expiresAt < new Date()) {
    await db
      .delete(passwordResetTokens)
      .where(eq(passwordResetTokens.id, token));
    return { error: "Link expirado. Solicite um novo." };
  }

  const passwordHash = await hashPassword(password);
  await db
    .update(users)
    .set({ passwordHash })
    .where(eq(users.id, tk.userId));
  await db
    .delete(passwordResetTokens)
    .where(eq(passwordResetTokens.id, token));

  // Revoke all existing sessions — the password was compromised.
  await revokeAllUserSessions(tk.userId);

  await createSession(tk.userId);
  redirect("/?senha-redefinida=1");
}

/* ----------------------------------------------------------- email verify */

export async function verifyEmailAction(
  token: string,
): Promise<"ok" | "invalid" | "expired"> {
  if (!token) return "invalid";
  const row = await db
    .select()
    .from(emailVerificationTokens)
    .where(eq(emailVerificationTokens.id, token))
    .limit(1);
  if (!row.length) return "invalid";
  const tk = row[0];
  if (tk.expiresAt < new Date()) {
    await db
      .delete(emailVerificationTokens)
      .where(eq(emailVerificationTokens.id, token));
    return "expired";
  }
  await db
    .update(users)
    .set({ emailVerifiedAt: new Date() })
    .where(eq(users.id, tk.userId));
  await db
    .delete(emailVerificationTokens)
    .where(eq(emailVerificationTokens.id, token));
  return "ok";
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
