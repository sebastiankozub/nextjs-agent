import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth";
import { getFixedChunkConfig, listDocuments } from "../../lib/knowledge/knowledge";
import ThemeToggle from "../theme-toggle";
import UploadForm from "./upload-form";

// Tytuł karty przeglądarki (szablon „… · StepByStep” w app/layout.tsx).
export const metadata: Metadata = { title: "Moje dokumenty" };

// Lekcja 6, W2: wklejanie dokumentów do bazy wiedzy + lista dokumentów. Bez sesji – powrót do logowania.
export const dynamic = "force-dynamic";

export default async function UploadPage() {
  // Zweryfikowana sesja Supabase – bez niej na /login (proxy.ts robi to samo wcześniej).
  if (!(await getSessionUser())) redirect("/login");

  // Lista dokumentów – dopiero po sprawdzeniu sesji.
  const documents = await listDocuments();

  return (
    <main className="chat history upload">
      <header className="chat-header">
        <div className="header-row">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">📚</span>
            <div>
              <h1>Moje dokumenty</h1>
              <p className="tagline">Wklej własne notatki, np. plan treningowy albo ulubione wskazówki. Asystent odpowie na ich podstawie i poda źródło.</p>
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

      <UploadForm
        initialDocuments={documents.ok ? documents.value : []}
        initialListError={documents.ok ? null : documents.error}
        fixedChunk={getFixedChunkConfig()}
      />
    </main>
  );
}
