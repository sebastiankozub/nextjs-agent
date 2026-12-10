"use client";

import Link from "next/link";
import { useState } from "react";
import type { UIMessage } from "ai";
import AnalysisPanel from "./analysis";
import type { OnboardingState } from "../lib/onboarding";
import AccountGuard from "./account-guard";
import ChatPanel from "./chat-panel";
import LogoutButton from "./logout-button";
import UserBadge from "./user-badge";
import ThemeToggle from "./theme-toggle";
import { PRODUCT_NAME } from "../lib/product";
import BrandSteps from "./ui/brand-steps";

// Wersje czatu. Każda ma własny endpoint; nowe wersje dopisujemy tutaj.
const CHAT_VERSIONS = [
  // Czat ujednolicony: narzędzia + streaming postępu + odpowiedź po walidacji Zod.
  { id: "chat", label: "Czat", api: "/api/agent" },
] as const;

type Mode = (typeof CHAT_VERSIONS)[number]["id"] | "analysis";

export default function Chat({
  modelId,
  initialConversationId = null,
  initialMessages = [],
  dbError = null,
  userName = null,
  userEmail = null,
  onboarding = null,
  accountName = null,
  avatarUrl = null,
  isAdmin = false,
}: {
  modelId: string | null;
  initialConversationId?: number | null;
  initialMessages?: UIMessage[];
  dbError?: string | null;
  userName?: string | null;
  /** E-mail zalogowanej osoby – ustala go serwer ze zweryfikowanej sesji. */
  userEmail?: string | null;
  /** Pierwsze wejście (lekcja 7): etap pytań powitalnych z profilu. */
  onboarding?: OnboardingState | null;
  /** Imię i zdjęcie z konta Google (lekcja 7, W3) – ustala je serwer z sesji. */
  accountName?: string | null;
  avatarUrl?: string | null;
  /** Lekcja 10: administrator (ADMIN_EMAILS, sprawdza serwer) – widzi link do bazy wiedzy firmy. */
  isAdmin?: boolean;
}) {
  const [mode, setMode] = useState<Mode>("chat");
  const [headerSlot, setHeaderSlot] = useState<HTMLDivElement | null>(null);

  return (
    <main className="chat">
      <AccountGuard userEmail={userEmail} />
      {/* Nagłówek przyklejony u góry razem z zakładkami trybu – nie odjeżdżają przy przewijaniu. */}
      <header className="chat-header">
        {/* Rząd 1: logo i nazwa po lewej, motyw i konto po prawej (blisko nazwy, zawsze u góry). */}
        <div className="header-row header-top">
          <div className="brand brand-compact">
            <span className="brand-mark" aria-hidden="true"><BrandSteps /></span>
            <div>
              <h1>{PRODUCT_NAME}</h1>
              {/* Nazwa modelu (bez klucza) – tylko dla administratora (do porównywania testów);
                  zwykły użytkownik nie musi znać nazw technicznych (uwaga 2 z lekcji 11). */}
              {isAdmin && <p className="model-id">model: {modelId ?? "brak konfiguracji modelu"}</p>}
            </div>
          </div>
          <div className="header-account">
            <ThemeToggle />
            <UserBadge name={accountName} email={userEmail} avatarUrl={avatarUrl} />
            <LogoutButton />
          </div>
        </div>

        {/* Rząd 2–3: wszystkie strony widoczne, zawijają się zamiast wychodzić poza ekran. */}
        <nav className="header-nav" aria-label="Strony">
          <Link href="/profile" className="nav-link">
            <span className="nav-ico" aria-hidden="true">🧠</span> Profil
          </Link>
          <Link href="/postepy" className="nav-link">
            <span className="nav-ico" aria-hidden="true">📈</span> Postępy
          </Link>
          <Link href="/history" className="nav-link">
            <span className="nav-ico" aria-hidden="true">🗂</span> Historia
          </Link>
          <Link href="/misje" className="nav-link">
            <span className="nav-ico" aria-hidden="true">🎯</span> Misje
          </Link>
          <Link href="/email-triage" className="nav-link">
            <span className="nav-ico" aria-hidden="true">📬</span> Sortowanie maili
          </Link>
          {isAdmin && (
            <Link href="/briefings" className="nav-link">
              <span className="nav-ico" aria-hidden="true">🌅</span> Poranne podsumowania
            </Link>
          )}
          <Link href="/upload" className="nav-link">
            <span className="nav-ico" aria-hidden="true">📚</span> Moje dokumenty
          </Link>
          {isAdmin && (
            <Link href="/baza-firmy" className="nav-link">
              <span className="nav-ico" aria-hidden="true">🏢</span> Dokumenty firmy
            </Link>
          )}
          {/* Lekcja 11: jeden link do panelu (przegląd, użytkownicy, bezpieczeństwo) – tylko dla administratora. */}
          {isAdmin && (
            <Link href="/admin/dashboard" className="nav-link">
              <span className="nav-ico" aria-hidden="true">🧭</span> Panel
            </Link>
          )}
          <Link href="/dashboard" className="nav-link">
            <span className="nav-ico" aria-hidden="true">✈</span> Asystent podróży
          </Link>
        </nav>

      <div className="modes-row">
      <nav className="modes" aria-label="Tryb">
        {CHAT_VERSIONS.map((version) => (
          <button
            key={version.id}
            type="button"
            className={mode === version.id ? "active" : ""}
            onClick={() => setMode(version.id)}
          >
            {version.label}
          </button>
        ))}
        <button
          type="button"
          className={mode === "analysis" ? "active" : ""}
          onClick={() => setMode("analysis")}
        >
          Sprawdź wiadomość
        </button>
      </nav>
      {/* Miejsce na przycisk „Nowa rozmowa” – wstawia go panel czatu (portal), więc nie przewija się z rozmową. */}
      <div className="modes-slot" ref={setHeaderSlot} />
      </div>
      </header>

      {/* Panele czatu zostają zamontowane (ukryte), żeby rozmowy nie znikały przy przełączaniu. */}
      {CHAT_VERSIONS.map((version) => (
        <div key={version.id} hidden={mode !== version.id}>
          <ChatPanel
            id={version.id}
            api={version.api}
            allowImages
            initialConversationId={initialConversationId}
            initialMessages={initialMessages}
            initialDbError={dbError}
            initialUserName={userName}
            initialOnboarding={onboarding}
            headerSlot={mode === version.id ? headerSlot : null}
          />
        </div>
      ))}

      {mode === "analysis" && <AnalysisPanel />}
    </main>
  );
}
