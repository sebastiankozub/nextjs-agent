"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type ChartPoint = { id: number; date: string; value: number };

const dzien = (time: number) =>
  new Date(time).toLocaleDateString("pl-PL", { day: "numeric", month: "short", timeZone: "UTC" });
const liczba = (n: number) => n.toLocaleString("pl-PL");

// Jedna linia na wykres, więc bez legendy – nazwę niesie nagłówek karty. Kolory z motywu strony.
export default function ProgressChart({ points, unit, label }: { points: ChartPoint[]; unit: string; label: string }) {
  // Oś czasu w milisekundach: odstępy między punktami odpowiadają odstępom między dniami.
  const data = points.map((p) => ({ time: Date.parse(`${p.date}T12:00:00Z`), value: p.value }));
  const tick = { fill: "var(--muted)", fontSize: 12 };

  return (
    <div className="progress-chart" role="img" aria-label={`Wykres: ${label}`}>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="time"
            type="number"
            scale="time"
            domain={["dataMin", "dataMax"]}
            padding={{ left: 12, right: 12 }}
            tickFormatter={dzien}
            tick={tick}
            stroke="var(--border)"
            minTickGap={24}
          />
          <YAxis tickFormatter={liczba} tick={tick} axisLine={false} tickLine={false} width={44} />
          <Tooltip
            labelFormatter={(time) => dzien(Number(time))}
            formatter={(value) => [`${liczba(Number(value))} ${unit}`.trim(), "Wynik"]}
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
  );
}
