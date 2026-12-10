import Link from "next/link";
import { PRODUCT_NAME } from "../../lib/product";
import ThemeToggle from "../theme-toggle";
import "./admin.css";
import { PageError } from "../ui/page-states";
import BrandSteps from "../ui/brand-steps";

// Lekcja 11, W2: wspólna rama panelu (/admin/dashboard, /admin/users, /admin/security).
// Sama rama nie czyta danych i nie sprawdza dostępu – robi to każda strona na serwerze (getAdminContext).

const LINKS = [
  { href: "/admin/dashboard", id: "dashboard", label: "Przegląd" },
  { href: "/admin/users", id: "users", label: "Użytkownicy" },
  { href: "/admin/security", id: "security", label: "Bezpieczeństwo" },
] as const;

export type AdminSection = (typeof LINKS)[number]["id"];

export default function AdminShell({
  current,
  title,
  description,
  children,
}: {
  current: AdminSection;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <main className="admin">
      <header className="admin-top">
        <Link href="/" className="admin-brand">
          <span className="admin-mark" aria-hidden="true">
            <BrandSteps />
          </span>
          <span>
            {PRODUCT_NAME} <span className="admin-brand-sub">· Panel</span>
          </span>
        </Link>
        <div className="admin-top-actions">
          <Link href="/" className="nav-link">
            ← Czat
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <nav className="admin-nav" aria-label="Panel administratora">
        {LINKS.map((l) => (
          <Link key={l.id} href={l.href} className={l.id === current ? "active" : ""} aria-current={l.id === current ? "page" : undefined}>
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="admin-head">
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </main>
  );
}

/** Wspólny komunikat dla konta spoza ADMIN_EMAILS (strona nie czyta wtedy żadnych danych). */
export function NoAccess() {
  return (
    <PageError
      title="Brak dostępu"
      message="Ta strona jest tylko dla administratora. Jeśli to pomyłka, poproś administratora o dopisanie Twojego adresu."
    />
  );
}
