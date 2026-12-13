// Lekcja 11, W2: dane panelu administratora (/admin/dashboard, /admin/users). Wszystko liczone na serwerze.
// Klucz secret (getSupabase) – świadomy wyjątek opisany w AGENTS.md:
//   - api_usage, security_events – jak w lekcji 10 (RLS bez polityk),
//   - conversations – TYLKO kolumny user_id i created_at (liczby rozmów); nigdy tytułów ani wiadomości,
//   - progress_entries – TYLKO user_id i created_at (liczba wpisów i osób); bez hobby, parametrów i wartości,
//   - Supabase Auth Admin API – lista kont (e-mail, daty, blokada).
// Wołać WYŁĄCZNIE po sprawdzeniu isAdmin(user) na serwerze (getAdminContext w lib/admin-panel/guard.ts).
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabase } from "../supabase/supabase";
import { SECURITY_KINDS } from "../security/events";
import { warsawDayStart } from "../security/limit-decision";
import { estimateCost } from "./prices";

const ZONE = "Europe/Warsaw";
export const PANEL_DAYS = 7;
const PAGE = 1000;

/** Rodzaje zdarzeń liczone jako „zablokowana próba” (bez wpisów o blokadzie/odblokowaniu przez administratora). */
const BLOCKED_KINDS = [
  SECURITY_KINDS.input,
  SECURITY_KINDS.document,
  SECURITY_KINDS.output,
  SECURITY_KINDS.hourly,
  SECURITY_KINDS.daily,
  SECURITY_KINDS.admin,
  SECURITY_KINDS.banned,
];

type Result<T> = { ok: true; value: T } | { ok: false; error: string };
const fail = (where: string, error: unknown): { ok: false; error: string } => {
  console.error(`[panel admina: ${where}]`, error);
  return { ok: false, error: "Nie udało się odczytać danych panelu. Spróbuj odświeżyć stronę." };
};

// ── Dni (czas polski) ─────────────────────────────────────────────────────────

const dayKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
/** Klucz dnia w Warszawie, np. "2026-12-10". */
export const dayKey = (ms: number) => dayKeyFmt.format(new Date(ms));

/** Ostatnie 7 dni (od najstarszego do dziś) i chwila początku najstarszego z nich. */
export function lastDays(nowMs: number, count = PANEL_DAYS): { keys: string[]; sinceIso: string; todayIso: string } {
  const [y, m, d] = dayKey(nowMs).split("-").map(Number);
  // Południe UTC danego dnia to ten sam dzień kalendarza w Warszawie – bez kłopotu ze zmianą czasu.
  const noons = Array.from({ length: count }, (_, i) => Date.UTC(y, m - 1, d - (count - 1 - i), 12));
  return {
    keys: noons.map(dayKey),
    sinceIso: new Date(warsawDayStart(noons[0])).toISOString(),
    todayIso: new Date(warsawDayStart(nowMs)).toISOString(),
  };
}

// ── Odczyt stronami (Supabase zwraca najwyżej 1000 wierszy naraz) ─────────────

async function readAll<T>(
  label: string,
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error || !data) throw new Error(`${label}: ${String((error as { message?: string })?.message ?? error)}`);
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}

type UsageRow = { created_at: string; user_id: string; model: string | null; input_tokens: number; output_tokens: number };
type ConversationRow = { created_at: string; user_id: string | null };
type EventRow = { user_id: string | null };

function usageSince(db: SupabaseClient, sinceIso: string) {
  return readAll<UsageRow>("api_usage", (from, to) =>
    db
      .from("api_usage")
      .select("created_at, user_id, model, input_tokens, output_tokens")
      .gte("created_at", sinceIso)
      .order("id", { ascending: true })
      .range(from, to),
  );
}

/** Lekcja 11, W2 dla szybkich: tylko user_id i created_at – bez hobby, nazw parametrów i wartości. */
function progressEntries(db: SupabaseClient, sinceIso: string) {
  return readAll<ConversationRow>("progress_entries", (from, to) =>
    db.from("progress_entries").select("created_at, user_id").gte("created_at", sinceIso).order("id", { ascending: true }).range(from, to),
  );
}

/** Tylko user_id i created_at – panel nie czyta tytułów ani treści rozmów. */
function conversations(db: SupabaseClient, sinceIso: string | null) {
  return readAll<ConversationRow>("conversations", (from, to) => {
    const q = db.from("conversations").select("created_at, user_id").order("id", { ascending: true });
    return (sinceIso ? q.gte("created_at", sinceIso) : q).range(from, to);
  });
}

// ── /admin/dashboard ──────────────────────────────────────────────────────────

export type DayPoint = {
  key: string;
  users: number;
  conversations: number;
  tokens: number;
  inputTokens: number;
  outputTokens: number;
  cost: number | null;
  /** Nowe wpisy w dzienniku postępów (progress_entries.created_at). */
  progressEntries: number;
};
/** Dodatkowe metryki produktu (lekcja 11, W2 dla szybkich) – obok czterech głównych, bez ich zmiany. */
export type ProductMetrics = {
  progressEntries: number;
  /** Ile różnych osób dodało wpis w dzienniku. */
  progressUsers: number;
  /** Osoby aktywne (api_usage) w co najmniej 2 różnych dniach okresu. */
  returningUsers: number;
};
export type Dashboard = {
  product: ProductMetrics;
  period: DashboardPeriod;
  days: DayPoint[];
  totals: {
    users: number;
    conversations: number;
    tokens: number;
    inputTokens: number;
    outputTokens: number;
    cost: number | null;
    /** Wywołania z tokenami, których kosztu nie da się policzyć (brak ceny albo kilka modeli w jednym wierszu). */
    unpricedCalls: number;
    calls: number;
  };
  sinceIso: string;
  generatedAt: string;
};

/** Dozwolone okresy panelu – tylko te dwie wartości, reszta adresu jest ignorowana. */
export const DASHBOARD_PERIODS = [7, 30] as const;
export type DashboardPeriod = (typeof DASHBOARD_PERIODS)[number];
export function parsePeriod(raw: unknown): DashboardPeriod {
  return raw === "30" ? 30 : 7;
}

export async function loadDashboard(period: DashboardPeriod = 7): Promise<Result<Dashboard>> {
  const db = getSupabase();
  if (!db) return { ok: false, error: "Brak konfiguracji serwera (SUPABASE_SECRET_KEY)." };
  const now = Date.now();
  const { keys, sinceIso } = lastDays(now, period);
  try {
    const [usage, convs, progress] = await Promise.all([
      usageSince(db, sinceIso),
      conversations(db, sinceIso),
      progressEntries(db, sinceIso),
    ]);

    // Każdy dzień z zerami na start – dzień bez danych zostaje na wykresie jako 0.
    const byDay = new Map(
      keys.map((key) => [
        key,
        { users: new Set<string>(), conversations: 0, input: 0, output: 0, cost: 0, unpriced: 0, calls: 0, progress: 0 },
      ]),
    );
    const allUsers = new Set<string>();
    let cost = 0;
    let priced = 0;
    let unpriced = 0;

    for (const r of usage) {
      const day = byDay.get(dayKey(Date.parse(r.created_at)));
      if (!day) continue;
      const input = Number(r.input_tokens ?? 0);
      const output = Number(r.output_tokens ?? 0);
      day.users.add(r.user_id);
      allUsers.add(r.user_id);
      day.input += input;
      day.output += output;
      day.calls += 1;
      const c = estimateCost(r.model, input, output);
      if (c === null) {
        day.unpriced += 1;
        unpriced += 1;
      } else {
        day.cost += c;
        cost += c;
        if (input + output > 0) priced += 1;
      }
    }
    for (const c of convs) {
      const day = byDay.get(dayKey(Date.parse(c.created_at)));
      if (day) day.conversations += 1;
    }
    // Dziennik postępów: wpisy dzień po dniu i liczba różnych osób.
    const progressUsers = new Set<string>();
    let progressCount = 0;
    for (const p of progress) {
      const day = byDay.get(dayKey(Date.parse(p.created_at)));
      if (!day) continue;
      day.progress += 1;
      progressCount += 1;
      if (p.user_id) progressUsers.add(p.user_id);
    }
    // Powracający: ta sama osoba w api_usage w co najmniej 2 różnych dniach okresu.
    const activeDays = new Map<string, Set<string>>();
    for (const r of usage) {
      const key = dayKey(Date.parse(r.created_at));
      if (!byDay.has(key)) continue;
      const set = activeDays.get(r.user_id) ?? new Set<string>();
      set.add(key);
      activeDays.set(r.user_id, set);
    }
    const returningUsers = [...activeDays.values()].filter((s) => s.size >= 2).length;

    const days = keys.map((key) => {
      const d = byDay.get(key)!;
      // Koszt dnia: gdy choć jedno wywołanie tego dnia nie ma ceny – „brak danych” (null), a nie zaniżona liczba.
      return {
        key,
        users: d.users.size,
        conversations: d.conversations,
        tokens: d.input + d.output,
        inputTokens: d.input,
        outputTokens: d.output,
        cost: d.unpriced > 0 ? null : d.cost,
        progressEntries: d.progress,
      };
    });
    const inputTokens = days.reduce((s, d) => s + d.inputTokens, 0);
    const outputTokens = days.reduce((s, d) => s + d.outputTokens, 0);
    return {
      ok: true,
      value: {
        period,
        days,
        product: { progressEntries: progressCount, progressUsers: progressUsers.size, returningUsers },
        totals: {
          users: allUsers.size,
          conversations: convs.length,
          tokens: inputTokens + outputTokens,
          inputTokens,
          outputTokens,
          // Brak jakiejkolwiek ceny przy wywołaniach z tokenami → „brak danych”.
          cost: unpriced > 0 && priced === 0 ? null : cost,
          unpricedCalls: unpriced,
          calls: usage.length,
        },
        sinceIso,
        generatedAt: new Date(now).toISOString(),
      },
    };
  } catch (error) {
    return fail("dashboard", error);
  }
}

// ── /admin/users ──────────────────────────────────────────────────────────────

export type AdminUserRow = {
  id: string;
  email: string;
  createdAt: string | null;
  lastSignInAt: string | null;
  conversations: number;
  tokens7d: number;
  tokensToday: number;
  blockedAttempts: number;
  banned: boolean;
  isAdmin: boolean;
};

export async function loadUsers(isAdminEmail: (email: string | null | undefined) => boolean): Promise<Result<AdminUserRow[]>> {
  const db = getSupabase();
  if (!db) return { ok: false, error: "Brak konfiguracji serwera (SUPABASE_SECRET_KEY)." };
  const now = Date.now();
  const { sinceIso, todayIso } = lastDays(now);
  try {
    const accounts = [];
    for (let page = 1; ; page += 1) {
      const { data, error } = await db.auth.admin.listUsers({ page, perPage: PAGE });
      if (error) throw error;
      accounts.push(...data.users);
      if (data.users.length < PAGE) break;
    }
    const [usage, convs, events] = await Promise.all([
      usageSince(db, sinceIso),
      conversations(db, null),
      readAll<EventRow>("security_events", (from, to) =>
        db
          .from("security_events")
          .select("user_id")
          .in("kind", BLOCKED_KINDS)
          .gte("created_at", sinceIso)
          .order("id", { ascending: true })
          .range(from, to),
      ),
    ]);

    const count = <T,>(rows: T[], id: (r: T) => string | null, value: (r: T) => number = () => 1) => {
      const map = new Map<string, number>();
      for (const r of rows) {
        const key = id(r);
        if (key) map.set(key, (map.get(key) ?? 0) + value(r));
      }
      return map;
    };
    const tokens = (r: UsageRow) => Number(r.input_tokens ?? 0) + Number(r.output_tokens ?? 0);
    const today = Date.parse(todayIso);
    const tokens7d = count(usage, (r) => r.user_id, tokens);
    const tokensToday = count(usage.filter((r) => Date.parse(r.created_at) >= today), (r) => r.user_id, tokens);
    const convCount = count(convs, (r) => r.user_id);
    const blocked = count(events, (r) => r.user_id);

    return {
      ok: true,
      value: accounts.map((a) => ({
        id: a.id,
        email: a.email ?? "(bez e-maila)",
        createdAt: a.created_at ?? null,
        lastSignInAt: a.last_sign_in_at ?? null,
        conversations: convCount.get(a.id) ?? 0,
        tokens7d: tokens7d.get(a.id) ?? 0,
        tokensToday: tokensToday.get(a.id) ?? 0,
        blockedAttempts: blocked.get(a.id) ?? 0,
        banned: Boolean(a.banned_until && Date.parse(a.banned_until) > now),
        isAdmin: isAdminEmail(a.email),
      })),
    };
  } catch (error) {
    return fail("użytkownicy", error);
  }
}
