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
import ThemePicker from "./theme-picker";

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
        <div className="header-row">
          {/* Logo i nazwa w jednej linii; opis niżej na całą szerokość – mniej miejsca w pionie. */}
          <div className="brand brand-compact">
            <span className="brand-mark" aria-hidden="true">✦</span>
            <h1>Studio Nova</h1>
          </div>
          <div className="header-desc">
            <p className="tagline">Asystent obsługi klientów: szkice odpowiedzi, analiza wiadomości i zdjęć, sprawdzanie danych.</p>
            {/* Nazwa modelu (bez klucza) z konfiguracji serwera — do porównywania testów. */}
            <p className="model-id">model: {modelId ?? "brak konfiguracji modelu"}</p>
          </div>
          <div className="header-actions">
            <Link href="/profile" className="nav-link">
            🧠 Profil
          </Link>
          <Link href="/postepy" className="nav-link">
              📈 Postępy
            </Link>
          <Link href="/history" className="nav-link">
              🗂 Historia
            </Link>
            <Link href="/misje" className="nav-link">
              🎯 Misje
            </Link>
            <Link href="/email-triage" className="nav-link">
              📬 Triage
            </Link>
            {isAdmin && (
              <Link href="/briefings" className="nav-link">
                🌅 Briefingi
              </Link>
            )}
            <Link href="/upload" className="nav-link">
              📚 Baza wiedzy
            </Link>
            {isAdmin && (
              <Link href="/baza-firmy" className="nav-link">
                🏢 Baza firmy
              </Link>
            )}
            {/* Lekcja 11: jeden link do panelu (przegląd, użytkownicy, bezpieczeństwo) – tylko dla administratora. */}
            {isAdmin && (
              <Link href="/admin/dashboard" className="nav-link">
                🧭 Panel
              </Link>
            )}
            <Link href="/dashboard" className="nav-link">
              ✈ Asystent podróży
            </Link>
            <ThemePicker />
            <UserBadge name={accountName} email={userEmail} avatarUrl={avatarUrl} />
            <LogoutButton />
          </div>
        </div>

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
          Analiza wiadomości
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
