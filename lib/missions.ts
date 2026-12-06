// Lekcja 8, W2: rejestr misji – JEDNO miejsce, w którym dodaje się kolejne misje:
// nazwa, opis, pola formularza, instrukcja dla modelu i funkcja, która misję wykonuje.
// Plik tylko dla serwera: instrukcje nie trafiają do przeglądarki (przeglądarka dostaje publicMissions()).
import "server-only";
import type { MissionField, MissionResponse, PublicMission } from "./missions-shared";
import { COMPARE_WRITING_INSTRUCTIONS, MAX_CRITERIA, MIN_CRITERIA, parseCriteria, runCompareMission } from "./mission-compare";
import { REPORT_RESEARCH_INSTRUCTIONS, REPORT_WRITING_INSTRUCTIONS, runReportMission } from "./mission-report";

type MissionContext = { apiKey: string; modelId: string };

type MissionDefinition = {
  id: string;
  name: string;
  description: string;
  fields: MissionField[];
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
];

export function publicMissions(): PublicMission[] {
  return MISSIONS.map(({ id, name, description, fields }) => ({ id, name, description, fields }));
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
