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
