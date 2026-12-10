// Pierwsze wejście nowego użytkownika (lekcja 7, W2 dla szybkich – temat: rozwój osobisty).
// Wspólne dla serwera i przeglądarki: o tym, czy i o co pytać, decyduje profil zalogowanej osoby.
//
// Etapy:
//   "hobby"     – w profilu nie ma parametru „hobby” → pytamy o hobby (może być kilka).
//   "parametry" – hobby są, ale któreś nie ma jeszcze parametrów do śledzenia, a użytkownik
//                 NIE odmówił (kolumna user_profiles.tracking_declined = false) → dopytujemy.
//   null        – wszystko ustalone albo użytkownik powiedział, że nie chce śledzić parametrów.
//
// Parametr do śledzenia = pozycja profilu o nazwie „<hobby> – <parametr>”, np. „bieganie – dystans (km)”.

/** Nazwa parametru w profilu z listą hobby (kilka hobby po przecinku). */
export const HOBBY_KEY = "hobby";
/** Wartość zapisywana, gdy użytkownik nie chce podać hobby – wtedy nie pytamy dalej. */
export const HOBBY_NONE = "nie podano";
/** Separator w nazwie parametru: „<hobby> – <parametr>”. */
export const PARAM_SEPARATOR = " – ";

export type OnboardingStage = "hobby" | "parametry" | null;
export type OnboardingState = {
  stage: OnboardingStage;
  /** Wszystkie hobby z profilu. */
  hobbies: string[];
  /** Hobby, które nie mają jeszcze żadnego parametru do śledzenia. */
  missing: string[];
};

type ProfileLike = { preferences?: Record<string, string> | null; trackingDeclined?: boolean | null } | null | undefined;

export function parseHobbies(preferences: Record<string, string> | null | undefined): string[] {
  const raw = preferences?.[HOBBY_KEY]?.trim() ?? "";
  if (!raw || raw.toLowerCase() === HOBBY_NONE) return [];
  return [...new Set(raw.split(/[,;]/).map((h) => h.trim().toLowerCase()).filter(Boolean))];
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Rozkłada nazwę „<hobby> – <parametr> (jednostka)”. null = to zwykła pozycja profilu, nie parametr.
 * Parametrem jest tylko pozycja zaczynająca się od hobby z profilu (żeby np. „e-mail” nim nie był).
 */
export function parseParam(key: string, preferences: Record<string, string>): { hobby: string; metric: string } | null {
  const lower = key.toLowerCase().trim();
  for (const hobby of parseHobbies(preferences)) {
    const match = lower.match(new RegExp(`^${escapeRegExp(hobby)}\\s*[–—:-]\\s*(.+)$`));
    const metric = match?.[1].replace(/\s*\([^)]*\)?\s*$/, "").trim();
    if (metric) return { hobby, metric };
  }
  return null;
}

/**
 * Po zapisie w dzienniku: profil ma wiedzieć, CO śledzimy. Dopisuje brakujące hobby i parametr,
 * a starą liczbę przy parametrze czyści (liczby są tylko w dzienniku). null = nic do zmiany.
 */
export function trackParam(
  preferences: Record<string, string>,
  entry: { hobby: string; metric: string; unit: string },
): Record<string, string> | null {
  const next = { ...preferences };
  let changed = false;
  const hobbies = parseHobbies(next);
  if (!hobbies.includes(entry.hobby)) {
    next[HOBBY_KEY] = [...hobbies, entry.hobby].join(", ");
    changed = true;
  }
  const key = Object.keys(next).find((k) => {
    const p = parseParam(k, next);
    return p?.hobby === entry.hobby && p.metric === entry.metric;
  });
  if (!key) {
    next[`${entry.hobby}${PARAM_SEPARATOR}${entry.metric}${entry.unit ? ` (${entry.unit})` : ""}`] = "";
    changed = true;
  } else if (next[key]) {
    next[key] = "";
    changed = true;
  }
  return changed ? next : null;
}

export function onboardingState(profile: ProfileLike): OnboardingState {
  const preferences = profile?.preferences ?? {};
  if (!Object.prototype.hasOwnProperty.call(preferences, HOBBY_KEY)) return { stage: "hobby", hobbies: [], missing: [] };
  const hobbies = parseHobbies(preferences);
  const keys = Object.keys(preferences).map((k) => k.toLowerCase());
  // Tolerancyjnie: „bieganie – dystans”, „bieganie - dystans”, „bieganie: dystans” – każdy zapis się liczy.
  const hasParam = (hobby: string) =>
    keys.some((k) => k !== HOBBY_KEY && new RegExp(`^${escapeRegExp(hobby)}\\s*[–—:-]\\s*\\S`).test(k));
  const missing = hobbies.filter((hobby) => !hasParam(hobby));
  const stage: OnboardingStage = missing.length > 0 && !profile?.trackingDeclined ? "parametry" : null;
  return { stage, hobbies, missing };
}

/** Powitanie nowej rozmowy dla etapu (tylko widok – model zna kontekst z instrukcji). null = zwykłe powitanie. */
export function onboardingGreeting(name: string | null, state: OnboardingState): string | null {
  const hello = `Cześć${name ? `, ${name}` : ""}!`;
  if (state.stage === "hobby") {
    return (
      `${hello} Jestem Twoim asystentem rozwoju osobistego – pomagam rozwijać pasje i śledzić postępy w tym, co robisz.\n\n` +
      "Na start dwa pytania:\n" +
      "1. Jakie masz hobby? Może być kilka.\n" +
      "2. Gdy je poznam, zaproponuję dla każdego po dwa parametry do śledzenia (np. przy bieganiu: dystans i tempo) – " +
      "wybierzesz, które mam zapisywać."
    );
  }
  if (state.stage === "parametry") {
    return (
      `${hello} Dla ${state.missing.length > 1 ? "Twoich hobby" : "Twojego hobby"} (${state.missing.join(", ")}) ` +
      "nie wybraliśmy jeszcze parametrów do śledzenia postępów.\n\n" +
      `${state.missing.length > 1 ? "Zaproponować po dwa do każdego?" : "Zaproponować dwa?"} ` +
      "Jeśli nie chcesz niczego śledzić, napisz – więcej nie zapytam."
    );
  }
  return null;
}
