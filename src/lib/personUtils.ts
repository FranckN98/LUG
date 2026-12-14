/** Clean-up and checks for names and email addresses typed into public forms. */

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

export function isValidEmail(email: string): boolean {
  return email.length <= 254 && EMAIL_RE.test(email);
}

// Construit via RegExp : le tsconfig du projet vise une cible < ES2015, qui refuse le drapeau /u en littéral.
const NAME_RE = new RegExp("^[\\p{L}\\p{M}][\\p{L}\\p{M}\\s'’.-]*$", 'u');

/** Retourne le nom nettoyé, ou null s'il est invalide. */
export function cleanPersonName(raw: string): string | null {
  const v = raw.replace(/\s+/g, ' ').trim();
  if (v.length < 1 || v.length > 60) return null;
  return NAME_RE.test(v) ? v : null;
}
