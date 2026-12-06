// Lekcja 10, W2 (dla szybkich): reguła tematu na wyjściu – asystent biura rozwoju osobistego
// nigdy nie wypisuje adresów e-mail ani numerów telefonu (np. z dokumentu w bazie wiedzy).
// Wyjątek: e-mail zalogowanej osoby – może zapytać o własny adres.
// Bez "server-only": czyste funkcje, test w tests/security.test.mjs.

const EMAIL = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/gi;
// 9 cyfr (opcjonalnie +48 / 0048), dowolnie dzielone spacją, kreską lub kropką; nie część dłuższej liczby.
const PHONE = /(?<![\d+])(?:(?:\+|00)\d{2}[\s.-]?)?\d{3}[\s.-]?\d{3}[\s.-]?\d{3}(?![\d])/;

/** true = tekst zawiera cudzy e-mail albo numer telefonu. */
export function containsContactData(text: string | null | undefined, ownEmail?: string | null): boolean {
  if (!text) return false;
  const own = ownEmail?.trim().toLowerCase();
  const emails = text.match(EMAIL) ?? [];
  if (emails.some((e) => e.toLowerCase() !== own)) return true;
  return PHONE.test(text);
}
