import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "@/lib/env";

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (cachedTransporter) return cachedTransporter;

  if (env.smtp.enabled) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth:
        env.smtp.user || env.smtp.pass
          ? { user: env.smtp.user, pass: env.smtp.pass }
          : undefined,
    });
  } else {
    // Dev / no-SMTP fallback: write the message to stdout instead of sending.
    cachedTransporter = nodemailer.createTransport({
      streamTransport: true,
      newline: "unix",
      buffer: true,
    });
  }
  return cachedTransporter;
}

export type Mail = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export async function sendMail(mail: Mail): Promise<void> {
  const transporter = getTransporter();
  const info = await transporter.sendMail({
    from: env.smtp.from,
    to: mail.to,
    subject: mail.subject,
    html: mail.html,
    text: mail.text ?? stripHtml(mail.html),
  });

  if (!env.smtp.enabled) {
    console.log(
      `\n[email:dev] --- ${mail.subject} → ${mail.to} ---\n` +
        (info.message?.toString?.() ?? "") +
        `\n--- end ---\n`,
    );
  }
}

function stripHtml(s: string): string {
  return s
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+\n/g, "\n")
    .trim();
}
