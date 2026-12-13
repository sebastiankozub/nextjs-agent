import { NO_SESSION_MESSAGE, getSessionUser } from "../../../../lib/auth";
import { listMissionRuns } from "../../../../lib/missions/mission-runs";
import { findMission } from "../../../../lib/missions/missions";

// Lekcja 8, W3 🟣: GET /api/missions/runs?mission=rozmowa → 5 ostatnich wykonań zalogowanej osoby.
export async function GET(req: Request) {
  if (!(await getSessionUser())) return Response.json({ ok: false, message: NO_SESSION_MESSAGE }, { status: 401 });
  const mission = findMission(new URL(req.url).searchParams.get("mission"));
  if (!mission?.saveRuns) return Response.json({ ok: false, message: "Ta misja nie zapisuje wyników." }, { status: 400 });
  const runs = await listMissionRuns(mission.id);
  if (!runs.ok) return Response.json({ ok: false, message: runs.error }, { status: 500 });
  return Response.json({ ok: true, runs: runs.value });
}
