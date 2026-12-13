// Dziennik postępów – tabela progress_entries w Supabase.
// Połączenie zalogowanej osoby (getUserDb, jak notatki): RLS „tylko własne wpisy” pilnuje rozdziału kont.
// user_id NIE jest tu podawany – wpisuje go baza (default auth.uid()) z tokenu sesji, nie model.
import "server-only";
import type { ProgressEntry } from "./progress-stats";
import { AUTH_NOT_CONFIGURED } from "./supabase/supabase-config";
import { getUserDb } from "./supabase/supabase-server";

const LIST_LIMIT = 500;
const COLUMNS = "id, entry_date, hobby, metric, value, unit";

type Result<T> = { ok: true; value: T } | { ok: false; error: string };
type Row = { id: number; entry_date: string; hobby: string; metric: string; value: number | string; unit: string };

const toEntry = (r: Row): ProgressEntry => ({
  id: r.id,
  date: r.entry_date,
  hobby: r.hobby,
  metric: r.metric,
  value: Number(r.value),
  unit: r.unit,
});

function fail(where: string, error: { code?: string; message?: string } | null): { ok: false; error: string } {
  console.error(`[postępy ${where}]`, error);
  const msg = error?.message ?? "";
  if (error?.code === "42P01" || /does not exist|schema cache/i.test(msg)) {
    return { ok: false, error: "Brak tabeli progress_entries w Supabase – uruchom SQL z docs/plan-dziennik-postepow.md." };
  }
  if (error?.code === "42501" || /permission denied/i.test(msg)) {
    return { ok: false, error: "Brak uprawnień do tabeli progress_entries – sprawdź politykę RLS i grant." };
  }
  return { ok: false, error: "Nie udało się zapisać ani odczytać postępów. Spróbuj ponownie za chwilę." };
}

export async function addProgress(entry: Omit<ProgressEntry, "id">): Promise<Result<ProgressEntry>> {
  const db = await getUserDb();
  if (!db) return { ok: false, error: AUTH_NOT_CONFIGURED };
  const { data, error } = await db
    .from("progress_entries")
    .insert({ entry_date: entry.date, hobby: entry.hobby, metric: entry.metric, value: entry.value, unit: entry.unit })
    .select(COLUMNS)
    .single();
  if (error || !data) return fail("zapis", error);
  return { ok: true, value: toEntry(data as Row) };
}

/** Wpisy od najnowszych; hobby zawęża listę. */
export async function listProgress(hobby?: string): Promise<Result<ProgressEntry[]>> {
  const db = await getUserDb();
  if (!db) return { ok: false, error: AUTH_NOT_CONFIGURED };
  let query = db.from("progress_entries").select(COLUMNS);
  if (hobby) query = query.eq("hobby", hobby);
  const { data, error } = await query
    .order("entry_date", { ascending: false })
    .order("id", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) return fail("odczyt", error);
  return { ok: true, value: ((data ?? []) as Row[]).map(toEntry) };
}

/** Usuwa ostatnio DODANY wpis (nie ten z najpóźniejszą datą). null = nie było czego usuwać. */
export async function removeLastProgress(): Promise<Result<ProgressEntry | null>> {
  const db = await getUserDb();
  if (!db) return { ok: false, error: AUTH_NOT_CONFIGURED };
  const last = await db.from("progress_entries").select(COLUMNS).order("id", { ascending: false }).limit(1);
  if (last.error) return fail("odczyt", last.error);
  const row = (last.data as Row[] | null)?.[0];
  if (!row) return { ok: true, value: null };
  const { error } = await db.from("progress_entries").delete().eq("id", row.id);
  if (error) return fail("usuwanie", error);
  return { ok: true, value: toEntry(row) };
}
