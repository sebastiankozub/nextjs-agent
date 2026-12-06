// Lekcja 10, W2: wspólny limit wywołań modelu / płatnych usług – RATE_LIMIT_PER_HOUR (domyślnie 50) na osobę.
// Licznik = tabela api_usage (RLS bez polityk) → tylko klucz secret, i tylko PO sprawdzeniu logowania.
// Każde przyjęte wywołanie = jeden wiersz, także gdy potem odrzuci je walidacja (próba ataku zużywa limit).
// Gdy licznika nie da się odczytać – odmawiamy (nie przepuszczamy bez limitu).
import "server-only";
import type { SessionUser } from "../auth";
import { getSupabase } from "../supabase";

const WINDOW_MS = 60 * 60 * 1000;
const DEFAULT_PER_HOUR = 50;

export type LimitResult = { ok: true; usageId: number } | { ok: false; status: 429 | 503; message: string; retryAfterS?: number };

export function hourlyLimit(env: Record<string, string | undefined> = process.env): number {
  const n = Number(env.RATE_LIMIT_PER_HOUR?.trim());
  return Number.isInteger(n) && n > 0 ? n : DEFAULT_PER_HOUR;
}

const UNAVAILABLE: LimitResult = {
  ok: false,
  status: 503,
  message: "Nie mogę teraz sprawdzić limitu użycia, więc nie uruchamiam agenta. Spróbuj za chwilę.",
};

/** Polski komunikat o przekroczeniu limitu godzinowego. */
export function hourlyLimitMessage(limit: number, minutes: number): string {
  const m = Math.max(1, minutes);
  return `Wykorzystano limit ${limit} wywołań na godzinę. Spróbuj ponownie za ${m} min.`;
}

/**
 * Sprawdza limit i – gdy jest miejsce – zapisuje wywołanie. Wołać zaraz po sprawdzeniu sesji, przed walidacją i modelem.
 * endpoint: skąd przyszło wywołanie (np. "api/agent:chat").
 */
export async function checkRateLimit(user: SessionUser, endpoint: string): Promise<LimitResult> {
  const db = getSupabase();
  if (!db) return UNAVAILABLE;
  const limit = hourlyLimit();
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  try {
    const { count, error } = await db
      .from("api_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", since);
    if (error || count === null) {
      console.error("[limit api_usage odczyt]", error);
      return UNAVAILABLE;
    }
    if (count >= limit) {
      const { data: oldest } = await db
        .from("api_usage")
        .select("created_at")
        .eq("user_id", user.id)
        .gte("created_at", since)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      const freeAt = oldest ? new Date(String(oldest.created_at)).getTime() + WINDOW_MS : Date.now() + WINDOW_MS;
      const minutes = Math.ceil((freeAt - Date.now()) / 60_000);
      return { ok: false, status: 429, message: hourlyLimitMessage(limit, minutes), retryAfterS: Math.max(60, minutes * 60) };
    }
    const { data, error: insertError } = await db
      .from("api_usage")
      .insert({ user_id: user.id, user_email: user.email, endpoint })
      .select("id")
      .single();
    if (insertError || !data) {
      console.error("[limit api_usage zapis]", insertError);
      return UNAVAILABLE;
    }
    return { ok: true, usageId: data.id as number };
  } catch (error) {
    console.error("[limit api_usage]", error);
    return UNAVAILABLE;
  }
}

/** Odpowiedź JSON dla odmowy (message – większość formularzy, error – baza wiedzy, obraz). */
export function limitJson(result: Extract<LimitResult, { ok: false }>): Response {
  return Response.json(
    { ok: false, kind: "limit", message: result.message, error: result.message },
    { status: result.status, headers: result.retryAfterS ? { "Retry-After": String(result.retryAfterS) } : {} },
  );
}

/** Odpowiedź tekstowa (czat: useChat pokazuje treść odpowiedzi jako błąd pod wiadomością). */
export function limitText(result: Extract<LimitResult, { ok: false }>): Response {
  return new Response(result.message, {
    status: result.status,
    headers: { "content-type": "text/plain; charset=utf-8", ...(result.retryAfterS ? { "Retry-After": String(result.retryAfterS) } : {}) },
  });
}
