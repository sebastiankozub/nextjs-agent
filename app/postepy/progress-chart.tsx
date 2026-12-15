"use client";

import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { bucketPoints, type ChartAggregate, type ChartPeriod } from "../../lib/progress-stats";

export type ChartPoint = { id: number; date: string; value: number };

const PERIODS: { id: ChartPeriod; label: string }[] = [
  { id: "dzien", label: "Dni" },
  { id: "tydzien", label: "Tygodnie" },
  { id: "miesiac", label: "Miesiące" },
];

// Łączenie wpisów w tygodniu/miesiącu. W trybie „Dni” zawsze suma (np. kilka sesji ćwiczeń jednego dnia).
const AGGREGATES: { id: ChartAggregate; label: string; tooltip: string; aria: string }[] = [
  { id: "suma", label: "Suma", tooltip: "Suma", aria: "suma" },
  { id: "max", label: "Maks.", tooltip: "Maksimum", aria: "maksimum" },
  { id: "srednia", label: "Średnia", tooltip: "Średnia", aria: "średnia" },
];

const DAY_MS = 24 * 60 * 60 * 1000;
const fmt = (time: number, options: Intl.DateTimeFormatOptions) =>
  new Date(time).toLocaleDateString("pl-PL", { ...options, timeZone: "UTC" });
const liczba = (n: number) => n.toLocaleString("pl-PL");
const wpisy = (n: number) => (n === 1 ? "1 wpis" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? `${n} wpisy` : `${n} wpisów`);

/** Podpis osi: dzień i tydzień – „14 gru” (tydzień = jego poniedziałek), miesiąc – „gru 2026”. */
function tickLabel(time: number, period: ChartPeriod): string {
  return period === "miesiac" ? fmt(time, { month: "short", year: "numeric" }) : fmt(time, { day: "numeric", month: "short" });
}

/** Podpis w dymku: pełny dzień, zakres tygodnia albo nazwa miesiąca. */
function tooltipLabel(time: number, period: ChartPeriod): string {
  if (period === "tydzien") {
    return `tydzień ${fmt(time, { day: "numeric", month: "short" })} – ${fmt(time + 6 * DAY_MS, { day: "numeric", month: "short", year: "numeric" })}`;
  }
  if (period === "miesiac") return fmt(time, { month: "long", year: "numeric" });
  return fmt(time, { day: "numeric", month: "long", year: "numeric" });
}

// Jedna linia na wykres, więc bez legendy – nazwę niesie nagłówek karty. Kolory z motywu strony.
// Przełącznik nad wykresem łączy wpisy z jednego dnia, tygodnia albo miesiąca w jeden punkt.
// Dla tygodni i miesięcy drugi przełącznik: suma (czas, dystans), maksimum (ciężar) albo średnia (tempo).
export default function ProgressChart({ points, unit, label }: { points: ChartPoint[]; unit: string; label: string }) {
  const [period, setPeriod] = useState<ChartPeriod>("dzien");
  const [aggregate, setAggregate] = useState<ChartAggregate>("suma");
  const agg = AGGREGATES.find((a) => a.id === (period === "dzien" ? "suma" : aggregate)) ?? AGGREGATES[0];
  // Oś czasu w milisekundach: odstępy między punktami odpowiadają odstępom między okresami.
  const data = bucketPoints(points, period, agg.id).map((p) => ({
    time: Date.parse(`${p.date}T12:00:00Z`),
    value: p.value,
    count: p.count,
  }));
  const tick = { fill: "var(--muted)", fontSize: 12 };

  return (
    <div className="progress-chart-block">
      <div className="progress-chart-tools">
        <div className="modes progress-period" role="group" aria-label={`Okres na wykresie: ${label}`}>
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={period === p.id ? "active" : ""}
              aria-pressed={period === p.id}
              onClick={() => setPeriod(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        {period !== "dzien" && (
          <div className="modes progress-period" role="group" aria-label={`Łączenie wpisów w okresie: ${label}`}>
            {AGGREGATES.map((a) => (
              <button
                key={a.id}
                type="button"
                className={aggregate === a.id ? "active" : ""}
                aria-pressed={aggregate === a.id}
                onClick={() => setAggregate(a.id)}
              >
                {a.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="progress-chart" role="img" aria-label={`Wykres: ${label}, ${agg.aria} w okresach`}>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="time"
              type="number"
              scale="time"
              domain={["dataMin", "dataMax"]}
              padding={{ left: 12, right: 12 }}
              tickFormatter={(time) => tickLabel(Number(time), period)}
              tick={tick}
              stroke="var(--border)"
              minTickGap={24}
            />
            <YAxis tickFormatter={liczba} tick={tick} axisLine={false} tickLine={false} width={44} />
            <Tooltip
              labelFormatter={(time) => tooltipLabel(Number(time), period)}
              formatter={(value, _name, item) => {
                const count = Number((item?.payload as { count?: number } | undefined)?.count ?? 0);
                return [`${liczba(Number(value))} ${unit}`.trim(), count > 1 ? `${agg.tooltip} (${wpisy(count)})` : "Wynik"];
              }}
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                color: "var(--text)",
              }}
              itemStyle={{ color: "var(--text)" }}
              cursor={{ stroke: "var(--muted)" }}
            />
            <Line
              dataKey="value"
              stroke="var(--accent)"
              strokeWidth={2}
              dot={{ r: 4, fill: "var(--accent)", stroke: "var(--surface)", strokeWidth: 2 }}
              activeDot={{ r: 6 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
