// Lekcja 9: zapis i odczyt tabeli briefings (wspólne wpisy z crona, ręcznych wywołań i webhooka – bez user_id).
// Połączenie z kluczem secret (getSupabase) – świadomy wyjątek z AGENTS.md. Wywołujący sprawdza dostęp PRZED użyciem:
// endpoint dla automatu – sekret (lib/briefing/automation-auth.ts), strona /briefings – sesję (getSessionUser).
import "server-only";
import { publicMessage } from "../openrouter-config";
import { getSupabase } from "../supabase/supabase";
import { dzienPolski } from "../czas-polski";

export { czasPolski, dzienPolski } from "../czas-polski";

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

// ---------------------------------------------------------------------------------------------------------
// Webhook: jedno zdarzenie (event_id) = jedna reakcja. Kolumna event_id ma unikalny indeks (baza.sql), więc nawet dwa
// niemal jednoczesne żądania dadzą jeden wpis: pierwsze „rezerwuje” wiersz (status „w toku”), drugie dostaje powtórkę
// i NIE wywołuje modelu. Po reakcji wiersz jest uzupełniany; gdy model zawiedzie – rezerwacja znika, żeby nadawca mógł ponowić.

/** Rezerwacja starsza niż tyle ms (np. funkcja padła w trakcie) nie blokuje już ponowienia zdarzenia. */
const STALE_CLAIM_MS = 3 * 60 * 1000;
const UNIQUE_VIOLATION = "23505";

export type ClaimResult =
  | { kind: "claimed"; id: number; createdAt: string }
  | { kind: "duplicate"; id: number; createdAt: string; status: string }
  | { kind: "error"; message: string };

export async function claimEvent(db: Db, event: { event_id: string; type: string; data: unknown }): Promise<ClaimResult> {
  for (let proba = 0; proba < 2; proba++) {
    const { data, error } = await db
      .from("briefings")
      .insert({
        content: "Zdarzenie w trakcie przetwarzania…",
        status: "w toku",
        trigger_type: "webhook",
        event_id: event.event_id,
        sources: { zdarzenie: event },
      })
      .select("id, created_at")
      .single();
    if (!error && data) return { kind: "claimed", id: data.id, createdAt: data.created_at };
    if (error?.code !== UNIQUE_VIOLATION) {
      return {
        kind: "error",
        message: publicMessage(
          `Nie udało się zapisać zdarzenia w tabeli briefings: ${error?.message ?? "brak odpowiedzi bazy"}. Sprawdź kolumnę event_id i unikalny indeks (baza.sql, lekcja 9, W3).`,
          "DB",
        ),
      };
    }
    // Takie zdarzenie już było – sprawdzamy, co z nim zrobiono.
    const { data: istnieje } = await db.from("briefings").select("id, created_at, status").eq("event_id", event.event_id).maybeSingle();
    if (!istnieje) continue; // wiersz zniknął między próbami (np. zwolniona rezerwacja) – próbujemy jeszcze raz
    const stale = istnieje.status === "w toku" && Date.now() - new Date(istnieje.created_at).getTime() > STALE_CLAIM_MS;
    if (stale && proba === 0) {
      await db.from("briefings").delete().eq("id", istnieje.id).eq("status", "w toku");
      continue;
    }
    return { kind: "duplicate", id: istnieje.id, createdAt: istnieje.created_at, status: istnieje.status };
  }
  return { kind: "error", message: publicMessage("Nie udało się zarezerwować zdarzenia (powtarzająca się kolizja).", "DB") };
}

/** Uzupełnia zarezerwowany wiersz gotową reakcją. */
export async function finishEvent(db: Db, id: number, entry: { content: string; sources: unknown }): Promise<{ ok: true } | { ok: false; message: string }> {
  const { error } = await db.from("briefings").update({ content: entry.content, status: "ok", sources: entry.sources }).eq("id", id);
  if (error) {
    return { ok: false, message: publicMessage(`Nie udało się zapisać reakcji na zdarzenie: ${error.message}.`, "DB") };
  }
  return { ok: true };
}

/** Zwalnia rezerwację po nieudanej reakcji – to samo zdarzenie można wysłać ponownie. */
export async function releaseClaim(db: Db, id: number): Promise<void> {
  const { error } = await db.from("briefings").delete().eq("id", id).eq("status", "w toku");
  if (error) console.error(`[webhook] nie zwolniono rezerwacji ${id}: ${error.message}`);
}
