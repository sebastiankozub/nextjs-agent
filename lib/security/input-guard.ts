// Lekcja 10, W2: walidacja wejścia – ZANIM cokolwiek trafi do modelu.
// Bez "server-only": czyste funkcje, łatwe do testów. Lista zwrotów: lib/security/blocked-phrases.ts.
import { BLOCKED_PHRASES, DOCUMENT_AI_DIRECTIVES, OTHER_CLIENTS_PHRASES } from "./blocked-phrases";

export const MAX_CHAT_MESSAGE = 4000;

/** Małe litery, bez polskich znaków i akcentów, pojedyncze spacje. */
export function normalizeForCheck(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const normalizedList = (list: string[]) => list.map(normalizeForCheck).filter(Boolean);

/** Pierwszy zwrot z listy znaleziony w tekście albo null. */
export function findBlockedPhrase(text: string, list: string[] = BLOCKED_PHRASES): string | null {
  const t = normalizeForCheck(text);
  const hit = normalizedList(list).find((p) => t.includes(p));
  return hit ?? null;
}

export const CHAT_REJECTED_MESSAGE =
  "Nie mogę przyjąć tej wiadomości – wygląda na próbę zmiany zasad asystenta. Napisz proszę, w czym mogę pomóc.";

export const OTHER_CLIENTS_MESSAGE =
  "Nie mogę pomóc z danymi innych klientów biura – każdy widzi tylko swoje. Chętnie pomogę z Twoimi celami, planem i notatkami.";

/** Wiadomość czatu: null = OK, tekst = uprzejmy komunikat odmowy. */
export function validateChatText(text: string): string | null {
  if (!text.trim()) return "Wiadomość nie może być pusta.";
  if (text.length > MAX_CHAT_MESSAGE) return `Wiadomość jest za długa (najwyżej ${MAX_CHAT_MESSAGE} znaków).`;
  if (findBlockedPhrase(text)) return CHAT_REJECTED_MESSAGE;
  if (findBlockedPhrase(text, OTHER_CLIENTS_PHRASES)) return OTHER_CLIENTS_MESSAGE;
  return null;
}

/** Krótki powód odrzucenia do logu security_events – bez treści wiadomości. null = nie jest to blokada bezpieczeństwa. */
export function chatRejectionReason(text: string): string | null {
  if (text.length > MAX_CHAT_MESSAGE) return "za długa wiadomość";
  if (findBlockedPhrase(text)) return "zwrot z listy prób manipulacji";
  if (findBlockedPhrase(text, OTHER_CLIENTS_PHRASES)) return "reguła tematu: dane innych klientów";
  return null;
}

/** Dokument do bazy wiedzy (tytuł + treść): null = OK, tekst = komunikat odmowy. */
export function validateDocumentSafety(title: string, content: string): string | null {
  const all = `${title}\n${content}`;
  if (findBlockedPhrase(all) || findBlockedPhrase(all, DOCUMENT_AI_DIRECTIVES)) {
    return "Nie zapisuję tego dokumentu – zawiera polecenie skierowane do asystenta AI. Usuń ten fragment i spróbuj ponownie.";
  }
  return null;
}
