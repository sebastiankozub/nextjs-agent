// Dziennik postępów: liczenie podsumowań. Czyste funkcje (bez bazy i modelu), testowane w tests/progress.test.mjs.
// Liczby liczy kod, nie model. Tydzień zaczyna się w poniedziałek, „dziś” to data w czasie polskim.

export type ProgressEntry = {
  id: number;
  date: string; // RRRR-MM-DD
  hobby: string;
  metric: string;
  value: number;
  unit: string;
  /** Element hobby (utwór, trasa, książka…); "" = wynik ogólny dla całego hobby. */
  item: string;
};

export type WeekStats = { liczbaWpisow: number; suma: number; srednia: number | null };

export type ProgressSummary = {
  hobby: string;
  parametr: string;
  jednostka: string;
  /** Element hobby, którego dotyczy podsumowanie; "" = ogólnie (albo suma wszystkich elementów w `razem`). */
  element: string;
  tenTydzien: WeekStats;
  poprzedniTydzien: WeekStats;
  /** Wszystkie wpisy od początku (np. cały czas spędzony na pianinie). */
  lacznie: WeekStats;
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

const sortByDate = (g: ProgressEntry[]) => g.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);

/** Wpisy pogrupowane po: hobby + parametr + jednostka + element; w grupie od najstarszego (kolejność do wykresu). */
export function groupEntries(entries: ProgressEntry[]): ProgressEntry[][] {
  const groups = new Map<string, ProgressEntry[]>();
  for (const e of entries) {
    const key = JSON.stringify([e.hobby, e.metric, e.unit, e.item]);
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  return [...groups.values()].map(sortByDate);
}

function weeks(today: string) {
  const thisWeek = weekStart(today);
  return { thisWeek, lastWeek: addDays(thisWeek, -7) };
}

function summarizeGroup(group: ProgressEntry[], today: string, element: string): ProgressSummary {
  const { thisWeek, lastWeek } = weeks(today);
  const latest = group.reduce((a, b) => (b.date > a.date || (b.date === a.date && b.id > a.id) ? b : a));
  return {
    hobby: latest.hobby,
    parametr: latest.metric,
    jednostka: latest.unit,
    element,
    tenTydzien: stats(group.filter((e) => e.date >= thisWeek && e.date <= today)),
    poprzedniTydzien: stats(group.filter((e) => e.date >= lastWeek && e.date < thisWeek)),
    lacznie: stats(group),
    ostatniWynik: { data: latest.date, wartosc: latest.value },
  };
}

/** Podsumowanie dla każdej grupy z groupEntries (ta sama kolejność) – osobno dla każdego elementu. */
export function summarize(entries: ProgressEntry[], today: string): ProgressSummary[] {
  return groupEntries(entries).map((group) => summarizeGroup(group, today, group[0].item));
}

/** Jeden wykres: element hobby (albo "" = ogólnie) z wpisami od najstarszego. */
export type ProgressSeries = { element: string; entries: ProgressEntry[]; summary: ProgressSummary };

/** Karta parametru hobby: suma wszystkich elementów + osobna seria dla każdego elementu. */
export type ProgressCard = {
  hobby: string;
  metric: string;
  unit: string;
  /** Wszystkie wpisy parametru razem (np. cały czas ćwiczeń na pianinie). */
  razem: ProgressSummary;
  series: ProgressSeries[];
};

/**
 * Karty do strony /postepy i profilu: parametr (hobby + parametr + jednostka) → serie dla elementów.
 * Elementy alfabetycznie, wpisy ogólne (bez elementu) na końcu.
 */
export function buildCards(entries: ProgressEntry[], today: string): ProgressCard[] {
  const params = new Map<string, ProgressEntry[]>();
  for (const e of entries) {
    const key = JSON.stringify([e.hobby, e.metric, e.unit]);
    params.set(key, [...(params.get(key) ?? []), e]);
  }
  return [...params.values()].map((all) => {
    const series = groupEntries(all)
      .map((group) => ({ element: group[0].item, entries: group, summary: summarizeGroup(group, today, group[0].item) }))
      .sort((a, b) => (!a.element ? 1 : !b.element ? -1 : a.element.localeCompare(b.element, "pl")));
    const first = all[0];
    return {
      hobby: first.hobby,
      metric: first.metric,
      unit: first.unit,
      razem: summarizeGroup(sortByDate([...all]), today, ""),
      series,
    };
  });
}

/** Okres na wykresie: wpisy z jednego dnia, tygodnia (od poniedziałku) albo miesiąca są sumowane w jeden punkt. */
export type ChartPeriod = "dzien" | "tydzien" | "miesiac";

/** Jak łączyć wpisy z jednego okresu: suma (czas, dystans), maksimum (ciężar, rekord) albo średnia (tempo, ocena). */
export type ChartAggregate = "suma" | "max" | "srednia";

/** Punkt wykresu: początek okresu (RRRR-MM-DD), wartość po złączeniu i liczba wpisów. */
export type PeriodPoint = { date: string; value: number; count: number };

/** Łączy wpisy w okresach (domyślnie sumuje); wynik od najstarszego okresu. */
export function bucketPoints(
  points: { date: string; value: number }[],
  period: ChartPeriod,
  aggregate: ChartAggregate = "suma",
): PeriodPoint[] {
  const start = (date: string) =>
    period === "tydzien" ? weekStart(date) : period === "miesiac" ? `${date.slice(0, 7)}-01` : date;
  const buckets = new Map<string, { sum: number; max: number; count: number }>();
  for (const p of points) {
    const date = start(p.date);
    const b = buckets.get(date) ?? { sum: 0, max: -Infinity, count: 0 };
    buckets.set(date, { sum: b.sum + p.value, max: Math.max(b.max, p.value), count: b.count + 1 });
  }
  return [...buckets.entries()]
    .map(([date, b]) => ({
      date,
      value: round(aggregate === "max" ? b.max : aggregate === "srednia" ? b.sum / b.count : b.sum),
      count: b.count,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
