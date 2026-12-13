import { handleAnalyze } from "../../../lib/analysis/agent-analyze";
import { handleChat } from "../../../lib/agent-chat";
import { NO_SESSION_MESSAGE, getSessionUser } from "../../../lib/auth";
import { getReplySigningKey } from "../../../lib/reply-signature";
import { checkRateLimit, limitJson, limitText } from "../../../lib/security/rate-limit";
import { bindUsageRow } from "../../../lib/security/usage";

// Jeden endpoint agenta (lekcja 3, W3):
// - mode "chat":    narzędzia (w tym generowanie obrazu), streaming postępu, odpowiedź po walidacji Zod,
//                   do użytkownika tylko treść odpowiedzi,
// - mode "analyze": wynik ustrukturyzowany JSON (analiza wiadomości albo zdjęcia dokumentu).
export const maxDuration = 90;

export async function POST(req: Request) {
  // 1. Zweryfikowana sesja Supabase – bez niej żaden model ani baza nie są ruszane.
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ ok: false, kind: "auth", message: NO_SESSION_MESSAGE }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, kind: "input", message: "Nieprawidłowe zapytanie." }, { status: 400 });
  }

  const mode = (body as { mode?: unknown } | null)?.mode;
  // Lekcja 10, W2: wspólny limit wywołań – zaraz po sesji, przed walidacją i modelem. Czat dostaje tekst (pokazuje go useChat).
  if (mode === "chat" || mode === "analyze") {
    const limit = await checkRateLimit(user, `api/agent:${mode}`);
    if (!limit.ok) return mode === "chat" ? limitText(limit) : limitJson(limit);
    bindUsageRow(limit.usageId, user); // W3: tokeny modelu z tego zapytania trafią do tego wiersza api_usage
  }
  if (mode === "chat") {
    // Klucz do podpisu odpowiedzi asystenta (ochrona historii rozmowy przed podróbką).
    const replyKey = getReplySigningKey();
    if (!replyKey) {
      return Response.json(
        { ok: false, kind: "config", message: "Brak konfiguracji serwera: uzupełnij SUPABASE_SECRET_KEY w .env.local." },
        { status: 500 },
      );
    }
    return handleChat(body, replyKey, req.signal, user);
  }
  if (mode === "analyze") return handleAnalyze(body, user);
  return Response.json(
    { ok: false, kind: "input", message: 'Nieznany tryb. Dozwolone: "chat" albo "analyze".' },
    { status: 400 },
  );
}
