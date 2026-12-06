// Lekcja 9: zapis i odczyt tabeli briefings (wspólne wpisy z crona, ręcznych wywołań i webhooka – bez user_id).
// Połączenie z kluczem secret (getSupabase) – świadomy wyjątek z AGENTS.md. Wywołujący sprawdza dostęp PRZED użyciem:
// endpoint dla automatu – sekret (lib/automation-auth.ts), strona /briefings – sesję (getSessionUser).
import "server-only";
import { publicMessage } from "./openrouter-config";
import { getSupabase } from "./supabase";
import { TIMEZONE } from "./tools/http";

export type BriefingTrigger = "ręcznie" | "cron" | "webhook";
export type BriefingStatus = "ok" | "częściowy" | "błąd";

type Db = NonNullable<ReturnType<typeof getSupabase>>;

export type BriefingRow = {
  id: number;
  created_at: string;
  content: string;
  status: string;
  trigger_type: string;
};

/** Dzień w czasie polskim (RRRR-MM-DD) dla momentu zapisanego w UTC. */
export function dzienPolski(iso: string | number | Date) {
  return new Date(iso).toLocaleDateString("sv-SE", { timeZone: TIMEZONE });
}

/** Data i godzina po polsku z dopiskiem strefy – tak pokazujemy czas na ekranie i w odpowiedziach. */
export function czasPolski(iso: string) {
  return `${new Date(iso).toLocaleString("pl-PL", { timeZone: TIMEZONE, dateStyle: "medium", timeStyle: "short" })} (czas polski)`;
}

/** Zapisuje wpis. Czas zapisu ustawia baza (created_at, UTC) – tu go nie podajemy. */
export async function saveBriefing(
  db: Db,
  entry: { content: string; status: BriefingStatus; trigger: BriefingTrigger; sources: unknown },
): Promise<{ ok: true; id: number; createdAt: string } | { ok: false; message: string }> {
  const { data, error } = await db
    .from("briefings")
    .insert({ content: entry.content, status: entry.status, trigger_type: entry.trigger, sources: entry.sources })
    .select("id, created_at")
    .single();
  if (error || !data) {
    return {
      ok: false,
      message: publicMessage(
        `Nie udało się zapisać wpisu w tabeli briefings: ${error?.message ?? "brak odpowiedzi bazy"}. Sprawdź, czy tabela istnieje (lekcja 9, W1, część A).`,
        "DB",
      ),
    };
  }
  return { ok: true, id: data.id, createdAt: data.created_at };
}

/**
 * Harmonogram bywa wywołany dwa razy – czy briefing z crona z dzisiaj (dzień polski) już jest?
 * Wpis ze statusem „błąd” się nie liczy: po nieudanym briefingu kolejne wywołanie może go powtórzyć.
 * Przy błędzie odczytu zwracamy null (lepszy dubel niż brak briefingu) i logujemy przyczynę.
 */
export async function findTodaysCronBriefing(db: Db): Promise<{ id: number; createdAt: string; status: string } | null> {
  const od = new Date(Date.now() - 36 * 3600 * 1000).toISOString(); // zapas na zmianę czasu i strefy
  const { data, error } = await db
    .from("briefings")
    .select("id, created_at, status")
    .eq("trigger_type", "cron")
    .neq("status", "błąd")
    .gte("created_at", od)
    .order("created_at", { ascending: false })
    .limit(5);
  if (error) {
    console.error(`[briefing] nie sprawdzono dubla crona: ${error.message}`);
    return null;
  }
  const dzis = dzienPolski(Date.now());
  const row = (data ?? []).find((r) => dzienPolski(r.created_at) === dzis);
  return row ? { id: row.id, createdAt: row.created_at, status: row.status } : null;
}

/** Najnowsze wpisy (domyślnie 20), od najnowszych. */
export async function listBriefings(db: Db, limit = 20): Promise<{ ok: true; rows: BriefingRow[] } | { ok: false; message: string }> {
  const { data, error } = await db
    .from("briefings")
    .select("id, created_at, content, status, trigger_type")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    return { ok: false, message: publicMessage(`Nie udało się odczytać briefingów: ${error.message}.`, "DB") };
  }
  return { ok: true, rows: (data ?? []) as BriefingRow[] };
}
