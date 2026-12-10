// Lekcja 10: administrator = zalogowana osoba, której e-mail jest w ADMIN_EMAILS (adresy po przecinku).
// E-mail bierzemy wyłącznie ze zweryfikowanej sesji (getSessionUser), nigdy z formularza.
import "server-only";
import type { SessionUser } from "./auth";

export const NO_ADMIN_MESSAGE = "Brak dostępu: ta część jest tylko dla administratora.";

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdmin(user: SessionUser | null): boolean {
  return isAdminEmail(user?.email);
}

/** Czy adres jest na liście ADMIN_EMAILS (lekcja 11: takiego konta nie da się zablokować z panelu). */
export function isAdminEmail(email: string | null | undefined): boolean {
  const normalized = email?.trim().toLowerCase();
  return Boolean(normalized) && adminEmails().includes(normalized!);
}
