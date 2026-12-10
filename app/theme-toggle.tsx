"use client";

import { DARK_THEMES, THEME_STORAGE_KEY } from "../lib/theme";
import ThemePicker from "./theme-picker";

// Przełącznik jasny/ciemny – na każdej stronie, w nagłówku.
// Wybór zapisany w localStorage; skrypt w app/layout.tsx ustawia go przed pierwszym malowaniem (bez mignięcia).
// Ikona zależy tylko od CSS (data-theme albo ustawienie systemu), więc serwer i przeglądarka renderują to samo.
function isDarkNow(): boolean {
  const current = document.documentElement.getAttribute("data-theme");
  if (current) return DARK_THEMES.includes(current);
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export default function ThemeToggle() {
  function toggle() {
    const next = isDarkNow() ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Brak dostępu do pamięci przeglądarki (np. tryb prywatny) – motyw działa do odświeżenia.
    }
  }

  // Dwie małe ikony obok siebie: szybki jasny/ciemny i paleta z pozostałymi stylami.
  return (
    <span className="theme-controls">
    <button type="button" className="theme-toggle" onClick={toggle} title="Zmień motyw: jasny / ciemny">
      <span className="sr-only">Zmień motyw: jasny albo ciemny</span>
      {/* Księżyc w jasnym motywie (przejdź do ciemnego), słońce w ciemnym. */}
      <svg className="theme-toggle-moon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
      <svg className="theme-toggle-sun" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
      </svg>
    </button>
    <ThemePicker />
    </span>
  );
}
