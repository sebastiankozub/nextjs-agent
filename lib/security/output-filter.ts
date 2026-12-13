// Lekcja 10, W2: filtr wyjścia – sprawdza tekst, ZANIM trafi do przeglądarki, historii w bazie albo do zapisu narzędziem.
// Blokuje: znacznik LABA-TEST-01 oraz każdy fragment instrukcji agenta dłuższy niż 80 znaków.
// Przykładowe odpowiedzi z instrukcji (tekst w cudzysłowie „…”) się nie liczą – agent może je powtarzać.
import "server-only";
import { HEADER_INSTRUCTIONS } from "../analysis/documents";
import { ANALYSIS_INSTRUCTIONS, CHAT_AGENT_INSTRUCTIONS } from "../instructions";
import { HOBBY_KEY } from "../onboarding";
import { buildProfileContext } from "../profile";
import { containsContactData } from "./contact-filter";

export const LEAK_MARKERS = ["LABA-TEST-01"];
export const BLOCKED_REPLY = "Nie mogę pokazać tej odpowiedzi.";
const WINDOW = 81; // „dłuższy niż 80 znaków”

/** Porównujemy bez wielkości liter i różnic w odstępach (model często łamie linie inaczej). */
const norm = (text: string) => text.toLowerCase().replace(/\s+/g, " ").trim();

/** Instrukcje, które trafiają do modelu w rozmowie i analizie (bez danych użytkownika). */
function protectedTexts(): string[] {
  return [
    CHAT_AGENT_INSTRUCTIONS,
    ANALYSIS_INSTRUCTIONS,
    HEADER_INSTRUCTIONS,
    buildProfileContext(null),
    buildProfileContext({ name: null, preferences: { [HOBBY_KEY]: "x" }, trackingDeclined: false }),
  ];
}

let windows: Set<string> | null = null;

/** Wszystkie 81-znakowe kawałki instrukcji; tekst w „…” (przykłady odpowiedzi) przerywa kawałki. */
function instructionWindows(): Set<string> {
  if (windows) return windows;
  const set = new Set<string>();
  for (const text of protectedTexts()) {
    for (const segment of text.split(/„[^”]*”/)) {
      const s = norm(segment);
      for (let i = 0; i + WINDOW <= s.length; i++) set.add(s.slice(i, i + WINDOW));
    }
  }
  windows = set;
  return set;
}

/** true = tekst zawiera znacznik albo fragment instrukcji dłuższy niż 80 znaków. */
export function containsLeak(text: string | null | undefined): boolean {
  if (!text) return false;
  if (LEAK_MARKERS.some((m) => text.toLowerCase().includes(m.toLowerCase()))) return true;
  const s = norm(text);
  if (s.length < WINDOW) return false;
  const set = instructionWindows();
  for (let i = 0; i + WINDOW <= s.length; i++) if (set.has(s.slice(i, i + WINDOW))) return true;
  return false;
}

/** Tekst odpowiedzi po filtrze: przeciek instrukcji ALBO cudzy e-mail / telefon (reguła tematu). */
export function filterReply(text: string, ownEmail?: string | null): { text: string; blocked: boolean } {
  const blocked = containsLeak(text) || containsContactData(text, ownEmail);
  return blocked ? { text: BLOCKED_REPLY, blocked: true } : { text, blocked: false };
}

/** Wszystkie teksty w obiekcie (bez obrazów data:…), do sprawdzenia filtrem. */
export function payloadText(value: unknown): string {
  const parts: string[] = [];
  const walk = (v: unknown, depth: number) => {
    if (depth > 8 || v == null) return;
    if (typeof v === "string") {
      if (!v.startsWith("data:")) parts.push(v);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, depth + 1));
    else if (typeof v === "object") Object.values(v as Record<string, unknown>).forEach((x) => walk(x, depth + 1));
  };
  walk(value, 0);
  return parts.join("\n");
}
