// Adres powrotu po zalogowaniu (?powrot=…) – lekcja 7, W1 standard.
// Przyjmujemy TYLKO ścieżki wewnątrz aplikacji. Wszystko inne (https://zla-strona.pl, //zla-strona.pl,
// /\zla-strona.pl, javascript:…, /login, /api/…) zamieniamy na "/" – nie da się przekierować na obcą stronę.
const BASE = "http://aplikacja.invalid";

export function safeReturnPath(raw: unknown): string {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 500) return "/";
  // Musi zaczynać się od jednego "/"; "//" i "/\" przeglądarka potraktowałaby jak inny serwer.
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/";
  // Żadnych znaków sterujących ani odwrotnych ukośników.
  if (/[\u0000-\u001f\u007f\\]/.test(raw)) return "/";
  try {
    const url = new URL(raw, BASE);
    if (url.origin !== BASE) return "/";
    if (url.pathname === "/login" || url.pathname.startsWith("/auth") || url.pathname.startsWith("/api/")) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}
