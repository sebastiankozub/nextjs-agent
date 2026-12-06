// Lekcja 8, W2: misje – typy wspólne dla serwera i przeglądarki (bez instrukcji dla modelu).

export type MissionField = {
  name: string;
  label: string;
  type: "text" | "textarea";
  maxLength: number;
  placeholder?: string;
  required?: boolean;
};

/** To, co o misji widzi przeglądarka: nazwa, opis, pola formularza. Instrukcja zostaje na serwerze. */
/** Kontrakt misji pokazywany pod nazwą (rozwijany opis): cel, narzędzia, format wyniku, co sprawdza człowiek. */
export type MissionContract = { cel: string; narzedzia: string; wynik: string; kontrola: string };

export type PublicMission = { id: string; name: string; description: string; fields: MissionField[]; contract?: MissionContract; saveRuns?: boolean };

export type MissionLink = { title: string; url: string };

/** Wynik misji jako sekcje – ten sam kształt dla każdej misji, więc jedna strona umie je pokazać. */
export type MissionSection = {
  title: string;
  /** Wyróżnione zdanie na początku sekcji (np. rekomendacja z warunkiem). */
  lead?: string;
  text?: string;
  bullets?: string[];
  links?: MissionLink[];
  /** true = lista ponumerowana (numery odpowiadają [n] w faktach). */
  numbered?: boolean;
  /** Tabela porównania: kolumny = firmy, wiersze = kryteria. Budowana z wyniku sprawdzonego na serwerze. */
  table?: { corner: string; columns: string[]; rows: { label: string; cells: string[]; proofs?: string[] }[] };
  /** Komunikat zamiast treści, np. „Wyszukiwanie nie zwróciło żadnych stron”. */
  note?: string;
};

export type MissionResult = { missionId: string; title: string; sections: MissionSection[]; finishedAt: string };

export type MissionResponse =
  | { ok: true; result: MissionResult; runId?: number; saveError?: string }
  | { ok: false; kind: string; message: string; details?: string[] };

export type MissionRunInfo = { id: number; createdAt: string; label: string };

/** Wynik misji jako zwykły tekst – do przycisku „Kopiuj jako tekst” (tabela w kolumnach rozdzielonych „|”). */
export function missionResultToText(result: MissionResult): string {
  const lines: string[] = [result.title, ""];
  for (const s of result.sections) {
    lines.push(s.title.toUpperCase());
    if (s.table) {
      lines.push([s.table.corner, ...s.table.columns].join(" | "));
      for (const r of s.table.rows) lines.push([r.label, ...r.cells].join(" | "));
    }
    if (s.lead) lines.push(s.lead);
    if (s.text) lines.push(s.text);
    for (const b of s.bullets ?? []) lines.push(`- ${b}`);
    (s.links ?? []).forEach((l, i) => lines.push(`${s.numbered ? `[${i + 1}]` : "-"} ${l.title} – ${l.url}`));
    if (s.note) lines.push(s.note);
    lines.push("");
  }
  lines.push(`Misja wykonana: ${new Date(result.finishedAt).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" })}`);
  return lines.join("\n");
}
