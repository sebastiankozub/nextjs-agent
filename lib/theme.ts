// Motywy wyglądu Studio Nova. Wspólne dla listy wyboru (app/theme-picker.tsx)
// i skryptu w layout.tsx, który ustawia zapisany motyw przed pierwszym malowaniem.
export const THEME_STORAGE_KEY = "studio-nova-theme";

// "auto" = Nova jasny/ciemny zgodnie z systemem (brak data-theme na <html>).
// swatch: próbka w menu stylów – kolor tła i kolor akcentu (te same wartości co w app/globals.css).
export const THEMES = [
  { value: "auto", label: "Systemowy", hint: "jasny lub ciemny jak w systemie", swatch: ["#fbf7ea", "#0e1730"] },
  { value: "light", label: "Jasny", hint: "krem i indygo", swatch: ["#fbf7ea", "#4338ca"] },
  { value: "dark", label: "Ciemny", hint: "nocny granat", swatch: ["#0e1730", "#4f46e5"] },
  { value: "cafe", label: "Ciepła kawiarnia", hint: "latte i espresso", swatch: ["#f5eadb", "#8a4521"] },
  { value: "tech", label: "Techniczny i surowy", hint: "grafit i zieleń", swatch: ["#111316", "#3ccf8e"] },
  { value: "cabinet", label: "Spokojny gabinet", hint: "szałwia i morska zieleń", swatch: ["#edf1ec", "#2c665a"] },
  { value: "library", label: "Nocna biblioteka", hint: "brąz, bordo i złoto", swatch: ["#1b1310", "#e8c27a"] },
  { value: "nordic", label: "Nordycki poranek", hint: "mgła i fiordowy błękit", swatch: ["#edf0f3", "#2b5b87"] },
  { value: "finnish", label: "Fińska zima", hint: "nocny granat, biel i wzór swetra", swatch: ["#0b1428", "#f2f5fa"] },
  { value: "croatian", label: "Chorwackie lato", hint: "słońce, czerwień i Adriatyk", swatch: ["#fffaf2", "#c8102e"] },
] as const;

export type Theme = (typeof THEMES)[number]["value"];

/** Motywy z ciemnym tłem – przełącznik jasny/ciemny (app/theme-toggle.tsx) traktuje je jak „ciemny”. */
export const DARK_THEMES: string[] = ["dark", "tech", "library", "finnish"];

export const STORED_THEMES: string[] = THEMES.filter((t) => t.value !== "auto").map((t) => t.value);
