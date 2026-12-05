"use client";

import { useState } from "react";

// Imię i zdjęcie zalogowanej osoby w nagłówku (lekcja 7, W3).
// Brak zdjęcia albo błąd wczytania → kółko z pierwszą literą imienia (albo e-maila), nigdy pusty obrazek.
export default function UserBadge({
  name,
  email,
  avatarUrl,
}: {
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
}) {
  const [broken, setBroken] = useState(false);
  const label = name ?? email;
  if (!label) return null;
  const initial = label.trim().charAt(0).toLocaleUpperCase("pl-PL") || "?";
  return (
    <span className="user-badge" title={email ? `Zalogowano jako ${email}` : undefined}>
      {avatarUrl && !broken ? (
        // Zwykły img: zdjęcie z serwera Google, bez wysyłania adresu naszej strony (no-referrer).
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="user-avatar"
          src={avatarUrl}
          alt=""
          width={28}
          height={28}
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
        />
      ) : (
        <span className="user-avatar user-initial" aria-hidden="true">
          {initial}
        </span>
      )}
      <span className="user-email">{label}</span>
    </span>
  );
}
