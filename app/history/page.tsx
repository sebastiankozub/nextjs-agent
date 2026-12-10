import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth";
import { listConversations } from "../../lib/conversations";
import ThemeToggle from "../theme-toggle";
import DeleteConversationButton from "./delete-button";
import { EmptyState, PageError } from "../ui/page-states";

// Tytuł karty przeglądarki (szablon „… · StepByStep” w app/layout.tsx).
export const metadata: Metadata = { title: "Historia rozmów" };

// Lekcja 5, W2 (Standard): lista zapisanych rozmów – jak pasek boczny w ChatGPT.
// Najpierw sesja: bez niej powrót do logowania, a baza nie jest nawet pytana.
export const dynamic = "force-dynamic";

function plural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one;
  const last = n % 10;
  const lastTwo = n % 100;
  return last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many;
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", dateStyle: "medium", timeStyle: "short" });

export default async function HistoryPage() {
  // Zweryfikowana sesja Supabase – bez niej na /login (proxy.ts robi to samo wcześniej).
  if (!(await getSessionUser())) redirect("/login");

  const result = await listConversations();

  return (
    <main className="chat history">
      <header className="chat-header">
        <div className="header-row">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">🗂</span>
            <div>
              <h1>Historia rozmów</h1>
              <p className="tagline">Twoje zapisane rozmowy, najnowsze na górze. Kliknij rozmowę, żeby do niej wrócić.</p>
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

      <div className="chat-toolbar">
        <Link href="/?nowa=1" className="nav-link">
          ＋ Nowa rozmowa
        </Link>
      </div>

      {!result.ok ? (
        <PageError message={result.error} />
      ) : result.value.length === 0 ? (
        <EmptyState title="Nie masz jeszcze zapisanych rozmów" action={{ href: "/?nowa=1", label: "Zacznij pierwszą rozmowę" }}>
          Każda rozmowa z asystentem zapisuje się tutaj. Zacznij od jednego pytania, na przykład o to, co warto śledzić w
          Twoim hobby.
        </EmptyState>
      ) : (
        <ul className="history-list">
          {result.value.map((c) => (
            <li key={c.id} className="history-row">
              <Link href={`/?rozmowa=${c.id}`} className="history-item">
                <span className="history-title">{c.title}</span>
                <span className="history-meta">
                  {formatDate(c.createdAt)} · {c.messageCount}{" "}
                  {plural(c.messageCount, "wiadomość", "wiadomości", "wiadomości")}
                </span>
              </Link>
              <DeleteConversationButton id={c.id} title={c.title} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
