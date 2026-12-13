// Lekcja 8, W2: rejestr misji – JEDNO miejsce, w którym dodaje się kolejne misje:
// nazwa, opis, pola formularza, instrukcja dla modelu i funkcja, która misję wykonuje.
// Plik tylko dla serwera: instrukcje nie trafiają do przeglądarki (przeglądarka dostaje publicMissions()).
import "server-only";
import type { MissionContract, MissionField, MissionResponse, PublicMission } from "./missions-shared";
import { COMPARE_WRITING_INSTRUCTIONS, MAX_CRITERIA, MIN_CRITERIA, parseCriteria, runCompareMission } from "./mission-compare";
import { INTERVIEW_INSTRUCTIONS, runInterviewMission } from "./mission-interview";
import { REPORT_RESEARCH_INSTRUCTIONS, REPORT_WRITING_INSTRUCTIONS, runReportMission } from "./mission-report";

type MissionContext = { apiKey: string; modelId: string };

type MissionDefinition = {
  id: string;
  name: string;
  description: string;
  fields: MissionField[];
  /** Kontrakt widoczny na stronie (rozwijany pod nazwą misji). */
  contract?: MissionContract;
  /** true = wyniki zapisywane w tabeli mission_runs (lista ostatnich wykonań pod misją). */
  saveRuns?: boolean;
  /** Instrukcja dla modelu (dla czytelności rejestru; wykonanie używa jej w funkcji run). */
  instructions: string;
  /** Dodatkowa kontrola danych wejściowych (po sprawdzeniu pól); zwraca komunikat błędu albo null. */
  validate?: (input: Record<string, string>) => string | null;
  run: (input: Record<string, string>, ctx: MissionContext) => Promise<MissionResponse>;
};

export const MISSIONS: MissionDefinition[] = [
  {
    id: "raport",
    name: "Raport",
    description: "Agent szuka w internecie i pisze krótki raport: podsumowanie, fakty z numerami źródeł, czego nie ustalono, wnioski.",
    fields: [
      {
        name: "temat",
        label: "Temat raportu",
        type: "text",
        maxLength: 200,
        required: true,
        placeholder: "np. Jak małe firmy w Polsce używają agentów AI do obsługi klienta",
      },
    ],
    instructions: `${REPORT_RESEARCH_INSTRUCTIONS}\n\n---\n\n${REPORT_WRITING_INSTRUCTIONS}`,
    run: (input, ctx) => runReportMission({ temat: input.temat }, ctx),
  },
  {
    id: "porownanie",
    name: "Porównanie trzech firm",
    description: "Agent szuka w internecie informacji o trzech firmach lub produktach i porównuje je w tabeli według Twoich kryteriów. Rekomendacja z warunkiem albo jej brak, gdy danych za mało.",
    fields: [
      { name: "firma1", label: "Firma lub produkt 1", type: "text", maxLength: 100, required: true, placeholder: "np. Duolingo" },
      { name: "firma2", label: "Firma lub produkt 2", type: "text", maxLength: 100, required: true, placeholder: "np. Babbel" },
      { name: "firma3", label: "Firma lub produkt 3", type: "text", maxLength: 100, required: true, placeholder: "np. Busuu" },
      {
        name: "kryteria",
        label: `Kryteria (po przecinku, od ${MIN_CRITERIA} do ${MAX_CRITERIA})`,
        type: "text",
        maxLength: 300,
        required: true,
        placeholder: "np. cena miesięczna w Polsce, liczba języków, czy jest wersja darmowa",
      },
      {
        name: "dlaKogo",
        label: "Dla kogo wybieramy (opcjonalnie)",
        type: "text",
        maxLength: 200,
        placeholder: "np. dla trzyosobowego biura z małym budżetem",
      },
    ],
    instructions: COMPARE_WRITING_INSTRUCTIONS,
    validate: (input) => {
      const names = [input.firma1, input.firma2, input.firma3].map((f) => f.toLocaleLowerCase("pl-PL"));
      if (new Set(names).size < 3) return "Podaj trzy różne firmy lub produkty.";
      const n = parseCriteria(input.kryteria).length;
      if (n < MIN_CRITERIA || n > MAX_CRITERIA) return `Podaj od ${MIN_CRITERIA} do ${MAX_CRITERIA} różnych kryteriów oddzielonych przecinkami (teraz: ${n}).`;
      return null;
    },
    run: (input, ctx) =>
      runCompareMission(
        { firmy: [input.firma1, input.firma2, input.firma3], kryteria: parseCriteria(input.kryteria), dlaKogo: input.dlaKogo ?? "" },
        ctx,
      ),
  },
  {
    // Lekcja 8, W3 – moja misja (kontrakt w lib/missions/mission-interview.ts).
    id: "rozmowa",
    name: "Rozmowa o pracę",
    description:
      "Agent zestawia ogłoszenie z Twoim CV z bazy wiedzy, sprawdza firmę w internecie i podpowiada, jak się przygotować i co powtórzyć na etap techniczny.",
    fields: [
      {
        name: "ogloszenie",
        label: "Ogłoszenie – link albo wklejona treść",
        type: "textarea",
        maxLength: 12000,
        required: true,
        placeholder: "https://… albo wklej treść ogłoszenia (stanowisko, obowiązki, wymagania)",
      },
      {
        name: "notatki",
        label: "Notatki z rozmowy wstępnej z HR / inne dokumenty (opcjonalnie)",
        type: "textarea",
        maxLength: 6000,
        placeholder: "np. etapy rekrutacji, zadanie techniczne, widełki, tryb pracy, z kim rozmowa",
      },
    ],
    contract: {
      cel: "Przygotować Cię do rozmowy o pracę: ocenić dopasowanie CV do ogłoszenia i wskazać, co powtórzyć.",
      narzedzia:
        "Internet (pobranie strony ogłoszenia z linku, wyszukiwanie informacji o firmie) i baza wiedzy (Twoje CV dodane na stronie „Moje dokumenty”). Nic nie jest wysyłane; wynik zapisuje się tylko w Twojej historii wykonań (5 ostatnich pod misją).",
      wynik:
        "Sekcje: Ogłoszenie (stanowisko, firma, lokalizacja, tryb pracy, wynagrodzenie, etapy rekrutacji), Dopasowanie (mocne strony z cytatem z CV, braki), Jak się przygotować, Obszary na etap techniczny (z cytatem z ogłoszenia), Kontrola, O firmie, Czego nie ustalono, Źródła. Czego agent nie wie – „brak danych”.",
      kontrola:
        "Sprawdź, czy obszary techniczne pokrywają się z ogłoszeniem (sekcja „Kontrola” – obszary ⚠ bez pokrycia usuń lub zweryfikuj), czy cytaty z CV są prawdziwe, a fakty o firmie – w źródłach. Jeśli ogłoszenie przyszło z wyszukiwarki, porównaj je z oryginałem.",
    },
    saveRuns: true,
    instructions: INTERVIEW_INSTRUCTIONS,
    run: (input, ctx) => runInterviewMission({ ogloszenie: input.ogloszenie, notatki: input.notatki ?? "" }, ctx),
  },
];

export function publicMissions(): PublicMission[] {
  return MISSIONS.map(({ id, name, description, fields, contract, saveRuns }) => ({ id, name, description, fields, contract, saveRuns }));
}

export function findMission(id: unknown): MissionDefinition | null {
  return typeof id === "string" ? (MISSIONS.find((m) => m.id === id) ?? null) : null;
}

/** Sprawdza pola formularza według definicji misji. Bierze WYŁĄCZNIE pola z definicji. */
export function parseMissionInput(
  mission: MissionDefinition,
  raw: unknown,
): { ok: true; input: Record<string, string> } | { ok: false; message: string } {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const input: Record<string, string> = {};
  for (const field of mission.fields) {
    const value = source[field.name];
    const text = typeof value === "string" ? value.trim() : "";
    if (field.required && text === "") return { ok: false, message: `Uzupełnij pole „${field.label}”.` };
    if (text.length > field.maxLength) return { ok: false, message: `Pole „${field.label}” jest za długie (maks. ${field.maxLength} znaków).` };
    input[field.name] = text;
  }
  const problem = mission.validate?.(input) ?? null;
  if (problem) return { ok: false, message: problem };
  return { ok: true, input };
}
