import { checkRateLimit, limitJson } from "../../../lib/security/rate-limit";
import { bindUsageRow } from "../../../lib/security/usage";
import { NO_SESSION_MESSAGE, getSessionUser } from "../../../lib/auth";
import { findMission, parseMissionInput } from "../../../lib/missions/missions";
import { getOpenRouterConfig } from "../../../lib/openrouter-config";
import { saveMissionRun } from "../../../lib/missions/mission-runs";

// Lekcja 8, W2: POST /api/missions { missionId, input } → { ok, result } | { ok: false, message }.
// Niczego nie wysyła. Wyniki misji z saveRuns (W3 🟣) zapisuje w mission_runs klientem zalogowanej osoby (RLS).
export const maxDuration = 90;

function fail(kind: string, message: string, status: number) {
  return Response.json({ ok: false, kind, message }, { status });
}

export async function POST(req: Request) {
  // 1. Zweryfikowana sesja – bez niej żaden model nie jest wywoływany.
  const user = await getSessionUser();
  if (!user) return fail("auth", NO_SESSION_MESSAGE, 401);
  // Lekcja 10, W2: wspólny limit wywołań – zaraz po sesji, przed walidacją i modelem.
  const limit = await checkRateLimit(user, "api/missions");
  if (!limit.ok) return limitJson(limit);
  bindUsageRow(limit.usageId, user); // W3: tokeny modelu z tego zapytania trafią do tego wiersza api_usage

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
  // Zapis wyniku (W3 🟣) – klientem zalogowanej osoby (RLS); błąd zapisu nie psuje wyniku, tylko jest pokazany.
  if (outcome.ok && mission.saveRuns) {
    const saved = await saveMissionRun(mission.id, parsed.input, outcome.result);
    return Response.json(saved.ok ? { ...outcome, runId: saved.value } : { ...outcome, saveError: saved.error });
  }
  return Response.json(outcome, { status: outcome.ok ? 200 : outcome.kind === "timeout" ? 504 : outcome.kind === "input" ? 400 : 502 });
}
