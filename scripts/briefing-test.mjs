// Lekcja 9, W1: npm run briefing:test – wywołuje GET /api/cron/morning na http://localhost:3000
// z sekretem CRON_SECRET z .env.local (wbudowane process.loadEnvFile w Node – bez bibliotek).
// Sekret NIE jest wypisywany. Serwer musi działać: npm run dev (Windows PowerShell: npm.cmd run dev).
const BASE = "http://localhost:3000";
const PATH = "/api/cron/morning";

try {
  process.loadEnvFile(".env.local");
} catch {
  console.error("Nie znalazłem pliku .env.local. Uruchom polecenie w folderze projektu.");
  process.exit(1);
}
const secret = process.env.CRON_SECRET?.trim();
if (!secret) {
  console.error("Brak zmiennej CRON_SECRET w .env.local. Dopisz ją (tylko litery i cyfry, min. 20 znaków) i uruchom serwer ponownie.");
  process.exit(1);
}

console.log(`Wywołuję ${BASE}${PATH} … (to może potrwać kilkanaście sekund)`);
let res;
try {
  res = await fetch(`${BASE}${PATH}`, {
    headers: { authorization: `Bearer ${secret}` },
    redirect: "manual",
    signal: AbortSignal.timeout(120_000),
  });
} catch (error) {
  if (error?.name === "TimeoutError") console.error("Serwer nie odpowiedział w ciągu 2 minut.");
  else console.error(`Serwer pod ${BASE} nie odpowiada. Uruchom aplikację w drugim oknie terminala: npm run dev (Windows PowerShell: npm.cmd run dev).`);
  process.exit(1);
}

console.log(`Status odpowiedzi: ${res.status}`);
if (res.status >= 300 && res.status < 400) {
  console.error(`Przekierowanie na ${res.headers.get("location")} zamiast odpowiedzi endpointu – plik proxy.ts przenosi /api/ na logowanie.`);
  process.exit(1);
}
const body = await res.json().catch(() => null);
if (!body) {
  console.error("Odpowiedź nie jest w formacie JSON.");
  process.exit(1);
}
if (!body.ok) {
  console.error(`Błąd (nic nie zapisano): ${body.message}`);
  process.exit(1);
}
const opis = { ok: "wszystkie źródła odpowiedziały", "częściowy": "część źródeł nie odpowiedziała", "błąd": "żadne źródło nie odpowiedziało – model nie był wywoływany" };
console.log(`Briefing zapisany (id ${body.id}, wyzwalacz: ${body.trigger}, status: ${body.status} – ${opis[body.status] ?? "?"}).\n`);
console.log(body.content);
if (body.status === "błąd") process.exit(1);
