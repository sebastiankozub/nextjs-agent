import { getAdminContext } from "../../../lib/admin-panel/guard";
import { loadSecurityReport } from "../../../lib/security/admin-report";
import AdminShell, { NoAccess } from "../admin-shell";
import { PageError } from "../../ui/page-states";

export const dynamic = "force-dynamic";
export const metadata = { title: "Panel – bezpieczeństwo" };

const czasPolski = (iso: string) => new Date(iso).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" });
const liczba = (n: number) => n.toLocaleString("pl-PL");
function doOdnowienia(iso: string): string {
  const min = Math.max(1, Math.ceil((Date.parse(iso) - Date.now()) / 60_000));
  return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`;
}

// Lekcja 10, W3: panel bezpieczeństwa. Rolę (ADMIN_EMAILS) sprawdza serwer ZANIM odczyta dane;
// pozostali widzą „Brak dostępu”, a próba trafia do security_events.
// Lekcja 11, W2: strona jest częścią wspólnego panelu (AdminShell); sprawdzenie dostępu – getAdminContext.
export default async function SecurityPage() {
  const { admin } = await getAdminContext("/admin/security");
  const report = admin ? await loadSecurityReport() : null;

  return (
    <AdminShell
      current="security"
      title="Bezpieczeństwo"
      description="Zdarzenia bezpieczeństwa, alerty limitów i zużycie tokenów (dzień od północy czasu polskiego)."
    >
      {!report ? (
        <NoAccess />
      ) : !report.ok ? (
        <PageError message={report.error} action={null} />
      ) : (
        <>
          <p className="tagline">
            Bieżący dzień liczony od {czasPolski(report.value.dayStart)} (czas polski). Limit dzienny odnowi się{" "}
            {czasPolski(report.value.resetAt)} – za {doOdnowienia(report.value.resetAt)}.
          </p>

          <section>
            <h2>Alerty – 80% dziennego limitu</h2>
            {report.value.warnings.length === 0 ? (
              <p>Nikt nie zużył dziś 80% limitu ({liczba(Math.round(report.value.dailyLimit * 0.8))} tokenów).</p>
            ) : (
              <ul>
                {report.value.warnings.map((w) => (
                  <li key={w.email}>
                    {w.percent >= 100 ? "⛔" : "🟠"} {w.email}: {liczba(w.total)} tokenów ({w.percent}% limitu)
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2>Alerty – kto dziś przekroczył limit</h2>
            {report.value.alerts.length === 0 ? (
              <p>Dziś nikt nie przekroczył limitu.</p>
            ) : (
              <div className="mission-table-wrap">
                <table className="mission-table">
                  <thead>
                    <tr>
                      <th>Użytkownik</th>
                      <th>Rodzaj limitu</th>
                      <th>Zapisane zdarzenia</th>
                      <th>Ostatnio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.value.alerts.map((a) => (
                      <tr key={a.email}>
                        <td>⚠️ {a.email}</td>
                        <td>{a.kinds.join(", ")}</td>
                        <td>{a.count}</td>
                        <td>{czasPolski(a.last)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <h2>Top użytkowników – tokeny dziś (limit {liczba(report.value.dailyLimit)})</h2>
            {report.value.topUsers.length === 0 ? (
              <p>Dziś nikt jeszcze nie używał modelu.</p>
            ) : (
              <div className="mission-table-wrap">
                <table className="mission-table">
                  <thead>
                    <tr>
                      <th>Użytkownik</th>
                      <th>Tokeny razem</th>
                      <th>Wejście</th>
                      <th>Wyjście</th>
                      <th>Wywołania</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.value.topUsers.map((u) => (
                      <tr key={u.email}>
                        <td>{u.email}</td>
                        <td>
                          {liczba(u.total)}
                          {u.total >= report.value.dailyLimit ? " ⛔" : ""}
                        </td>
                        <td>{liczba(u.input)}</td>
                        <td>{liczba(u.output)}</td>
                        <td>{u.calls}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <h2>Logi – 50 ostatnich zdarzeń</h2>
            {report.value.events.length === 0 ? (
              <p>Brak zdarzeń.</p>
            ) : (
              <div className="mission-table-wrap">
                <table className="mission-table">
                  <thead>
                    <tr>
                      <th>Czas (PL)</th>
                      <th>Użytkownik</th>
                      <th>Rodzaj</th>
                      <th>Powód</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.value.events.map((e) => (
                      <tr key={e.id}>
                        <td>{czasPolski(e.created_at)}</td>
                        <td>{e.user_email ?? "–"}</td>
                        <td>{e.kind}</td>
                        <td>{e.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </AdminShell>
  );
}
