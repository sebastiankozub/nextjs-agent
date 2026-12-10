"use client";

// Wykresy panelu (Recharts działa w przeglądarce). Dostaje gotowe liczby policzone na serwerze – żadnych kluczy ani zapytań.
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DayPoint } from "../../../lib/admin-panel/data";

const liczba = (n: number) => n.toLocaleString("pl-PL");
const usd = (n: number) => `$${n.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
const dzien = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("pl-PL", { day: "numeric", month: "short", timeZone: "UTC" });
};

const tick = { fill: "var(--muted)", fontSize: 12 };
const tooltipStyle = { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--text)" };

type Metric = "users" | "conversations" | "tokens" | "cost";

function Chart({ days, metric, title, kind }: { days: DayPoint[]; metric: Metric; title: string; kind: "line" | "bar" }) {
  const format = metric === "cost" ? usd : liczba;
  const data = days.map((d) => ({ day: dzien(d.key), value: d[metric] }));
  const axes = (
    <>
      <CartesianGrid stroke="var(--border)" vertical={false} />
      <XAxis dataKey="day" tick={tick} stroke="var(--border)" tickLine={false} />
      <YAxis tick={tick} axisLine={false} tickLine={false} width={52} allowDecimals={metric === "cost"} tickFormatter={(v) => format(Number(v))} />
      <Tooltip
        contentStyle={tooltipStyle}
        cursor={{ fill: "var(--accent-soft)", opacity: 0.5 }}
        formatter={(v) => [v === null || v === undefined ? "brak danych" : format(Number(v)), title]}
      />
    </>
  );
  return (
    <div className="admin-chart" role="img" aria-label={`Wykres: ${title}, ostatnie 7 dni`}>
      <h2>{title}</h2>
      <ResponsiveContainer width="100%" height={200}>
        {kind === "line" ? (
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            {axes}
            <Line type="linear" dataKey="value" stroke="var(--accent)" strokeWidth={3} dot={{ r: 4, fill: "var(--accent)" }} connectNulls={false} />
          </LineChart>
        ) : (
          <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            {axes}
            <Bar dataKey="value" fill="var(--accent-btn)" radius={[8, 8, 0, 0]} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export default function DashboardCharts({ days }: { days: DayPoint[] }) {
  return (
    <div className="admin-charts">
      <Chart days={days} metric="users" title="Aktywni użytkownicy" kind="line" />
      <Chart days={days} metric="conversations" title="Nowe rozmowy" kind="bar" />
      <Chart days={days} metric="tokens" title="Tokeny" kind="bar" />
      <Chart days={days} metric="cost" title="Koszt (szacunek, USD)" kind="bar" />
    </div>
  );
}
