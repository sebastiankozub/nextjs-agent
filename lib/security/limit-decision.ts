// Lekcja 10, W2 (standard): decyzja limitu godzinowego jako czysta funkcja – bez bazy i bez modelu,
// żeby dało się ją przetestować (tests/security.test.mjs). Baza (api_usage) jest w rate-limit.ts.

export const LIMIT_WINDOW_MS = 60 * 60 * 1000;

export type LimitDecision = { ok: true } | { ok: false; minutes: number };

/**
 * callTimesMs – czasy wcześniejszych wywołań TEJ osoby (liczy się tylko ostatnia godzina).
 * Gdy jest ich już `limit` – odmowa i liczba minut do zwolnienia najstarszego miejsca.
 */
export function decideLimit(callTimesMs: number[], nowMs: number, limit: number): LimitDecision {
  const inWindow = callTimesMs.filter((t) => t > nowMs - LIMIT_WINDOW_MS);
  if (inWindow.length < limit) return { ok: true };
  const oldest = Math.min(...inWindow);
  const minutes = Math.max(1, Math.ceil((oldest + LIMIT_WINDOW_MS - nowMs) / 60_000));
  return { ok: false, minutes };
}

// ── Lekcja 10, W3: limit dzienny tokenów ─────────────────────────────────────────
// Dzień liczymy od północy czasu polskiego (Europe/Warsaw), także w dniach zmiany czasu.

export const DEFAULT_DAILY_TOKENS = 10_000;
const ZONE = "Europe/Warsaw";

export function dailyTokenLimit(env: Record<string, string | undefined> = process.env): number {
  const n = Number(env.DAILY_TOKEN_LIMIT?.trim());
  return Number.isInteger(n) && n > 0 ? n : DEFAULT_DAILY_TOKENS;
}

/** Przesunięcie strefy Warszawy względem UTC (ms) w danej chwili, np. +3 600 000 zimą. */
function warsawOffsetMs(atMs: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(atMs));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(atMs / 1000) * 1000;
}

/** Data (rok, miesiąc, dzień) w Warszawie. */
function warsawDate(atMs: number): [number, number, number] {
  const local = new Date(atMs + warsawOffsetMs(atMs));
  return [local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()];
}

/** Chwila północy (UTC ms) danego dnia kalendarza w Warszawie. */
function warsawMidnight(y: number, m: number, d: number): number {
  const guess = Date.UTC(y, m, d);
  return guess - warsawOffsetMs(guess - warsawOffsetMs(guess));
}

/** Początek bieżącego dnia w Warszawie (UTC ms). */
export function warsawDayStart(nowMs: number): number {
  const [y, m, d] = warsawDate(nowMs);
  return warsawMidnight(y, m, d);
}

/** Najbliższa północ w Warszawie – wtedy odnawia się limit dzienny. */
export function nextWarsawMidnight(nowMs: number): number {
  const [y, m, d] = warsawDate(nowMs);
  return warsawMidnight(y, m, d + 1);
}

export type DailyDecision = { ok: true } | { ok: false; message: string; retryAfterS: number };

/** usedTokens – suma tokenów (wejście + wyjście) tej osoby od północy czasu polskiego. */
export function decideDaily(usedTokens: number, nowMs: number, limit: number): DailyDecision {
  if (usedTokens < limit) return { ok: true };
  const resetMs = nextWarsawMidnight(nowMs);
  const left = Math.max(1, Math.ceil((resetMs - nowMs) / 60_000));
  const h = Math.floor(left / 60);
  const min = left % 60;
  const wait = h > 0 ? `${h} h ${min} min` : `${min} min`;
  return {
    ok: false,
    message: `Wykorzystano dzienny limit ${limit} tokenów. Limit odnowi się o północy czasu polskiego (za ${wait}).`,
    retryAfterS: left * 60,
  };
}

/** Suma tokenów (wejście + wyjście) z wierszy od podanej chwili – starsze (np. wczorajsze) się nie liczą. */
export function sumTokensSince(
  rows: { created_at: string | number; input_tokens?: number | null; output_tokens?: number | null }[],
  sinceMs: number,
): number {
  let total = 0;
  for (const r of rows) {
    const t = typeof r.created_at === "number" ? r.created_at : Date.parse(r.created_at);
    if (t >= sinceMs) total += Number(r.input_tokens ?? 0) + Number(r.output_tokens ?? 0);
  }
  return total;
}

/** Próg ostrzeżenia w panelu: 80% limitu dziennego. */
export const DAILY_WARN_RATIO = 0.8;
