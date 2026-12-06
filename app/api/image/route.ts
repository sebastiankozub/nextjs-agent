import { checkRateLimit, limitJson } from "../../../lib/security/rate-limit";
import { bindUsageRow } from "../../../lib/security/usage";
import { NO_SESSION_MESSAGE, getSessionUser } from "../../../lib/auth";
import { generateStudioImage } from "../../../lib/image-gen";
import {
  conversationExists,
  ensureConversation,
  IMAGE_MARK,
  notFoundMessage,
  parseConversationId,
  saveExchange,
} from "../../../lib/conversations";

// Przycisk „Wygeneruj obraz” – szybka droga bez modelu czatu (wspólna funkcja z narzędziem generujObraz).
export const maxDuration = 60;

export async function POST(req: Request) {
  // Najpierw sesja – bez niej model nie zostanie wywołany.
  const user = await getSessionUser();
  if (!user) {
    return Response.json(
      { error: NO_SESSION_MESSAGE },
      { status: 401 },
    );
  }
  // Lekcja 10, W2: wspólny limit wywołań – zaraz po sesji, przed walidacją i modelem.
  const limit = await checkRateLimit(user, "api/image");
  if (!limit.ok) return limitJson(limit);
  bindUsageRow(limit.usageId, user); // W3: tokeny modelu z tego zapytania trafią do tego wiersza api_usage
  let prompt: unknown;
  let conversationId: number | null = null;
  try {
    const body = await req.json();
    prompt = body?.prompt;
    conversationId = parseConversationId(body?.conversationId);
  } catch {
    return Response.json({ error: "Nieprawidłowe zapytanie." }, { status: 400 });
  }
  // Cudza (albo nieistniejąca) rozmowa: „Nie znaleziono” – zanim ruszy model.
  if (conversationId !== null) {
    const exists = await conversationExists(conversationId);
    if (exists.ok && !exists.value) return Response.json({ error: notFoundMessage(conversationId) }, { status: 404 });
  }
  const result = await generateStudioImage(prompt, "api/image");
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });

  // Zapis w rozmowie (lekcja 5, W2): opis obrazu i dopisek „[obraz]” – samego obrazu nie zapisujemy.
  // Błąd bazy nie psuje wyniku: obraz i tak trafia do przeglądarki, z ostrzeżeniem.
  const userText = `🎨 ${String(prompt).trim()}`;
  const conversation = await ensureConversation(conversationId, userText);
  const saved = conversation.ok ? await saveExchange(conversation.value, userText, IMAGE_MARK) : conversation;
  return Response.json({
    image: result.image,
    modelId: result.modelId,
    ...(conversation.ok ? { conversationId: conversation.value } : {}),
    ...(saved.ok ? {} : { dbError: saved.error }),
  });
}
