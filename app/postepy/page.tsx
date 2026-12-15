import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth";
import { listProgress } from "../../lib/progress";
import { buildCards, warsawToday, type ProgressSummary, type WeekStats } from "../../lib/progress-stats";
import ThemeToggle from "../theme-toggle";
import ProgressChart from "./progress-chart";
import { EmptyState, PageError } from "../ui/page-states";

// Tytuł karty przeglądarki (szablon „… · StepByStep” w app/layout.tsx).
export const metadata: Metadata = { title: "Moje postępy" };

// Dziennik postępów, etap 2: karta dla każdego parametru, wykres dla każdego elementu (utworu, trasy…). Wpisy dodaje się i usuwa w czacie.
// Najpierw sesja: bez niej powrót do logowania, a baza nie jest nawet pytana.
export const dynamic = "force-dynamic";

const dataPl = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("pl-PL", { timeZone: "UTC" });

export default async function ProgressPage() {
  if (!(await getSessionUser())) redirect("/login");

  const result = await listProgress();
  const entries = result.ok ? result.value : [];
  // Karta = parametr hobby; w karcie osobny wykres dla każdego elementu (utworu, trasy…).
  const cards = buildCards(entries, warsawToday());

  return (
    <main className="chat history progress">
      <header className="chat-header">
        <div className="header-row">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">📈</span>
            <div>
              <h1>Moje postępy</h1>
              <p className="tagline">Wyniki zapisane w rozmowach z asystentem. Widzisz tylko swoje.</p>
            </div>
          </div>
          <div className="header-actions">
            <Link href="/" className="nav-link">
              ← Czat
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {!result.ok && <PageError title="Nie udało się wczytać postępów" message={result.error} />}

      {result.ok && entries.length === 0 && (
        <EmptyState title="Nie ma tu jeszcze wyników" action={{ href: "/", label: "Przejdź do czatu" }}>
          Napisz w czacie, co udało Ci się zrobić, na przykład „Dziś 5 km biegu”. Asystent zapisze wynik, a tutaj zobaczysz
          go na wykresie.
        </EmptyState>
      )}

      {cards.map((card) => {
        const unit = card.unit;
        const title = `${card.hobby} – ${card.metric}${unit ? ` (${unit})` : ""}`;
        const week = (w: WeekStats) =>
          w.srednia === null
            ? "brak wpisów"
            : `suma ${w.suma.toLocaleString("pl-PL")} ${unit}, średnia ${w.srednia.toLocaleString("pl-PL")} ${unit}`;
        const weeks = (s: ProgressSummary) => (
          <dl>
            <dt>Ten tydzień</dt>
            <dd>{week(s.tenTydzien)}</dd>
            <dt>Poprzedni tydzień</dt>
            <dd>{week(s.poprzedniTydzien)}</dd>
            <dt>Łącznie</dt>
            <dd>{week(s.lacznie)}</dd>
          </dl>
        );
        // Tylko wpisy ogólne (bez elementów) – jak dawniej: jeden wykres na kartę.
        const split = card.series.length > 1 || Boolean(card.series[0]?.element);
        return (
          <section key={title} className="progress-card">
            <h2>{title}</h2>
            {split ? (
              <>
                <h3>Razem ({card.series.length} {card.series.length === 1 ? "pozycja" : "pozycje"})</h3>
                {weeks(card.razem)}
                {/* Suma wszystkich elementów: np. cały czas na pianinie, niezależnie od utworu. */}
                <ProgressChart
                  label={`${title}: razem`}
                  unit={unit}
                  points={card.series.flatMap((x) => x.entries).map(({ id, date, value }) => ({ id, date, value }))}
                />
              </>
            ) : (
              weeks(card.series[0].summary)
            )}
            {card.series.map((series) => {
              const label = series.element || (split ? "ogólnie (bez konkretnego elementu)" : "");
              const chartLabel = label ? `${title}: ${label}` : title;
              return (
                <div key={series.element || "-"} className="progress-series">
                  {split && <h3>{label}</h3>}
                  {split && weeks(series.summary)}
                  <ProgressChart
                    label={chartLabel}
                    unit={unit}
                    points={series.entries.map(({ id, date, value }) => ({ id, date, value }))}
                  />
                  <details>
                    <summary>Wszystkie wpisy ({series.entries.length})</summary>
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">Data</th>
                          <th scope="col">Wynik</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...series.entries].reverse().map((e) => (
                          <tr key={e.id}>
                            <td>{dataPl(e.date)}</td>
                            <td>
                              {e.value.toLocaleString("pl-PL")} {unit}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                </div>
              );
            })}
          </section>
        );
      })}
    </main>
  );
}
