// Lightweight validators. Returns a friendly Portuguese error or null.

export function validateEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return "E-mail inválido.";
  const e = raw.trim().toLowerCase();
  if (e.length === 0) return "Informe o e-mail.";
  if (e.length > 200) return "E-mail muito longo.";
  // Conservative pattern, good enough.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return "E-mail inválido.";
  return null;
}

export function validatePassword(raw: unknown): string | null {
  if (typeof raw !== "string") return "Senha inválida.";
  if (raw.length < 8) return "A senha precisa ter ao menos 8 caracteres.";
  if (raw.length > 200) return "Senha muito longa.";
  return null;
}

export function validateName(raw: unknown): string | null {
  if (typeof raw !== "string") return "Nome inválido.";
  const n = raw.trim();
  if (n.length < 2) return "Informe seu nome.";
  if (n.length > 120) return "Nome muito longo.";
  return null;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}
