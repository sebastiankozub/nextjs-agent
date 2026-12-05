// Pierwsze wejście nowego użytkownika (lekcja 7, W2 dla szybkich – temat: rozwój osobisty).
// Wspólne dla serwera i przeglądarki: o tym, czy pytać, decyduje profil zalogowanej osoby.
// Zasada: dopóki w profilu nie ma parametru „hobby”, nowa rozmowa zaczyna się pytaniami powitalnymi.
// Gdy hobby jest zapisane (także „nie podano” po odmowie) – już nie pytamy.

/** Nazwa parametru w profilu z listą hobby (kilka hobby po przecinku). */
export const HOBBY_KEY = "hobby";

export function needsOnboarding(preferences: Record<string, string> | null | undefined): boolean {
  return !preferences || !Object.prototype.hasOwnProperty.call(preferences, HOBBY_KEY);
}

/** Powitanie pierwszego wejścia (tylko widok – nie trafia do modelu; model zna kontekst z instrukcji). */
export function onboardingGreeting(name: string | null): string {
  return (
    `Cześć${name ? `, ${name}` : ""}! Jestem Twoim asystentem rozwoju osobistego – pomagam rozwijać pasje ` +
    "i śledzić postępy w tym, co robisz.\n\n" +
    "Na start dwa pytania:\n" +
    "1. Jakie masz hobby? Może być kilka.\n" +
    "2. Gdy je poznam, zaproponuję dla każdego po dwa parametry do śledzenia (np. przy bieganiu: dystans i tempo) – " +
    "wybierzesz, które mam zapisywać."
  );
}
