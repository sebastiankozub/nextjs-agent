// Kto jest zalogowany (lekcja 7 – konta Supabase zamiast wspólnego hasła).
// Tożsamość ustala WYŁĄCZNIE serwer ze zweryfikowanej sesji: getClaims() sprawdza podpis tokenu z ciasteczka.
// Nigdy nie bierzemy identyfikatora użytkownika z formularza, adresu strony ani od modelu.
import "server-only";
import { createSupabaseServerClient } from "./supabase/supabase-server";

export type SessionUser = {
  id: string;
  email: string | null;
  /** Imię i nazwisko z konta Google (user_metadata) – przy koncie e-mail zwykle brak. */
  name: string | null;
  /** Adres zdjęcia profilowego z konta Google (tylko https) – przy koncie e-mail brak. */
  avatarUrl: string | null;
};

// Pola user_metadata, które ustawia Supabase po logowaniu przez Google.
// Kolejność = pierwszeństwo. Nazwy sprawdzone w rzeczywistych danych użytkownika (lekcja 7, W3).
const NAME_FIELDS = ["full_name", "name"] as const;
const AVATAR_FIELDS = ["avatar_url", "picture"] as const;

/** Imię i nazwisko z user_metadata konta Google (null przy koncie e-mail). */
export function googleFullName(meta: Record<string, unknown> | null | undefined): string | null {
  return firstText(meta ?? {}, NAME_FIELDS, 80);
}

/** Samo imię (pierwsze słowo) – do profilu i powitania „Dzień dobry, Sebastian!”. */
export function firstName(fullName: string | null): string | null {
  return fullName?.trim().split(/\s+/)[0] || null;
}

function firstText(meta: Record<string, unknown>, fields: readonly string[], max: number): string | null {
  for (const field of fields) {
    const value = meta[field];
    if (typeof value === "string" && value.trim()) return value.trim().slice(0, max);
  }
  return null;
}

/** Tylko adres https – nic innego nie trafi do atrybutu src. */
function safeAvatar(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Zalogowana osoba albo null (brak sesji, sesja nieważna, brak konfiguracji). */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (error || typeof sub !== "string" || sub === "") return null;
  const email = data?.claims?.email;
  const meta = (data?.claims?.user_metadata ?? {}) as Record<string, unknown>;
  return {
    id: sub,
    email: typeof email === "string" ? email : null,
    name: firstText(meta, NAME_FIELDS, 80),
    avatarUrl: safeAvatar(firstText(meta, AVATAR_FIELDS, 1000)),
  };
}

/** Wspólny komunikat dla odpowiedzi 401. */
export const NO_SESSION_MESSAGE = "Brak dostępu: nie jesteś zalogowany albo sesja wygasła. Odśwież stronę i zaloguj się.";
