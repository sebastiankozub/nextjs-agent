import { checkRateLimit, limitJson } from "../../../lib/security/rate-limit";
import { bindUsageRow } from "../../../lib/security/usage";
import { NO_SESSION_MESSAGE, getSessionUser } from "../../../lib/auth";
import { getOpenRouterConfig } from "../../../lib/openrouter-config";
import { triageEmails } from "../../../lib/triage/triage";
import { TRIAGE_MAX_EMAILS, TRIAGE_MAX_TOTAL_LENGTH, splitEmails } from "../../../lib/triage/triage-shared";

// Lekcja 8, W1: POST /api/triage { text } → { ok, items: [...] } – po jednym wyniku na mail, w kolejności maili.
// Agent niczego nie wysyła: odpowiedź to szkice do przeczytania przez człowieka.
export const maxDuration = 90;

function fail(kind: string, message: string, status: number) {
  return Response.json({ ok: false, kind, message }, { status });
}

export async function POST(req: Request) {
  // 1. Zweryfikowana sesja – bez niej żaden model nie jest wywoływany.
  const user = await getSessionUser();
  if (!user) return fail("auth", NO_SESSION_MESSAGE, 401);
  // Lekcja 10, W2: wspólny limit wywołań – zaraz po sesji, przed walidacją i modelem.
  const limit = await checkRateLimit(user, "api/triage");
  if (!limit.ok) return limitJson(limit);
  bindUsageRow(limit.usageId, user); // W3: tokeny modelu z tego zapytania trafią do tego wiersza api_usage

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("input", "Nieprawidłowe zapytanie.", 400);
  }
  // Z ciała bierzemy wyłącznie pole "text".
  const text = (body as { text?: unknown } | null)?.text;
  if (typeof text !== "string" || text.trim() === "") return fail("input", "Wklej co najmniej jeden mail.", 400);
  if (text.length > TRIAGE_MAX_TOTAL_LENGTH) return fail("input", "Tekst jest za długi. Wklej mniej maili naraz.", 400);

  // 2. Podział na maile – na serwerze.
  const emails = splitEmails(text);
  if (emails.length === 0) return fail("input", "Wklej co najmniej jeden mail.", 400);
  if (emails.length > TRIAGE_MAX_EMAILS) {
    return fail("input", `Za dużo maili: ${emails.length}. Najwyżej ${TRIAGE_MAX_EMAILS} naraz.`, 400);
  }

  const config = getOpenRouterConfig();
  if (!config.ok) return fail("config", config.message, 500);

  // 3. Osobne wywołanie modelu na każdy mail (najwyżej 3 naraz).
  const items = await triageEmails({ apiKey: config.apiKey, modelId: config.modelId, emails });
  return Response.json({ ok: true, items });
}
