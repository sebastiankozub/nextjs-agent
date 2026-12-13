// Lekcja 10, W3: zdarzenia bezpieczeństwa (tabela security_events, RLS bez polityk → tylko klucz secret).
// Zapisujemy RODZAJ blokady i krótki powód – nigdy treści rozmowy ani odrzuconej wiadomości.
// Przekroczenia limitów: najwyżej raz na 10 minut dla jednej osoby i jednego rodzaju limitu.
import "server-only";
import type { SessionUser } from "../auth";
import { getSupabase } from "../supabase/supabase";

export const SECURITY_KINDS = {
  input: "odrzucone wejście",
  document: "odrzucony dokument",
  output: "zatrzymana odpowiedź",
  hourly: "limit godzinowy",
  daily: "limit dzienny",
  admin: "brak dostępu",
  // Lekcja 11, W2: panel /admin/users – kto (user_email zdarzenia = administrator), kogo (powód) i kiedy (created_at).
  ban: "blokada konta",
  unban: "odblokowanie konta",
  // Zablokowane konto próbowało użyć modelu (sprawdzane w checkRateLimit).
  banned: "zablokowane konto",
} as const;
export type SecurityKind = (typeof SECURITY_KINDS)[keyof typeof SECURITY_KINDS];

const THROTTLE_MS = 10 * 60 * 1000;
const THROTTLED: SecurityKind[] = [SECURITY_KINDS.hourly, SECURITY_KINDS.daily, SECURITY_KINDS.banned];

/** Zapisuje zdarzenie. Nie rzuca błędów – log nie może zablokować aplikacji. */
export async function logSecurityEvent(user: SessionUser | null, kind: SecurityKind, reason: string): Promise<void> {
  const db = getSupabase();
  if (!db) return;
  try {
    if (user && THROTTLED.includes(kind)) {
      const since = new Date(Date.now() - THROTTLE_MS).toISOString();
      const { count, error } = await db
        .from("security_events")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("kind", kind)
        .gte("created_at", since);
      if (!error && (count ?? 0) > 0) return;
    }
    const { error } = await db
      .from("security_events")
      .insert({ user_id: user?.id ?? null, user_email: user?.email ?? null, kind, reason: reason.slice(0, 200) });
    if (error) console.error("[security_events zapis]", error);
  } catch (error) {
    console.error("[security_events]", error);
  }
}
