"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { STORED_THEMES, THEME_STORAGE_KEY, THEMES, type Theme } from "../lib/theme";

// Wybór stylu wyglądu: mała ikona palety, po kliknięciu własne menu z próbkami kolorów (zamiast listy systemowej).
// Wybór zapamiętany w localStorage; „Systemowy” usuwa zapis. Klawiatura: strzałki, Home/End, Enter, Escape.
function readCurrent(): Theme {
  const attr = document.documentElement.getAttribute("data-theme");
  return attr && STORED_THEMES.includes(attr) ? (attr as Theme) : "auto";
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "auto") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", theme);
}

export default function ThemePicker() {
  const [theme, setTheme] = useState<Theme>("auto");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Na serwerze nie znamy motywu – odczyt po załadowaniu. Obserwator: przycisk jasny/ciemny też zmienia motyw,
  // więc menu zawsze zaznacza aktualny wybór.
  useEffect(() => {
    setTheme(readCurrent());
    const observer = new MutationObserver(() => setTheme(readCurrent()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  // Otwarte menu: fokus na wybranym stylu; klik poza menu zamyka.
  useEffect(() => {
    if (!open) return;
    const current = THEMES.findIndex((t) => t.value === theme);
    itemRefs.current[current < 0 ? 0 : current]?.focus();
    function onPointerDown(event: PointerEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fokus tylko przy otwarciu
  }, [open]);

  function choose(next: Theme) {
    setTheme(next);
    applyTheme(next);
    try {
      if (next === "auto") localStorage.removeItem(THEME_STORAGE_KEY);
      else localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Brak dostępu do pamięci przeglądarki (np. tryb prywatny) – motyw działa do odświeżenia.
    }
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onMenuKey(event: KeyboardEvent<HTMLDivElement>) {
    const items = itemRefs.current.filter(Boolean) as HTMLButtonElement[];
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const move = (i: number) => items[(i + items.length) % items.length]?.focus();
    if (event.key === "ArrowDown") move(index + 1);
    else if (event.key === "ArrowUp") move(index - 1);
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(items.length - 1);
    else if (event.key === "Escape" || event.key === "Tab") {
      setOpen(false);
      if (event.key === "Escape") buttonRef.current?.focus();
      return;
    } else return;
    event.preventDefault();
  }

  const label = THEMES.find((t) => t.value === theme)?.label ?? "Systemowy";

  return (
    <div className="theme-picker" ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className="theme-picker-button"
        aria-haspopup="menu"
        aria-expanded={open}
        title={`Styl wyglądu: ${label}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="sr-only">Styl wyglądu: {label}</span>
        <svg className="theme-picker-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.8 1.7-1.6 0-.5-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4.2-4-7.6-9-7.6Z" />
          <circle cx="7.5" cy="11" r="1.3" />
          <circle cx="10" cy="7.3" r="1.3" />
          <circle cx="14.5" cy="7.3" r="1.3" />
        </svg>
      </button>

      {open && (
        <div className="theme-menu" role="menu" aria-label="Styl wyglądu" onKeyDown={onMenuKey}>
          <p className="theme-menu-title">Styl wyglądu</p>
          {THEMES.map((option, i) => (
            <button
              key={option.value}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={option.value === theme}
              className="theme-menu-item"
              onClick={() => choose(option.value)}
            >
              <span
                className="theme-swatch"
                aria-hidden="true"
                style={{
                  background: `linear-gradient(135deg, ${option.swatch[0]} 0 55%, ${option.swatch[1]} 55% 100%)`,
                }}
              />
              <span className="theme-menu-text">
                <span className="theme-menu-label">{option.label}</span>
                <span className="theme-menu-hint">{option.hint}</span>
              </span>
              <svg className="theme-menu-check" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
