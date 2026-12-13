import { AUTOMATION_DENIED, hasValidSecret } from "../../../../lib/briefing/automation-auth";
import { createMorningBriefing } from "../../../../lib/briefing/briefing";
import { czasPolski } from "../../../../lib/briefing/briefings-store";

// Lekcja 9: GET /api/cron/morning – poranny briefing dla automatu (Vercel Cron, npm run briefing:test / briefing:prod).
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
    console.error(`[cron/morning] wyzwalacz=${trigger} BŁĄD (${result.kind}): ${result.message}`);
    return Response.json(result, { status: result.kind === "config" ? 500 : 502, headers: NO_STORE });
  }

  const godzina = czasPolski(result.createdAt);
  if ("powtorka" in result) {
    // Jedna czytelna linia w logach Vercel (View Logs): wyzwalacz, status, godzina.
    console.log(`[cron/morning] wyzwalacz=${trigger} POWTÓRKA – dzisiejszy briefing z crona już istnieje (id ${result.id}, status ${result.status}, ${godzina})`);
    return Response.json(
      {
        ok: true,
        powtorka: true,
        trigger,
        status: result.status,
        id: result.id,
        godzina,
        message: `Briefing z crona na dziś już istnieje (id ${result.id}, ${godzina}). Nie tworzę drugiego.`,
      },
      { headers: NO_STORE },
    );
  }

  console.log(`[cron/morning] wyzwalacz=${trigger} status=${result.status} id=${result.id} braki=${result.braki.length} ${godzina}`);
  // Krótkie podsumowanie (wyzwalacz, status, godzina). Pełna treść tylko przy wywołaniu ręcznym – cron jej nie potrzebuje.
  return Response.json(
    {
      ok: true,
      id: result.id,
      trigger,
      status: result.status,
      godzina,
      godzinaUTC: result.createdAt,
      braki: result.braki,
      ...(trigger === "ręcznie" ? { content: result.content } : {}),
    },
    { status: result.status === "błąd" ? 503 : 200, headers: NO_STORE },
  );
}
