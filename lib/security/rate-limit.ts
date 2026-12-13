// Lekcja 10, W2 + W3: wspólny limit wywołań modelu / płatnych usług – RATE_LIMIT_PER_HOUR (domyślnie 50) na osobę,
// W3: do tego DAILY_TOKEN_LIMIT (domyślnie 10000) tokenów dziennie – sprawdzane tutaj, przed modelem.
// Licznik = tabela api_usage (RLS bez polityk) → tylko klucz secret, i tylko PO sprawdzeniu logowania.
// Każde przyjęte wywołanie = jeden wiersz, także gdy potem odrzuci je walidacja (próba ataku zużywa limit).
// Gdy licznika nie da się odczytać – odmawiamy (nie przepuszczamy bez limitu).
import "server-only";
import type { SessionUser } from "../auth";
import { getSupabase } from "../supabase/supabase";
import { dailyTokenLimit, decideDaily, decideLimit, LIMIT_WINDOW_MS, sumTokensSince, warsawDayStart } from "./limit-decision";
import { logSecurityEvent, SECURITY_KINDS } from "./events";

const DEFAULT_PER_HOUR = 50;

export type LimitResult = { ok: true; usageId: number } | { ok: false; status: 403 | 429 | 503; message: string; retryAfterS?: number };

export const BANNED_MESSAGE = "To konto zostało zablokowane przez administratora. Asystent nie odpowie na kolejne pytania.";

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
  const now = Date.now();
  const since = new Date(now - LIMIT_WINDOW_MS).toISOString();
  try {
    // Lekcja 11, W2: blokada konta z panelu /admin/users działa od razu – sesja (token) bywa ważna jeszcze do godziny,
    // ale model i płatne usługi sprawdzają tu stan konta w Supabase Auth. Nie da się sprawdzić → odmowa.
    const banned = await isBanned(db, user.id, now);
    if (banned === null) return UNAVAILABLE;
    if (banned) {
      await logSecurityEvent(user, SECURITY_KINDS.banned, `próba użycia modelu (${endpoint})`);
      return { ok: false, status: 403, message: BANNED_MESSAGE };
    }
    // Czasy wywołań tej osoby z ostatniej godziny (najwyżej `limit` najstarszych wystarczy do decyzji).
    const { data: rows, error } = await db
      .from("api_usage")
      .select("created_at")
      .eq("user_id", user.id)
      .gte("created_at", since)
      .order("created_at", { ascending: true })
      .limit(limit);
    if (error || !rows) {
      console.error("[limit api_usage odczyt]", error);
      return UNAVAILABLE;
    }
    const decision = decideLimit(rows.map((r) => new Date(String(r.created_at)).getTime()), now, limit);
    if (!decision.ok) {
      await logSecurityEvent(user, SECURITY_KINDS.hourly, `${limit} wywołań/h (${endpoint})`);
      return { ok: false, status: 429, message: hourlyLimitMessage(limit, decision.minutes), retryAfterS: Math.max(60, decision.minutes * 60) };
    }
    // Lekcja 10, W3: limit dzienny tokenów – osobno od godzinowego, dzień od północy czasu polskiego.
    const used = await tokensSince(db, user.id, new Date(warsawDayStart(now)).toISOString());
    if (used === null) return UNAVAILABLE;
    const dailyLimit = dailyTokenLimit();
    const daily = decideDaily(used, now, dailyLimit);
    if (!daily.ok) {
      await logSecurityEvent(user, SECURITY_KINDS.daily, `${used}/${dailyLimit} tokenów dziś (${endpoint})`);
      return { ok: false, status: 429, message: daily.message, retryAfterS: daily.retryAfterS };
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

/** Czy konto ma aktywną blokadę Supabase Auth (banned_until w przyszłości); null = nie da się sprawdzić. */
async function isBanned(db: NonNullable<ReturnType<typeof getSupabase>>, userId: string, nowMs: number): Promise<boolean | null> {
  const { data, error } = await db.auth.admin.getUserById(userId);
  if (error || !data.user) {
    console.error("[limit blokada konta]", error);
    return null;
  }
  const until = data.user.banned_until ? Date.parse(data.user.banned_until) : NaN;
  return Number.isFinite(until) && until > nowMs;
}

/** Suma tokenów (wejście + wyjście) osoby od podanej chwili; null = nie da się odczytać. */
async function tokensSince(db: NonNullable<ReturnType<typeof getSupabase>>, userId: string, sinceIso: string): Promise<number | null> {
  let total = 0;
  const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await db
      .from("api_usage")
      .select("created_at, input_tokens, output_tokens")
      .eq("user_id", userId)
      .gte("created_at", sinceIso)
      .order("id", { ascending: true })
      .range(from, from + page - 1);
    if (error || !data) {
      console.error("[limit dzienny odczyt]", error);
      return null;
    }
    total += sumTokensSince(data, Date.parse(sinceIso));
    if (data.length < page) return total;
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
