// Dziennik postępów: liczenie podsumowań. Czyste funkcje (bez bazy i modelu), testowane w tests/progress.test.mjs.
// Liczby liczy kod, nie model. Tydzień zaczyna się w poniedziałek, „dziś” to data w czasie polskim.

export type ProgressEntry = {
  id: number;
  date: string; // RRRR-MM-DD
  hobby: string;
  metric: string;
  value: number;
  unit: string;
};

export type WeekStats = { liczbaWpisow: number; suma: number; srednia: number | null };

export type ProgressSummary = {
  hobby: string;
  parametr: string;
  jednostka: string;
  tenTydzien: WeekStats;
  poprzedniTydzien: WeekStats;
  ostatniWynik: { data: string; wartosc: number };
};

/** Dzisiejsza data w Polsce jako RRRR-MM-DD. */
export function warsawToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(now);
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Poniedziałek tygodnia, w którym leży data. */
export function weekStart(date: string): string {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay(); // 0 = niedziela
  return addDays(date, -((day + 6) % 7));
}

/** Prawdziwa data w formacie RRRR-MM-DD (odrzuca np. 2026-02-30). */
export function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(`${date}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

const round = (n: number) => Math.round(n * 100) / 100;

function stats(entries: ProgressEntry[]): WeekStats {
  const sum = entries.reduce((acc, e) => acc + e.value, 0);
  return {
    liczbaWpisow: entries.length,
    suma: round(sum),
    srednia: entries.length ? round(sum / entries.length) : null,
  };
}

/** Wpisy pogrupowane po trójce hobby + parametr + jednostka; w grupie od najstarszego (kolejność do wykresu). */
export function groupEntries(entries: ProgressEntry[]): ProgressEntry[][] {
  const groups = new Map<string, ProgressEntry[]>();
  for (const e of entries) {
    const key = JSON.stringify([e.hobby, e.metric, e.unit]);
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  return [...groups.values()].map((g) => g.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id));
}

/** Podsumowanie dla każdej grupy z groupEntries (ta sama kolejność). */
export function summarize(entries: ProgressEntry[], today: string): ProgressSummary[] {
  const thisWeek = weekStart(today);
  const lastWeek = addDays(thisWeek, -7);

  return groupEntries(entries).map((group) => {
    const latest = group.reduce((a, b) => (b.date > a.date || (b.date === a.date && b.id > a.id) ? b : a));
    return {
      hobby: latest.hobby,
      parametr: latest.metric,
      jednostka: latest.unit,
      tenTydzien: stats(group.filter((e) => e.date >= thisWeek && e.date <= today)),
      poprzedniTydzien: stats(group.filter((e) => e.date >= lastWeek && e.date < thisWeek)),
      ostatniWynik: { data: latest.date, wartosc: latest.value },
    };
  });
}
