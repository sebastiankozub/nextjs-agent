import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "../../lib/admin";
import { getSessionUser } from "../../lib/auth";
import { logSecurityEvent, SECURITY_KINDS } from "../../lib/security/events";
import { czasPolski, listBriefings } from "../../lib/briefing/briefings-store";
import { DB_NOT_CONFIGURED, getSupabase } from "../../lib/supabase/supabase";
import ThemeToggle from "../theme-toggle";
import { EmptyState, PageError } from "../ui/page-states";

// Tytuł karty przeglądarki (szablon „… · StepByStep” w app/layout.tsx).
export const metadata: Metadata = { title: "Poranne podsumowania" };

// Lekcja 9, W3: historia tego, co agent zrobił sam – poranne briefingi (cron, ręcznie) i reakcje na webhook.
// Wpisy są wspólne (bez user_id) – od lekcji 10 widzi je tylko administrator (ADMIN_EMAILS). Najpierw sesja; dopiero potem serwer czyta tabelę kluczem secret.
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
  const user = await getSessionUser();
  if (!user) redirect("/login");
  // Lekcja 10 (audyt, poz. 3): briefingi i reakcje na webhooki tylko dla administratora (ADMIN_EMAILS).
  // Rolę sprawdzamy PRZED odczytem tabeli; pozostali widzą „Brak dostępu”, a próba trafia do security_events.
  const admin = isAdmin(user);
  if (!admin) await logSecurityEvent(user, SECURITY_KINDS.admin, "strona /briefings");

  const db = getSupabase();
  const result = !admin
    ? ({ ok: false, message: "Brak dostępu. Ta strona jest tylko dla administratora." } as const)
    : db
      ? await listBriefings(db, 20)
      : ({ ok: false, message: DB_NOT_CONFIGURED } as const);

  return (
    <main className="chat history briefings">
      <header className="chat-header">
        <div className="header-row">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">🌅</span>
            <div>
              <h1>Poranne podsumowania</h1>
              <p className="tagline">
                Co asystent przygotował sam: poranne podsumowania i reakcje na zdarzenia, 20 ostatnich. Kliknij wpis, żeby
                zobaczyć całą treść.
              </p>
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

      {!result.ok ? (
        <PageError title={admin ? "Nie udało się wczytać briefingów" : "Brak dostępu"} message={result.message} />
      ) : result.rows.length === 0 ? (
        <EmptyState title="Nie ma jeszcze żadnego briefingu">
          Pierwszy poranny briefing pojawi się tutaj po najbliższym zaplanowanym uruchomieniu. Reakcje na zdarzenia
          zobaczysz tu zaraz po ich nadejściu.
        </EmptyState>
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
