import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth";
import { publicMissions } from "../../lib/missions/missions";
import ThemeToggle from "../theme-toggle";
import MissionsPanel from "./missions-panel";

// Tytuł karty przeglądarki (szablon „… · StepByStep” w app/layout.tsx).
export const metadata: Metadata = { title: "Misje" };

// Lekcja 8, W2: misje – zadania od danych wejściowych do gotowego wyniku. Tylko dla zalogowanych.
export const dynamic = "force-dynamic";

export default async function MissionsPage() {
  // Zweryfikowana sesja Supabase – bez niej na /login (proxy.ts robi to samo wcześniej).
  if (!(await getSessionUser())) redirect("/login");

  return (
    <main className="chat history upload missions">
      <header className="chat-header">
        <div className="header-row">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">🎯</span>
            <div>
              <h1>Misje</h1>
              <p className="tagline">
                Wybierz misję, uzupełnij pola i uruchom. Asystent przygotuje gotowy wynik do przeczytania – niczego nie wysyła za Ciebie.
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

      {/* Do przeglądarki tylko nazwa, opis i pola – instrukcje dla modelu zostają na serwerze. */}
      <MissionsPanel missions={publicMissions()} />
    </main>
  );
}
