/**
 * Environment configuration with safe defaults for dev.
 *
 * For PRODUCTION, set in your VPS environment:
 *   SESSION_SECRET   random 32+ char string (REQUIRED — falls back to a
 *                    well-known dev value otherwise, which is insecure)
 *   ADMIN_EMAIL      the first user with this email becomes admin
 *   APP_URL          e.g. https://hinario.example.org
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM
 *
 * Missing values fall back to defaults so the build never blocks; auth
 * code logs a loud warning if SESSION_SECRET is still the default at
 * runtime in production.
 */

const isProd = process.env.NODE_ENV === "production";

const DEFAULT_SESSION_SECRET =
  "dev-only-session-secret-change-me-in-production";

export const env = {
  isProd,

  sessionSecret: process.env.SESSION_SECRET || DEFAULT_SESSION_SECRET,
  sessionSecretIsDefault:
    !process.env.SESSION_SECRET ||
    process.env.SESSION_SECRET === DEFAULT_SESSION_SECRET,

  adminEmail: process.env.ADMIN_EMAIL || "admin@local.test",
  appUrl: process.env.APP_URL || "http://localhost:3000",

  smtp: {
    host: process.env.SMTP_HOST ?? "",
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER ?? "",
    pass: process.env.SMTP_PASS ?? "",
    from: process.env.SMTP_FROM ?? "Hinário <no-reply@localhost>",
    enabled: !!process.env.SMTP_HOST,
  },

  uploadsDir:
    process.env.UPLOADS_DIR ??
    (isProd ? "/var/lib/hinario/uploads" : "./data/uploads"),
};

let warned = false;
export function warnIfDefaultsInProd(): void {
  if (warned || !env.isProd) return;
  warned = true;
  if (env.sessionSecretIsDefault) {
    console.warn(
      "[env] SESSION_SECRET is using the default dev value. " +
        "Set SESSION_SECRET in production to a strong random string.",
    );
  }
  if (!env.smtp.enabled) {
    console.warn(
      "[env] SMTP not configured. Email verification and password reset " +
        "messages will be written to stdout instead of being delivered.",
    );
  }
}
