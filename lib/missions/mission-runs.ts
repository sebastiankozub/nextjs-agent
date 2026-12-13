// Lekcja 8, W3 🟣: zapisane wykonania misji (tabela mission_runs). Tylko serwer.
// Baza „jako zalogowana osoba” (getUserDb) – jak rozmowy; RLS „tylko własne wyniki misji” pilnuje rozdziału kont.
// user_id NIE jest tu podawany: wpisuje go baza (default auth.uid()). Sesję sprawdza endpoint.
import "server-only";
import type { MissionResult } from "./missions-shared";
import { AUTH_NOT_CONFIGURED } from "../supabase/supabase-config";
import { getUserDb } from "../supabase/supabase-server";

type Result<T> = { ok: true; value: T } | { ok: false; error: string };
export type MissionRunInfo = { id: number; createdAt: string; label: string };

const LIST_LIMIT = 5;

function dbError(where: string, error: { code?: string; message?: string } | null): { ok: false; error: string } {
  console.error(`[baza mission_runs ${where}]`, error);
  const msg = error?.message ?? "";
  if (error?.code === "42P01" || /mission_runs.*does not exist|relation .*mission_runs/i.test(msg)) {
    return { ok: false, error: "Brak tabeli mission_runs w Supabase – uruchom skrypt SQL z lekcji 8 (W3, dla szybkich)." };
  }
  if (error?.code === "42501" || /permission denied/i.test(msg)) {
    return { ok: false, error: "Brak uprawnień do tabeli mission_runs – uruchom ponownie skrypt SQL z lekcji 8 (polityka RLS i grant)." };
  }
  return { ok: false, error: "Nie udało się zapisać ani odczytać wyników misji. Spróbuj ponownie za chwilę." };
}

/** Zapis wykonania: mission, input (JSON pól formularza), result (JSON wyniku do ponownego pokazania). */
export async function saveMissionRun(mission: string, input: Record<string, string>, result: MissionResult): Promise<Result<number>> {
  const db = await getUserDb();
  if (!db) return { ok: false, error: AUTH_NOT_CONFIGURED };
  const { data, error } = await db
    .from("mission_runs")
    .insert({ mission, input: JSON.stringify(input), result: JSON.stringify(result) })
    .select("id")
    .single();
  if (error) return dbError("zapis", error);
  return { ok: true, value: data.id as number };
}

/** Pięć ostatnich wykonań misji zalogowanej osoby (RLS) – data i krótki opis (tytuł wyniku). */
export async function listMissionRuns(mission: string): Promise<Result<MissionRunInfo[]>> {
  const db = await getUserDb();
  if (!db) return { ok: false, error: AUTH_NOT_CONFIGURED };
  const { data, error } = await db
    .from("mission_runs")
    .select("id, created_at, result")
    .eq("mission", mission)
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) return dbError("lista", error);
  return {
    ok: true,
    value: (data ?? []).map((r) => {
      let label = "wynik misji";
      try {
        label = (JSON.parse(String(r.result)) as MissionResult).title ?? label;
      } catch {
        // stary albo uszkodzony wpis – zostaje ogólny opis
      }
      return { id: r.id as number, createdAt: r.created_at as string, label };
    }),
  };
}

/** Zapisany wynik; null = nie ma (albo cudzy – RLS go nie pokaże). */
export async function getMissionRun(id: number): Promise<Result<{ mission: string; createdAt: string; result: MissionResult } | null>> {
  const db = await getUserDb();
  if (!db) return { ok: false, error: AUTH_NOT_CONFIGURED };
  const { data, error } = await db.from("mission_runs").select("mission, created_at, result").eq("id", id).maybeSingle();
  if (error) return dbError("odczyt", error);
  if (!data) return { ok: true, value: null };
  try {
    return { ok: true, value: { mission: data.mission as string, createdAt: data.created_at as string, result: JSON.parse(String(data.result)) as MissionResult } };
  } catch {
    return { ok: false, error: "Zapisany wynik jest uszkodzony i nie da się go wyświetlić." };
  }
}
