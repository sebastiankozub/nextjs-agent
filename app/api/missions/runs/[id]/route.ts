import { NO_SESSION_MESSAGE, getSessionUser } from "../../../../../lib/auth";
import { getMissionRun } from "../../../../../lib/missions/mission-runs";

// Lekcja 8, W3 🟣: GET /api/missions/runs/{id} → zapisany wynik (cudzy = „nie znaleziono” dzięki RLS).
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getSessionUser())) return Response.json({ ok: false, message: NO_SESSION_MESSAGE }, { status: 401 });
  const raw = (await params).id;
  const id = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(id) || id <= 0) return Response.json({ ok: false, message: "Nieprawidłowy numer wykonania." }, { status: 400 });
  const run = await getMissionRun(id);
  if (!run.ok) return Response.json({ ok: false, message: run.error }, { status: 500 });
  if (!run.value) return Response.json({ ok: false, message: `Nie znaleziono wykonania nr ${id}.` }, { status: 404 });
  return Response.json({ ok: true, ...run.value });
}
