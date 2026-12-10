import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth";
import { listProgress } from "../../lib/progress";
import { groupEntries, summarize, warsawToday, type WeekStats } from "../../lib/progress-stats";
import ThemeToggle from "../theme-toggle";
import ProgressChart from "./progress-chart";
import { EmptyState, PageError } from "../ui/page-states";

// Tytuł karty przeglądarki (szablon „… · StepByStep” w app/layout.tsx).
export const metadata: Metadata = { title: "Moje postępy" };

// Dziennik postępów, etap 2: wykres dla każdego parametru. Wpisy dodaje się i usuwa w czacie.
// Najpierw sesja: bez niej powrót do logowania, a baza nie jest nawet pytana.
export const dynamic = "force-dynamic";

const dataPl = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("pl-PL", { timeZone: "UTC" });

export default async function ProgressPage() {
  if (!(await getSessionUser())) redirect("/login");

  const result = await listProgress();
  const entries = result.ok ? result.value : [];
  const groups = groupEntries(entries);
  const summaries = summarize(entries, warsawToday()); // ta sama kolejność co groups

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

      {groups.map((group, i) => {
        const s = summaries[i];
        const unit = s.jednostka;
        const title = `${s.hobby} – ${s.parametr}${unit ? ` (${unit})` : ""}`;
        const week = (w: WeekStats) =>
          w.srednia === null
            ? "brak wpisów"
            : `suma ${w.suma.toLocaleString("pl-PL")} ${unit}, średnia ${w.srednia.toLocaleString("pl-PL")} ${unit}`;
        return (
          <section key={title} className="progress-card">
            <h2>{title}</h2>
            <dl>
              <dt>Ten tydzień</dt>
              <dd>{week(s.tenTydzien)}</dd>
              <dt>Poprzedni tydzień</dt>
              <dd>{week(s.poprzedniTydzien)}</dd>
            </dl>
            <ProgressChart
              label={title}
              unit={unit}
              points={group.map(({ id, date, value }) => ({ id, date, value }))}
            />
            <details>
              <summary>Wszystkie wpisy ({group.length})</summary>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Data</th>
                    <th scope="col">Wynik</th>
                  </tr>
                </thead>
                <tbody>
                  {[...group].reverse().map((e) => (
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
          </section>
        );
      })}
    </main>
  );
}
