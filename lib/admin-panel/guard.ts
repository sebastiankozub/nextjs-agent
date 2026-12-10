// Lekcja 11, W2: wspólne sprawdzenie dostępu do stron panelu. Kolejność: sesja → ADMIN_EMAILS → dopiero dane.
// Rolę ustala serwer z e-maila zweryfikowanej sesji (isAdmin) – nigdy z formularza ani adresu strony.
import "server-only";
import { redirect } from "next/navigation";
import { isAdmin } from "../admin";
import { getSessionUser, type SessionUser } from "../auth";
import { logSecurityEvent, SECURITY_KINDS } from "../security/events";

/**
 * Dla stron /admin/*: bez sesji → /login (z powrotem na tę stronę); konto spoza listy → admin: false
 * i wpis „brak dostępu” w security_events. Strona przy admin: false NIE czyta żadnych danych.
 */
export async function getAdminContext(path: string): Promise<{ user: SessionUser; admin: boolean }> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?powrot=${encodeURIComponent(path)}`);
  const admin = isAdmin(user);
  if (!admin) await logSecurityEvent(user, SECURITY_KINDS.admin, `strona ${path}`);
  return { user, admin };
}
