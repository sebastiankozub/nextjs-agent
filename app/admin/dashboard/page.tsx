import type { Metadata } from "next";
import { loadDashboard } from "../../../lib/admin-panel/data";
import { getAdminContext } from "../../../lib/admin-panel/guard";
import AdminShell, { NoAccess } from "../admin-shell";
import DashboardCharts from "./charts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panel – przegląd" };

const liczba = (n: number) => n.toLocaleString("pl-PL");
const usd = (n: number) => `$${n.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
const data = (iso: string) => new Date(iso).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" });

// Lekcja 11, W2: cztery liczby z ostatnich 7 dni i wykresy dzień po dniu.
// Kolejność: sesja → ADMIN_EMAILS → dopiero odczyt danych (konto spoza listy nie powoduje żadnego zapytania o dane).
export default async function AdminDashboardPage() {
  const { admin } = await getAdminContext("/admin/dashboard");
  const result = admin ? await loadDashboard() : null;
  const period = result?.ok ? `od ${data(result.value.sinceIso)} do dziś (7 dni, czas polski)` : "";

  return (
    <AdminShell current="dashboard" title="Przegląd" description="Użytkownicy, rozmowy, tokeny i koszty z ostatnich 7 dni, dzień po dniu.">
      {!result ? (
        <NoAccess />
      ) : !result.ok ? (
        <p className="msg-error" role="alert">
          ⚠️ {result.error}
        </p>
      ) : (
        <>
          <div className="admin-tiles">
            <article className="admin-tile">
              <p className="admin-tile-label">Użytkownicy</p>
              <p className="admin-tile-value">{liczba(result.value.totals.users)}</p>
              <p className="admin-tile-source">
                Aktywne konta (różne user_id) w api_usage, {period}.
              </p>
            </article>
            <article className="admin-tile">
              <p className="admin-tile-label">Rozmowy</p>
              <p className="admin-tile-value">{liczba(result.value.totals.conversations)}</p>
              <p className="admin-tile-source">Nowe wiersze w conversations (po created_at), {period}.</p>
            </article>
            <article className="admin-tile">
              <p className="admin-tile-label">Tokeny</p>
              <p className="admin-tile-value">{liczba(result.value.totals.tokens)}</p>
              <p className="admin-tile-source">
                Suma input_tokens + output_tokens w api_usage ({liczba(result.value.totals.calls)} wywołań), {period}.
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
              <p className="admin-tile-source">
                Tokeny z api_usage × ceny z lib/admin-panel/prices.ts, {period}.
                {result.value.totals.unpricedCalls > 0 &&
                  ` ${liczba(result.value.totals.unpricedCalls)} wywołań bez ceny modelu – nie są wliczone.`}
              </p>
            </article>
          </div>
          <DashboardCharts days={result.value.days} />
          <p className="admin-note">
            Dzień bez danych ma na wykresie wartość 0. Słupek kosztu znika w dniu, w którym choć jedno wywołanie nie ma ceny
            modelu („brak danych”). Ceny wpisuje się w lib/admin-panel/prices.ts.
          </p>
        </>
      )}
    </AdminShell>
  );
}
