"use client";

// Tabela kont: wyszukiwanie po e-mailu i sortowanie po zużyciu dzieją się w przeglądarce na danych,
// które serwer wysłał już po sprawdzeniu ADMIN_EMAILS. Blokada idzie przez akcję serwera (actions.ts),
// która sama ponownie sprawdza sesję, rolę i identyfikator konta.
import { useMemo, useState, useTransition } from "react";
import type { AdminUserRow } from "../../../lib/admin-panel/data";
import { setAccountBlocked } from "./actions";

type Sort = "tokens7d" | "tokensToday" | "conversations" | "blockedAttempts" | "email";

const liczba = (n: number) => n.toLocaleString("pl-PL");
const czas = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", dateStyle: "short", timeStyle: "short" }) : "–";

export default function UsersTable({ rows, currentUserId }: { rows: AdminUserRow[]; currentUserId: string }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("tokens7d");
  const [flash, setFlash] = useState<{ ok: boolean; message: string } | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q ? rows.filter((r) => r.email.toLowerCase().includes(q)) : rows;
    return [...filtered].sort((a, b) => (sort === "email" ? a.email.localeCompare(b.email, "pl") : b[sort] - a[sort]));
  }, [rows, query, sort]);

  function toggle(row: AdminUserRow) {
    const block = !row.banned;
    const question = block
      ? `Zablokować konto ${row.email}?\n\nTa osoba straci dostęp do asystenta od razu, a do logowania – po wygaśnięciu sesji.`
      : `Odblokować konto ${row.email}?`;
    if (!window.confirm(question)) return;
    setPendingId(row.id);
    startTransition(async () => {
      try {
        setFlash(await setAccountBlocked(row.id, block));
      } catch {
        setFlash({ ok: false, message: "Nie udało się połączyć z serwerem. Spróbuj ponownie." });
      } finally {
        setPendingId(null);
      }
    });
  }

  return (
    <>
      <div className="admin-toolbar">
        <input
          type="search"
          placeholder="Szukaj po adresie e-mail"
          aria-label="Szukaj po adresie e-mail"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <label>
          Sortuj
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="tokens7d">tokeny – 7 dni</option>
            <option value="tokensToday">tokeny – dziś</option>
            <option value="conversations">liczba rozmów</option>
            <option value="blockedAttempts">zablokowane próby</option>
            <option value="email">e-mail (A–Z)</option>
          </select>
        </label>
        <span className="admin-muted">
          {liczba(visible.length)} z {liczba(rows.length)} kont
        </span>
      </div>

      {flash && (
        <p className={`admin-flash${flash.ok ? "" : " is-error"}`} role="status">
          {flash.message}
        </p>
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>E-mail</th>
              <th>Założone</th>
              <th>Ostatnie logowanie</th>
              <th className="num">Rozmowy</th>
              <th className="num">Tokeny 7 dni</th>
              <th className="num">Tokeny dziś</th>
              <th className="num">Zablokowane próby (7 dni)</th>
              <th>Stan</th>
              <th>Akcja</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td colSpan={9} className="admin-muted">
                  Brak kont pasujących do wyszukiwania.
                </td>
              </tr>
            ) : (
              visible.map((r) => {
                const protectedAccount = r.isAdmin || r.id === currentUserId;
                return (
                  <tr key={r.id}>
                    <td>
                      {r.email}
                      {r.isAdmin && <span className="admin-badge">admin</span>}
                    </td>
                    <td>{czas(r.createdAt)}</td>
                    <td>{czas(r.lastSignInAt)}</td>
                    <td className="num">{liczba(r.conversations)}</td>
                    <td className="num">{liczba(r.tokens7d)}</td>
                    <td className="num">{liczba(r.tokensToday)}</td>
                    <td className="num">{liczba(r.blockedAttempts)}</td>
                    <td>
                      <span className={`admin-status${r.banned ? " is-banned" : ""}`}>{r.banned ? "zablokowane" : "aktywne"}</span>
                    </td>
                    <td>
                      {protectedAccount ? (
                        <span className="admin-muted">—</span>
                      ) : (
                        <button
                          type="button"
                          className={r.banned ? "secondary" : "danger"}
                          onClick={() => toggle(r)}
                          disabled={pendingId !== null}
                          aria-busy={pendingId === r.id}
                        >
                          {pendingId === r.id ? "Chwileczkę…" : r.banned ? "Odblokuj" : "Zablokuj"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
