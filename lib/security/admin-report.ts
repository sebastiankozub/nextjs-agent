// Lekcja 10, W3: dane panelu /admin/security. Tylko klucz secret (RLS bez polityk na obu tabelach).
// Wołać WYŁĄCZNIE po sprawdzeniu isAdmin(user) na serwerze.
import "server-only";
import { getSupabase } from "../supabase/supabase";
import { SECURITY_KINDS } from "./events";
import { DAILY_WARN_RATIO, dailyTokenLimit, nextWarsawMidnight, warsawDayStart } from "./limit-decision";

export type SecurityEventRow = { id: number; created_at: string; user_email: string | null; kind: string; reason: string };
export type LimitAlert = { email: string; kinds: string[]; count: number; last: string };
export type TokenUser = { email: string; input: number; output: number; total: number; calls: number };
export type UsageWarning = { email: string; total: number; percent: number };
export type SecurityReport = {
  events: SecurityEventRow[];
  alerts: LimitAlert[];
  warnings: UsageWarning[];
  topUsers: TokenUser[];
  dailyLimit: number;
  dayStart: string;
  resetAt: string;
};

export async function loadSecurityReport(): Promise<{ ok: true; value: SecurityReport } | { ok: false; error: string }> {
  const db = getSupabase();
  if (!db) return { ok: false, error: "Brak konfiguracji serwera (SUPABASE_SECRET_KEY)." };
  const now = Date.now();
  const today = new Date(warsawDayStart(now)).toISOString();
  const dailyLimit = dailyTokenLimit();

  const [events, limits, usage] = await Promise.all([
    db.from("security_events").select("id, created_at, user_email, kind, reason").order("created_at", { ascending: false }).limit(50),
    db
      .from("security_events")
      .select("created_at, user_email, kind")
      .in("kind", [SECURITY_KINDS.hourly, SECURITY_KINDS.daily])
      .gte("created_at", today)
      .order("created_at", { ascending: false })
      .limit(1000),
    db.from("api_usage").select("user_email, input_tokens, output_tokens").gte("created_at", today).limit(10000),
  ]);
  const error = events.error ?? limits.error ?? usage.error;
  if (error) {
    console.error("[admin/security]", error);
    return { ok: false, error: "Nie udało się odczytać danych bezpieczeństwa." };
  }

  const alerts = new Map<string, LimitAlert>();
  for (const e of limits.data ?? []) {
    const email = String(e.user_email ?? "(bez e-maila)");
    const a = alerts.get(email) ?? { email, kinds: [], count: 0, last: String(e.created_at) };
    if (!a.kinds.includes(String(e.kind))) a.kinds.push(String(e.kind));
    a.count += 1;
    alerts.set(email, a);
  }

  const users = new Map<string, TokenUser>();
  for (const r of usage.data ?? []) {
    const email = String(r.user_email ?? "(bez e-maila)");
    const u = users.get(email) ?? { email, input: 0, output: 0, total: 0, calls: 0 };
    u.input += Number(r.input_tokens ?? 0);
    u.output += Number(r.output_tokens ?? 0);
    u.total = u.input + u.output;
    u.calls += 1;
    users.set(email, u);
  }

  const sorted = [...users.values()].sort((a, b) => b.total - a.total);
  // Standard W3: ostrzeżenie przy 80% dziennego limitu (także gdy limit już przekroczony).
  const warnings = sorted
    .filter((u) => u.total >= dailyLimit * DAILY_WARN_RATIO)
    .map((u) => ({ email: u.email, total: u.total, percent: Math.round((u.total / dailyLimit) * 100) }));

  return {
    ok: true,
    value: {
      events: (events.data ?? []) as SecurityEventRow[],
      alerts: [...alerts.values()],
      warnings,
      topUsers: sorted.slice(0, 10),
      dailyLimit,
      dayStart: today,
      resetAt: new Date(nextWarsawMidnight(now)).toISOString(),
    },
  };
}
