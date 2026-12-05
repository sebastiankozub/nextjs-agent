// Kto jest zalogowany (lekcja 7 – konta Supabase zamiast wspólnego hasła).
// Tożsamość ustala WYŁĄCZNIE serwer ze zweryfikowanej sesji: getClaims() sprawdza podpis tokenu z ciasteczka.
// Nigdy nie bierzemy identyfikatora użytkownika z formularza, adresu strony ani od modelu.
import "server-only";
import { createSupabaseServerClient } from "./supabase-server";

export type SessionUser = { id: string; email: string | null };

/** Zalogowana osoba albo null (brak sesji, sesja nieważna, brak konfiguracji). */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (error || typeof sub !== "string" || sub === "") return null;
  const email = data?.claims?.email;
  return { id: sub, email: typeof email === "string" ? email : null };
}

/** Wspólny komunikat dla odpowiedzi 401. */
export const NO_SESSION_MESSAGE = "Brak dostępu: nie jesteś zalogowany albo sesja wygasła. Odśwież stronę i zaloguj się.";
