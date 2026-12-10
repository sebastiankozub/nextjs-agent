import type { Metadata } from "next";
import { isAdminEmail } from "../../../lib/admin";
import { loadUsers } from "../../../lib/admin-panel/data";
import { getAdminContext } from "../../../lib/admin-panel/guard";
import AdminShell, { NoAccess } from "../admin-shell";
import UsersTable from "./users-table";
import { PageError } from "../../ui/page-states";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panel – użytkownicy" };

// Lekcja 11, W2: lista kont z Supabase Auth + liczby z api_usage, conversations i security_events.
// Bez usuwania kont i bez podglądu cudzych rozmów – tylko liczby i blokada.
export default async function AdminUsersPage() {
  const { user, admin } = await getAdminContext("/admin/users");
  const result = admin ? await loadUsers(isAdminEmail) : null;

  return (
    <AdminShell
      current="users"
      title="Użytkownicy"
      description="Konta, ich zużycie i zablokowane próby. Blokada odcina dostęp do asystenta od razu, a logowanie – najpóźniej po wygaśnięciu bieżącej sesji."
    >
      {!result ? (
        <NoAccess />
      ) : !result.ok ? (
        <PageError message={result.error} action={null} />
      ) : (
        <UsersTable rows={result.value} currentUserId={user.id} />
      )}
    </AdminShell>
  );
}
