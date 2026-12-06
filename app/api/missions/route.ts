import { NO_SESSION_MESSAGE, getSessionUser } from "../../../lib/auth";
import { findMission, parseMissionInput } from "../../../lib/missions";
import { getOpenRouterConfig } from "../../../lib/openrouter-config";

// Lekcja 8, W2: POST /api/missions { missionId, input } → { ok, result } | { ok: false, message }.
// Niczego nie zapisuje w bazie i niczego nie wysyła – wynik to tekst na ekranie.
export const maxDuration = 90;

function fail(kind: string, message: string, status: number) {
  return Response.json({ ok: false, kind, message }, { status });
}

export async function POST(req: Request) {
  // 1. Zweryfikowana sesja – bez niej żaden model nie jest wywoływany.
  if (!(await getSessionUser())) return fail("auth", NO_SESSION_MESSAGE, 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("input", "Nieprawidłowe zapytanie.", 400);
  }
  const { missionId, input } = (body ?? {}) as { missionId?: unknown; input?: unknown };
  const mission = findMission(missionId);
  if (!mission) return fail("input", "Nie ma takiej misji.", 400);
  const parsed = parseMissionInput(mission, input);
  if (!parsed.ok) return fail("input", parsed.message, 400);

  const config = getOpenRouterConfig();
  if (!config.ok) return fail("config", config.message, 500);

  const outcome = await mission.run(parsed.input, { apiKey: config.apiKey, modelId: config.modelId });
  return Response.json(outcome, { status: outcome.ok ? 200 : outcome.kind === "timeout" ? 504 : outcome.kind === "input" ? 400 : 502 });
}
