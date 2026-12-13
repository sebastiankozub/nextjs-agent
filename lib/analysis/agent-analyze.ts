import { BLOCKED_REPLY, containsLeak, payloadText } from "../security/output-filter";
import { buildAnalysisPrompt, buildChatReply, parseAnalyzeRequest } from "./analysis";
import { runAnalysis } from "./analysis-run";
import { analyzeDocumentImage } from "./analyze-image-run";
import { IMAGE_MAX_BYTES, IMAGE_TYPES } from "../images";
import { ANALYSIS_INSTRUCTIONS } from "../instructions";
import { getOpenRouterConfig } from "../openrouter-config";
import type { SessionUser } from "../auth";
import { logSecurityEvent, SECURITY_KINDS } from "../security/events";

// Tryb "analyze" endpointu /api/agent: wynik ustrukturyzowany (JSON), bez streamingu i bez narzędzi.
// - { message }: analiza wiadomości (category, priority, draft, needs_review) + reply (wspólne buildChatReply),
// - { image }:   analiza zdjęcia dokumentu (header + body, dwa kroki).
// Sesję sprawdza endpoint przed wywołaniem.

function fail(kind: string, message: string, status: number) {
  return Response.json({ ok: false, kind, message }, { status });
}

export async function handleAnalyze(body: unknown, user: SessionUser): Promise<Response> {
  // Lekcja 10, W3: zatrzymana odpowiedź → security_events (bez treści).
  const blocked = async (what: string) => {
    await logSecurityEvent(user, SECURITY_KINDS.output, `analiza ${what}: filtr wyjścia`);
    return fail("filtered", BLOCKED_REPLY, 200);
  };
  const config = getOpenRouterConfig();
  if (!config.ok) return fail("config", config.message, 500);
  const { apiKey, modelId } = config;

  const image = (body as { image?: unknown } | null)?.image;

  // Zdjęcie dokumentu.
  if (image !== undefined) {
    const match = typeof image === "string" ? /^data:([^;]+);base64,(.+)$/.exec(image) : null;
    if (!match) return fail("input", "Dodaj zdjęcie do analizy.", 400);
    const [, mediaType, base64] = match;
    if (!IMAGE_TYPES.includes(mediaType)) {
      return fail("input", "Dozwolone są tylko zdjęcia JPG, PNG albo WEBP.", 400);
    }
    if (Math.floor((base64.length * 3) / 4) > IMAGE_MAX_BYTES) {
      return fail("input", "Zdjęcie jest za duże (maks. 4 MB).", 400);
    }
    const { status, ...rest } = await analyzeDocumentImage({
      apiKey,
      modelId,
      image: base64,
      mediaType,
      logTag: "api/agent analyze image",
    });
    if (containsLeak(payloadText(rest))) return blocked("zdjęcia");
    return Response.json(rest, { status });
  }

  // Wiadomość tekstowa: tylko pole "message", inne pola są ignorowane.
  const input = parseAnalyzeRequest(body);
  if (!input.ok) return fail("input", input.message, 400);

  const { status, ...outcome } = await runAnalysis({
    apiKey,
    modelId,
    instructions: ANALYSIS_INSTRUCTIONS,
    prompt: buildAnalysisPrompt(input.message),
    logTag: "api/agent analyze",
  });
  if (outcome.ok && "analysis" in outcome) {
    // Tekst odpowiedzi budowany wspólnym kodem – tym samym co w trybie chat.
    // Lekcja 10, W2: filtr wyjścia – analiza dostaje instrukcję agenta, więc wynik sprawdzamy przed wysłaniem.
    const payload = { ...outcome, reply: buildChatReply(outcome.analysis) };
    if (containsLeak(payloadText(payload))) return blocked("wiadomości");
    return Response.json(payload, { status });
  }
  if (containsLeak(payloadText(outcome))) return blocked("wiadomości");
  return Response.json(outcome, { status });
}
