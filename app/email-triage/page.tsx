import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth";
import ThemeToggle from "../theme-toggle";
import TriageForm from "./triage-form";

// Tytuł karty przeglądarki (szablon „… · StepByStep” w app/layout.tsx).
export const metadata: Metadata = { title: "Sortowanie maili" };

// Lekcja 8, W1: triage maili – kategoria, priorytet i szkic odpowiedzi. Tylko dla zalogowanych.
export const dynamic = "force-dynamic";

export default async function EmailTriagePage() {
  // Zweryfikowana sesja Supabase – bez niej na /login (proxy.ts robi to samo wcześniej).
  if (!(await getSessionUser())) redirect("/login");

  return (
    <main className="chat history upload triage">
      <header className="chat-header">
        <div className="header-row">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">📬</span>
            <div>
              <h1>Sortowanie maili</h1>
              <p className="tagline">
                Wklej maile oddzielone linią „---”. Asystent nada kategorię (praca, firma, hobby, sprawy osobiste, newslettery) i priorytet oraz przygotuje szkic odpowiedzi w Twoim imieniu.
                Niczego nie wysyła – szkic czytasz i kopiujesz sam.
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

      <TriageForm />
    </main>
  );
}
