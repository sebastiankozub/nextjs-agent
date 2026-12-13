// Lekcja 9, W3: kształt zdarzeń webhooka i komunikaty błędów (400). Czysta logika – tylko zod, bez serwera i modelu,
// dzięki temu testowana w tests/webhook.test.mjs (npm run test:webhook).
import { z } from "zod";

/** Największy dopuszczony rozmiar całego żądania i samego pola data (w znakach). */
export const WEBHOOK_MAX_BODY = 10_000;
export const WEBHOOK_MAX_DATA = 5_000;

export const webhookEventSchema = z.object({
  event_id: z.string().min(1).max(100),
  type: z.string().min(1).max(100),
  data: z.record(z.string(), z.unknown()).refine((d) => JSON.stringify(d).length <= WEBHOOK_MAX_DATA, {
    message: `pole data jest za duże (najwyżej ${WEBHOOK_MAX_DATA} znaków)`,
  }),
});
export type WebhookEvent = z.infer<typeof webhookEventSchema>;

/** Czytelny opis błędów kształtu po polsku (bez echa treści zdarzenia). */
export function opisBledowKsztaltu(error: z.ZodError, opts: { prefix?: string; oczekuje?: string } = {}): string {
  const opisy = error.issues.map((issue) => {
    const sciezka = `${opts.prefix ?? ""}${issue.path.join(".")}`;
    const pole = sciezka ? `pole „${sciezka}”` : "zdarzenie";
    if (issue.code === "invalid_type") {
      const typy: Record<string, string> = { string: "tekst", record: "obiekt", object: "obiekt", number: "liczba" };
      const expected = String((issue as { expected?: unknown }).expected ?? "");
      return `${pole}: wymagane, oczekiwany typ: ${typy[expected] ?? expected}`;
    }
    if (issue.code === "too_small") return `${pole}: za krótkie albo puste`;
    if (issue.code === "too_big") return `${pole}: za długie albo za duże`;
    return `${pole}: ${issue.message}`;
  });
  return `Zły kształt zdarzenia – ${opisy.join("; ")}. Oczekuję: ${opts.oczekuje ?? "{ event_id: tekst, type: tekst, data: obiekt }"}.`;
}

// ---------------------------------------------------------------------------------------------------------
// Typy zdarzeń z własnymi polami i własną instrukcją reakcji. Inny `type` dostaje ogólną instrukcję (WEBHOOK_INSTRUCTIONS).

/** nowe_zlecenie – zapytanie klienta o wykonanie projektu (pola: klient, zakres, budzet_pln?, termin?). */
export const zlecenieSchema = z.object({
  klient: z.string().min(1).max(200),
  zakres: z.string().min(5).max(2000),
  budzet_pln: z.number().nonnegative().max(1_000_000_000).optional(),
  termin: z.string().min(1).max(100).optional(),
});

/** Dodatkowa kontrola pól `data` dla znanych typów. Zwraca zdarzenie z oczyszczonymi polami albo komunikat 400. */
export function sprawdzTypZdarzenia(event: WebhookEvent): { ok: true; event: WebhookEvent } | { ok: false; message: string } {
  if (event.type === "nowe_zlecenie") {
    const parsed = zlecenieSchema.safeParse(event.data);
    if (!parsed.success) {
      return {
        ok: false,
        message: opisBledowKsztaltu(parsed.error, {
          prefix: "data.",
          oczekuje: "data: { klient: tekst, zakres: tekst (min. 5 znaków), budzet_pln: liczba (opcjonalnie), termin: tekst (opcjonalnie) }",
        }),
      };
    }
    return { ok: true, event: { ...event, data: parsed.data } };
  }
  return { ok: true, event };
}
