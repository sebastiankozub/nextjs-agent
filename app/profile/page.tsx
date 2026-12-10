import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth";
import { parseParam } from "../../lib/onboarding";
import { getProfile } from "../../lib/profile";
import { listProgress } from "../../lib/progress";
import { summarize, warsawToday } from "../../lib/progress-stats";
import ThemeToggle from "../theme-toggle";
import ProfileEditor from "./profile-editor";
import { PageError } from "../ui/page-states";

// Tytuł karty przeglądarki (szablon „… · StepByStep” w app/layout.tsx).
export const metadata: Metadata = { title: "Profil" };

// Lekcja 5, W3 (Standard): to, co agent wie o użytkowniku – do poprawienia albo usunięcia.
// Najpierw sesja: bez niej powrót do logowania, a baza nie jest nawet pytana.
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  // Zweryfikowana sesja Supabase – bez niej na /login (proxy.ts robi to samo wcześniej).
  if (!(await getSessionUser())) redirect("/login");

  const result = await getProfile();

  // Przy parametrach hobby liczby pochodzą z dziennika postępów (profil ich nie przechowuje).
  const tracked: Record<string, string> = {};
  if (result.ok) {
    const journal = await listProgress();
    const summaries = journal.ok ? summarize(journal.value, warsawToday()) : [];
    const { preferences } = result.value;
    for (const key of Object.keys(preferences)) {
      const param = parseParam(key, preferences);
      if (!param) continue;
      const s = summaries.find((x) => x.hobby === param.hobby && x.parametr === param.metric);
      const num = (n: number) => `${n.toLocaleString("pl-PL")} ${s?.jednostka ?? ""}`.trim();
      tracked[key] = !journal.ok
        ? "nie udało się odczytać dziennika"
        : s
          ? `ten tydzień: ${num(s.tenTydzien.suma)} · ostatnio: ${num(s.ostatniWynik.wartosc)}`
          : "brak wyników – napisz w czacie, co udało Ci się zrobić";
    }
  }

  return (
    <main className="chat history profile">
      <header className="chat-header">
        <div className="header-row">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">🧠</span>
            <div>
              <h1>Profil</h1>
              <p className="tagline">To, co asystent o Tobie pamięta. Możesz to poprawić albo usunąć.</p>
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

      {result.ok ? (
        <ProfileEditor initial={result.value} tracked={tracked} />
      ) : (
        <PageError title="Nie udało się wczytać profilu" message={result.error} />
      )}
    </main>
  );
}
