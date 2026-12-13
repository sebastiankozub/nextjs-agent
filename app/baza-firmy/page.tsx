import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "../../lib/admin";
import { getSessionUser } from "../../lib/auth";
import { logSecurityEvent, SECURITY_KINDS } from "../../lib/security/events";
import { getFixedChunkConfig, listDocuments } from "../../lib/knowledge/knowledge";
import ThemeToggle from "../theme-toggle";
import UploadForm from "../upload/upload-form";
import { PageError } from "../ui/page-states";

// Tytuł karty przeglądarki (szablon „… · StepByStep” w app/layout.tsx).
export const metadata: Metadata = { title: "Dokumenty firmy" };

export const dynamic = "force-dynamic";

// Lekcja 10: baza wiedzy firmy – wspólna dla wszystkich zalogowanych, dokumenty dodaje tylko administrator.
// Rolę sprawdza serwer (ADMIN_EMAILS) ZANIM odczyta dane; pozostali widzą „Brak dostępu”.
export default async function CompanyKnowledgePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const admin = isAdmin(user);
  if (!admin) await logSecurityEvent(user, SECURITY_KINDS.admin, "strona /baza-firmy");
  const documents = admin ? await listDocuments("admin") : null;

  return (
    <main className="chat history upload">
      <header className="chat-header">
        <div className="header-row">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">🏢</span>
            <div>
              <h1>Dokumenty firmy</h1>
              <p className="tagline">
                Dokumenty wspólne dla wszystkich użytkowników (agent szuka w nich obok Twoich dokumentów). Dodaje je tylko administrator.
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

      {!documents ? (
        <PageError title="Brak dostępu" message="Ta strona jest tylko dla administratora." />
      ) : (
        <UploadForm
          apiBase="/api/knowledge/admin"
          initialDocuments={documents.ok ? documents.value : []}
          initialListError={documents.ok ? null : documents.error}
          fixedChunk={getFixedChunkConfig()}
        />
      )}
    </main>
  );
}
