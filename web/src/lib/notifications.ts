/**
 * Email notification helpers for score and video events.
 * All sends are fire-and-forget — errors are logged but not propagated.
 */
import "server-only";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { sendMail } from "@/lib/email";
import { env } from "@/lib/env";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Fetch all admin email addresses from the DB. */
async function getAdminEmails(): Promise<string[]> {
  const admins = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.role, "admin"));
  return admins.map((a) => a.email);
}

/* ----------------------------------------------------------------- scores */

export async function notifyAdminsNewScore(opts: {
  uploaderName: string;
  hymnNumber: number | null;
  hymnTitle: string | null;
  scoreTitle: string;
  arrangementType: string;
}) {
  try {
    const emails = await getAdminEmails();
    if (!emails.length) return;
    const hymnLabel =
      opts.hymnNumber != null
        ? `Hino ${String(opts.hymnNumber).padStart(3, "0")} — ${opts.hymnTitle}`
        : "Hino extra";
    const adminUrl = `${env.appUrl}/admin`;
    await sendMail({
      to: emails.join(", "),
      subject: `Nova partitura aguardando aprovação — ${opts.scoreTitle}`,
      html: `<p>Olá!</p>
<p><strong>${escapeHtml(opts.uploaderName)}</strong> enviou uma nova partitura:</p>
<ul>
  <li><strong>Hino:</strong> ${escapeHtml(hymnLabel)}</li>
  <li><strong>Título:</strong> ${escapeHtml(opts.scoreTitle)}</li>
  <li><strong>Tipo:</strong> ${escapeHtml(opts.arrangementType)}</li>
</ul>
<p><a href="${adminUrl}">Acessar fila de aprovação →</a></p>`,
    });
  } catch (err) {
    console.error("[notify] notifyAdminsNewScore failed:", err);
  }
}

export async function notifyUploaderScoreReviewed(opts: {
  uploaderEmail: string;
  uploaderName: string;
  scoreTitle: string;
  hymnNumber: number | null;
  status: "approved" | "rejected";
  reviewNotes: string | null;
}) {
  try {
    const hymnLabel =
      opts.hymnNumber != null
        ? `Hino ${String(opts.hymnNumber).padStart(3, "0")}`
        : "Hino extra";
    if (opts.status === "approved") {
      const hymnUrl =
        opts.hymnNumber != null
          ? `${env.appUrl}/hino/${opts.hymnNumber}`
          : env.appUrl;
      await sendMail({
        to: opts.uploaderEmail,
        subject: `Partitura aprovada — ${opts.scoreTitle}`,
        html: `<p>Olá, ${escapeHtml(opts.uploaderName)}!</p>
<p>Sua partitura <strong>${escapeHtml(opts.scoreTitle)}</strong> (${escapeHtml(hymnLabel)}) foi <strong>aprovada</strong> e já está disponível no Banco de Partituras.</p>
<p><a href="${hymnUrl}">Ver no Banco de Partituras →</a></p>
<p>Obrigado por contribuir!</p>`,
      });
    } else {
      await sendMail({
        to: opts.uploaderEmail,
        subject: `Partitura não aprovada — ${opts.scoreTitle}`,
        html: `<p>Olá, ${escapeHtml(opts.uploaderName)}.</p>
<p>Sua partitura <strong>${escapeHtml(opts.scoreTitle)}</strong> (${escapeHtml(hymnLabel)}) não foi aprovada.</p>
${opts.reviewNotes ? `<p><strong>Motivo:</strong> ${escapeHtml(opts.reviewNotes)}</p>` : ""}
<p>Se tiver dúvidas, entre em contato com a equipe de administração.</p>`,
      });
    }
  } catch (err) {
    console.error("[notify] notifyUploaderScoreReviewed failed:", err);
  }
}

/* ----------------------------------------------------------------- videos */

export async function notifyAdminsNewVideo(opts: {
  uploaderName: string;
  hymnNumber: number | null;
  hymnTitle: string | null;
  videoTitle: string;
  youtubeUrl: string;
}) {
  try {
    const emails = await getAdminEmails();
    if (!emails.length) return;
    const hymnLabel =
      opts.hymnNumber != null
        ? `Hino ${String(opts.hymnNumber).padStart(3, "0")} — ${opts.hymnTitle}`
        : "Hino extra";
    const adminUrl = `${env.appUrl}/admin`;
    await sendMail({
      to: emails.join(", "),
      subject: `Novo vídeo aguardando aprovação — ${opts.videoTitle}`,
      html: `<p>Olá!</p>
<p><strong>${escapeHtml(opts.uploaderName)}</strong> indicou um novo vídeo do YouTube:</p>
<ul>
  <li><strong>Hino:</strong> ${escapeHtml(hymnLabel)}</li>
  <li><strong>Título:</strong> ${escapeHtml(opts.videoTitle)}</li>
  <li><strong>Link:</strong> <a href="${opts.youtubeUrl}">${escapeHtml(opts.youtubeUrl)}</a></li>
</ul>
<p><a href="${adminUrl}">Acessar fila de aprovação →</a></p>`,
    });
  } catch (err) {
    console.error("[notify] notifyAdminsNewVideo failed:", err);
  }
}

export async function notifyUploaderVideoReviewed(opts: {
  uploaderEmail: string;
  uploaderName: string;
  videoTitle: string;
  hymnNumber: number | null;
  status: "approved" | "rejected";
  reviewNotes: string | null;
}) {
  try {
    const hymnLabel =
      opts.hymnNumber != null
        ? `Hino ${String(opts.hymnNumber).padStart(3, "0")}`
        : "Hino extra";
    if (opts.status === "approved") {
      const hymnUrl =
        opts.hymnNumber != null
          ? `${env.appUrl}/hino/${opts.hymnNumber}`
          : env.appUrl;
      await sendMail({
        to: opts.uploaderEmail,
        subject: `Vídeo aprovado — ${opts.videoTitle}`,
        html: `<p>Olá, ${escapeHtml(opts.uploaderName)}!</p>
<p>O vídeo <strong>${escapeHtml(opts.videoTitle)}</strong> (${escapeHtml(hymnLabel)}) que você indicou foi <strong>aprovado</strong> e já está disponível no Banco de Partituras.</p>
<p><a href="${hymnUrl}">Ver no Banco de Partituras →</a></p>
<p>Obrigado por contribuir!</p>`,
      });
    } else {
      await sendMail({
        to: opts.uploaderEmail,
        subject: `Vídeo não aprovado — ${opts.videoTitle}`,
        html: `<p>Olá, ${escapeHtml(opts.uploaderName)}.</p>
<p>O vídeo <strong>${escapeHtml(opts.videoTitle)}</strong> (${escapeHtml(hymnLabel)}) que você indicou não foi aprovado.</p>
${opts.reviewNotes ? `<p><strong>Motivo:</strong> ${escapeHtml(opts.reviewNotes)}</p>` : ""}
<p>Se tiver dúvidas, entre em contato com a equipe de administração.</p>`,
      });
    }
  } catch (err) {
    console.error("[notify] notifyUploaderVideoReviewed failed:", err);
  }
}
