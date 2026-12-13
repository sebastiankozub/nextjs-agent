// Lekcja 8, W1: triage maili – część wspólna dla serwera i przeglądarki (bez sekretów i bez modelu).
// Przeglądarka używa jej tylko do podpowiedzi „wykryto N maili”; o podziale decyduje serwer.

export const TRIAGE_MAX_EMAILS = 10;
export const TRIAGE_MAX_EMAIL_LENGTH = 4000;
export const TRIAGE_MAX_TOTAL_LENGTH = TRIAGE_MAX_EMAILS * TRIAGE_MAX_EMAIL_LENGTH + 200;

// Lekcja 8, W1 🟣: kategorie pod skrzynkę osobistego asystenta (praca, firma, hobby, sprawy osobiste).
export const TRIAGE_CATEGORIES = [
  "praca",
  "firma i zlecenia",
  "hobby i nauka",
  "sprawy osobiste i urzędowe",
  "newslettery i reklamy",
] as const;
export const TRIAGE_PRIORITIES = ["wysoki", "średni", "niski"] as const;

export type TriageCategory = (typeof TRIAGE_CATEGORIES)[number];
export type TriagePriority = (typeof TRIAGE_PRIORITIES)[number];

export type TriageResult = {
  nadawca: string;
  temat: string;
  kategoria: TriageCategory;
  priorytet: TriagePriority;
  uzasadnienie: string;
  szkic: string;
  /** Tytuły dokumentów z bazy wiedzy, z których szkic korzysta (serwer sprawdza, że naprawdę były znalezione). */
  zrodla: string[];
};

/** Wynik jednego maila: albo pola triage, albo czytelny błąd (karta z komunikatem). */
export type TriageItem =
  | { index: number; ok: true; triage: TriageResult; warning?: string }
  | { index: number; ok: false; message: string; details?: string[] };

/** Dzieli wklejony tekst na maile: separatorem jest linia z samymi trzema myślnikami (---). Puste kawałki pomija. */
export function splitEmails(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/^[ \t]*---[ \t]*$/m)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

/** Kolejność priorytetów do sortowania kart: najpierw wysoki. */
export const PRIORITY_RANK: Record<TriagePriority, number> = { wysoki: 0, średni: 1, niski: 2 };

/** Znacznik braku informacji w szkicu, np. [DO UZUPEŁNIENIA: cena warsztatów]. */
export const MISSING_MARKER = /\[DO UZUPEŁNIENIA:[^\]]*\]/g;

/**
 * Karty od najwyższego priorytetu; przy tym samym priorytecie – kolejność maili.
 * Karty z błędem (bez priorytetu) na końcu, też w kolejności maili.
 */
export function sortByPriority(items: TriageItem[]): TriageItem[] {
  const rank = (item: TriageItem) => (item.ok ? PRIORITY_RANK[item.triage.priorytet] : 3);
  return [...items].sort((a, b) => rank(a) - rank(b) || a.index - b.index);
}

/** Podsumowanie nad kartami: ile maili ma który priorytet (+ ile się nie udało). */
export function countPriorities(items: TriageItem[]): Record<TriagePriority, number> & { bledy: number } {
  const counts = { wysoki: 0, średni: 0, niski: 0, bledy: 0 };
  for (const item of items) {
    if (item.ok) counts[item.triage.priorytet] += 1;
    else counts.bledy += 1;
  }
  return counts;
}
