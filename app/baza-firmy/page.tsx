import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "../../lib/admin";
import { getSessionUser } from "../../lib/auth";
import { logSecurityEvent, SECURITY_KINDS } from "../../lib/security/events";
import { getFixedChunkConfig, listDocuments } from "../../lib/knowledge";
import ThemePicker from "../theme-picker";
import UploadForm from "../upload/upload-form";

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
              <h1>Baza wiedzy firmy</h1>
              <p className="tagline">
                Dokumenty wspólne dla wszystkich użytkowników (agent szuka w nich obok osobistej bazy wiedzy). Dodaje je tylko administrator.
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

      {!documents ? (
        <p className="msg-error" role="alert">
          ⚠️ Brak dostępu. Ta strona jest tylko dla administratora.
        </p>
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
