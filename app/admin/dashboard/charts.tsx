"use client";

// Wykresy panelu (Recharts działa w przeglądarce). Dostaje gotowe liczby policzone na serwerze – żadnych kluczy ani zapytań.
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DayPoint } from "../../../lib/admin-panel/data";

const liczba = (n: number) => n.toLocaleString("pl-PL");
const usd = (n: number) => `$${n.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
const dzien = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("pl-PL", { day: "numeric", month: "short", timeZone: "UTC" });
};

const tick = { fill: "var(--muted)", fontSize: 12 };
const tooltipStyle = { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--text)" };
const margin = { top: 8, right: 12, bottom: 0, left: 0 };

function Axes({ format, decimals = false }: { format: (n: number) => string; decimals?: boolean }) {
  return (
    <>
      <CartesianGrid stroke="var(--border)" vertical={false} />
      {/* Przy 30 dniach etykiety się rozrzedzają (minTickGap), ale każdy dzień ma swój punkt/słupek. */}
      <XAxis dataKey="day" tick={tick} stroke="var(--border)" tickLine={false} minTickGap={16} />
      <YAxis tick={tick} axisLine={false} tickLine={false} width={56} allowDecimals={decimals} tickFormatter={(v) => format(Number(v))} />
    </>
  );
}

function Card({ title, children }: { title: string; children: React.ReactElement }) {
  return (
    <div className="admin-chart" role="img" aria-label={`Wykres: ${title}`}>
      <h2>{title}</h2>
      <ResponsiveContainer width="100%" height={220}>
        {children}
      </ResponsiveContainer>
    </div>
  );
}

/** Wpisy w dzienniku postępów dzień po dniu (piąta metryka). */
export function ProgressChart({ days }: { days: DayPoint[] }) {
  const data = days.map((d) => ({ day: dzien(d.key), value: d.progressEntries }));
  return (
    <Card title="Wpisy w dzienniku postępów">
      <BarChart data={data} margin={margin}>
        {Axes({ format: liczba })}
        <Tooltip
          contentStyle={tooltipStyle}
          cursor={{ fill: "var(--accent-soft)", opacity: 0.5 }}
          formatter={(v) => [liczba(Number(v)), "Wpisy"]}
        />
        <Bar dataKey="value" fill="var(--accent-btn)" radius={[6, 6, 0, 0]} />
      </BarChart>
    </Card>
  );
}

export default function DashboardCharts({ days }: { days: DayPoint[] }) {
  const data = days.map((d) => ({ ...d, day: dzien(d.key) }));
  const show = (format: (n: number) => string, name: string) => (v: unknown) =>
    [v === null || v === undefined ? "brak danych" : format(Number(v)), name] as [string, string];

  return (
    <div className="admin-charts">
      <Card title="Aktywni użytkownicy">
        <LineChart data={data} margin={margin}>
          {Axes({ format: liczba })}
          <Tooltip contentStyle={tooltipStyle} formatter={show(liczba, "Użytkownicy")} />
          <Line type="linear" dataKey="users" stroke="var(--accent)" strokeWidth={3} dot={{ r: 3, fill: "var(--accent)" }} />
        </LineChart>
      </Card>

      <Card title="Nowe rozmowy">
        <BarChart data={data} margin={margin}>
          {Axes({ format: liczba })}
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--accent-soft)", opacity: 0.5 }} formatter={show(liczba, "Rozmowy")} />
          <Bar dataKey="conversations" fill="var(--accent-btn)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </Card>

      <Card title="Tokeny: wejście i wyjście">
        <BarChart data={data} margin={margin}>
          {Axes({ format: liczba })}
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--accent-soft)", opacity: 0.5 }} formatter={(v, name) => [liczba(Number(v)), String(name)]} />
          <Legend wrapperStyle={{ fontSize: 12, color: "var(--muted)" }} />
          <Bar dataKey="inputTokens" name="wejście" stackId="t" fill="var(--accent-btn)" />
          <Bar dataKey="outputTokens" name="wyjście" stackId="t" fill="var(--lp-sun, #f2c14e)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </Card>

      <Card title="Koszt (szacunek, USD)">
        <BarChart data={data} margin={margin}>
          {Axes({ format: usd, decimals: true })}
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--accent-soft)", opacity: 0.5 }} formatter={show(usd, "Koszt")} />
          <Bar dataKey="cost" fill="var(--accent-btn)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </Card>
    </div>
  );
}
