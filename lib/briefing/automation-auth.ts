// Lekcja 9: dostęp dla automatu (cron, webhook). Automat nie ma ciasteczek ani konta, więc zamiast sesji
// sprawdzamy sekret z nagłówka Authorization: „Bearer <wartość zmiennej>”. Sekret nigdy nie trafia do adresu URL,
// odpowiedzi ani logów – w logu najwyżej NAZWA brakującej zmiennej.
import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

export type AutomationSecret = "CRON_SECRET" | "WEBHOOK_SECRET";

export const AUTOMATION_DENIED = "Brak dostępu: brak poprawnego sekretu w nagłówku Authorization.";

/** true tylko wtedy, gdy zmienna jest ustawiona i nagłówek to dokładnie „Bearer ” + jej wartość. */
export function hasValidSecret(req: Request, envName: AutomationSecret): boolean {
  const secret = process.env[envName]?.trim() ?? "";
  if (!secret) {
    console.error(`[automat] brak zmiennej ${envName} – każde wywołanie dostaje 401.`);
    return false;
  }
  const header = req.headers.get("authorization") ?? "";
  // Porównanie skrótów stałej długości w stałym czasie – czas odpowiedzi nie zdradza, ile znaków się zgadza.
  const given = createHash("sha256").update(header).digest();
  const expected = createHash("sha256").update(`Bearer ${secret}`).digest();
  return timingSafeEqual(given, expected);
}
