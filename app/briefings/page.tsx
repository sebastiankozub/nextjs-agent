import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth";
import { czasPolski, listBriefings } from "../../lib/briefings-store";
import { DB_NOT_CONFIGURED, getSupabase } from "../../lib/supabase";
import ThemePicker from "../theme-picker";

// Lekcja 9, W3: historia tego, co agent zrobił sam – poranne briefingi (cron, ręcznie) i reakcje na webhook.
// Wpisy są WSPÓLNE dla wszystkich zalogowanych (bez user_id). Najpierw sesja; dopiero potem serwer czyta tabelę kluczem secret.
export const dynamic = "force-dynamic";

const LABELS: Record<string, string> = { cron: "cron", "ręcznie": "ręcznie", webhook: "webhook" };

/** Zamienia adresy http(s) w treści na linki (reszta tekstu zostaje zwykłym tekstem). */
function withLinks(text: string) {
  return text.split(/(https?:\/\/[^\s)]+)/g).map((part, i) =>
    i % 2 === 1 ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer">
        {part}
      </a>
    ) : (
      part
    ),
  );
}

export default async function BriefingsPage() {
  // Zweryfikowana sesja Supabase – bez niej na /login (proxy.ts robi to samo wcześniej).
  if (!(await getSessionUser())) redirect("/login");

  const db = getSupabase();
  const result = db ? await listBriefings(db, 20) : ({ ok: false, message: DB_NOT_CONFIGURED } as const);

  return (
    <main className="chat history briefings">
      <header className="chat-header">
        <div className="header-row">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">🌅</span>
            <div>
              <h1>Briefingi</h1>
              <p className="tagline">
                Co agent zrobił sam: poranne briefingi i reakcje na zdarzenia – 20 ostatnich, najnowsze na górze. Wpisy są wspólne dla wszystkich
                zalogowanych. Kliknij wpis, żeby rozwinąć pełną treść.
              </p>
            </div>
          </div>
          <div className="header-actions">
            <Link href="/" className="nav-link">
              ← Czat
            </Link>
            <ThemePicker />
          </div>
        </div>
      </header>

      {!result.ok ? (
        <p className="msg-error" role="alert">
          ⚠️ {result.message}
        </p>
      ) : result.rows.length === 0 ? (
        <div className="history-empty">
          <p>Jeszcze nie ma żadnego briefingu. Pierwszy powstanie z harmonogramu albo po wywołaniu npm run briefing:test / briefing:prod.</p>
        </div>
      ) : (
        <ul className="briefing-list">
          {result.rows.map((b) => (
            <li key={b.id}>
              <details className="briefing-item">
                <summary>
                  <span className="briefing-time">{czasPolski(b.created_at)}</span>
                  <span className={`card-status briefing-trigger trigger-${b.trigger_type === "ręcznie" ? "reczne" : b.trigger_type}`}>
                    {LABELS[b.trigger_type] ?? b.trigger_type}
                  </span>
                  <span className={`card-status ${b.status === "ok" ? "ok" : b.status === "błąd" ? "missing" : ""}`}>{b.status}</span>
                </summary>
                <pre className="briefing-content">{withLinks(b.content)}</pre>
              </details>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
