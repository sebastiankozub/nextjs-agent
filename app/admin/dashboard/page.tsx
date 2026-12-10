import type { Metadata } from "next";
import Link from "next/link";
import { DASHBOARD_PERIODS, loadDashboard, parsePeriod } from "../../../lib/admin-panel/data";
import { getAdminContext } from "../../../lib/admin-panel/guard";
import AdminShell, { NoAccess } from "../admin-shell";
import DashboardCharts, { ProgressChart } from "./charts";
import { PageError } from "../../ui/page-states";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panel – przegląd" };

const liczba = (n: number) => n.toLocaleString("pl-PL");
const usd = (n: number) => `$${n.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
const data = (iso: string) => new Date(iso).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" });

// Lekcja 11, W2: cztery liczby z wybranego okresu (7 albo 30 dni) i wykresy dzień po dniu.
// Kolejność: sesja → ADMIN_EMAILS → dopiero odczyt danych (konto spoza listy nie powoduje żadnego zapytania o dane).
// Okres z adresu (?okres=30) – przyjmujemy tylko 7 albo 30; dane liczy serwer, przeglądarka dostaje gotowe liczby.
export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ okres?: string }> }) {
  const { admin } = await getAdminContext("/admin/dashboard");
  const period = parsePeriod((await searchParams).okres);
  const result = admin ? await loadDashboard(period) : null;
  const range = result?.ok ? `od ${data(result.value.sinceIso)} do dziś (${period} dni, czas polski)` : "";

  return (
    <AdminShell
      current="dashboard"
      title="Przegląd"
      description="Użytkownicy, rozmowy, tokeny i koszty z wybranego okresu, dzień po dniu."
    >
      {!result ? (
        <NoAccess />
      ) : !result.ok ? (
        <PageError message={result.error} action={null} />
      ) : (
        <>
          <nav className="admin-period" aria-label="Okres">
            {DASHBOARD_PERIODS.map((p) => (
              <Link
                key={p}
                href={p === 7 ? "/admin/dashboard" : `/admin/dashboard?okres=${p}`}
                className={p === period ? "active" : ""}
                aria-current={p === period ? "true" : undefined}
              >
                {p} dni
              </Link>
            ))}
          </nav>

          <div className="admin-tiles">
            <article className="admin-tile">
              <p className="admin-tile-label">Użytkownicy</p>
              <p className="admin-tile-value">{liczba(result.value.totals.users)}</p>
              <p className="admin-tile-source">Aktywne konta (różne user_id) w api_usage, {range}.</p>
            </article>
            <article className="admin-tile">
              <p className="admin-tile-label">Rozmowy</p>
              <p className="admin-tile-value">{liczba(result.value.totals.conversations)}</p>
              <p className="admin-tile-source">Nowe wiersze w conversations (po created_at), {range}.</p>
            </article>
            <article className="admin-tile">
              <p className="admin-tile-label">Tokeny</p>
              <p className="admin-tile-value">{liczba(result.value.totals.tokens)}</p>
              <p className="admin-tile-split">
                <span>
                  wejście <b>{liczba(result.value.totals.inputTokens)}</b>
                </span>
                <span>
                  wyjście <b>{liczba(result.value.totals.outputTokens)}</b>
                </span>
              </p>
              <p className="admin-tile-source">
                input_tokens i output_tokens w api_usage ({liczba(result.value.totals.calls)} wywołań), {range}.
              </p>
            </article>
            <article className="admin-tile">
              <p className="admin-tile-label">
                Koszty <span className="admin-badge">szacunek</span>
              </p>
              {result.value.totals.cost === null ? (
                <p className="admin-tile-value is-missing">brak danych</p>
              ) : (
                <p className="admin-tile-value">{usd(result.value.totals.cost)}</p>
              )}
              {result.value.totals.unpricedCalls > 0 && (
                <p className="admin-tile-warn">
                  Bez znanego kosztu: {liczba(result.value.totals.unpricedCalls)} z {liczba(result.value.totals.calls)} wywołań
                  {result.value.totals.cost !== null && " – kwota ich nie obejmuje"}.
                </p>
              )}
              <p className="admin-tile-source">Tokeny z api_usage × ceny z lib/admin-panel/prices.ts, {range}.</p>
            </article>
          </div>
          <DashboardCharts days={result.value.days} />

          {/* Lekcja 11, W2 dla szybkich: liczby ważne dla tego produktu – czy ludzie śledzą postępy i wracają. */}
          <section className="admin-product">
            <h2>Postępy i nawyk</h2>
            <div className="admin-product-grid">
              <article className="admin-tile">
                <p className="admin-tile-label">Dziennik postępów</p>
                <p className="admin-tile-value">{liczba(result.value.product.progressEntries)}</p>
                <p className="admin-tile-split">
                  <span>
                    dodało je <b>{liczba(result.value.product.progressUsers)}</b> z{" "}
                    <b>{liczba(result.value.totals.users)}</b> aktywnych osób
                  </span>
                </p>
                <p className="admin-tile-source">Nowe wiersze w progress_entries (po created_at), {range}.</p>
              </article>
              <article className="admin-tile">
                <p className="admin-tile-label">Powracający użytkownicy</p>
                <p className="admin-tile-value">{liczba(result.value.product.returningUsers)}</p>
                <p className="admin-tile-split">
                  <span>
                    z <b>{liczba(result.value.totals.users)}</b> aktywnych osób
                  </span>
                </p>
                <p className="admin-tile-source">
                  Konta z wpisami w api_usage w co najmniej 2 różnych dniach (czas polski), {range}.
                </p>
              </article>
              <ProgressChart days={result.value.days} />
            </div>
          </section>
          <p className="admin-note">
            Dzień bez danych ma na wykresie wartość 0. Słupek kosztu znika w dniu, w którym choć jedno wywołanie nie ma ceny
            modelu („brak danych”). Ceny wpisuje się w lib/admin-panel/prices.ts.
          </p>
        </>
      )}
    </AdminShell>
  );
}
