import { AUTOMATION_DENIED, hasValidSecret } from "../../../../lib/automation-auth";
import { createMorningBriefing } from "../../../../lib/briefing";

// Lekcja 9, W1: GET /api/cron/morning – poranny briefing dla automatu (Vercel Cron, npm run briefing:test).
// Endpoint dla automatu: zamiast zalogowanej osoby sprawdza sekret CRON_SECRET z nagłówka Authorization
// (świadomy wyjątek – AGENTS.md). Bez sekretu: 401, zanim cokolwiek się uruchomi (dane, model, baza).
// Harmonogram: vercel.json (0 5 * * * = 5:00 UTC, zimą 6:00 czasu polskiego, w ciągu godziny). Hobby: najwyżej raz dziennie.
// Agent niczego nie wysyła: briefing trafia do tabeli briefings.

// Zawsze wykonywany przy wywołaniu, nigdy z pamięci podręcznej (route segment config, Next 16 – docs: route-segment-config).
export const dynamic = "force-dynamic";
// Jak inne endpointy z modelem (agent, misje, triage).
export const maxDuration = 90;

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  if (!hasValidSecret(req, "CRON_SECRET")) {
    return Response.json({ ok: false, kind: "auth", message: AUTOMATION_DENIED }, { status: 401, headers: NO_STORE });
  }

  // Vercel Cron dodaje nagłówek x-vercel-cron-schedule – wtedy wyzwalaczem jest „cron”, w innym wypadku „ręcznie”
  // (npm run briefing:test / briefing:prod albo przycisk Run w panelu Vercel bez nagłówka).
  const trigger = req.headers.has("x-vercel-cron-schedule") ? "cron" : "ręcznie";
  const result = await createMorningBriefing(trigger);
  if (!result.ok) {
    const status = result.kind === "config" ? 500 : 502;
    return Response.json(result, { status, headers: NO_STORE });
  }
  // Status „błąd” (żadne źródło nie odpowiedziało) jest zapisany w bazie, ale endpoint zgłasza 503 – widać to w logach.
  return Response.json(result, { status: result.status === "błąd" ? 503 : 200, headers: NO_STORE });
}
