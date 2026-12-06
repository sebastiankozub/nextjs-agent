// Lekcja 9: wywołuje GET /api/cron/morning z sekretem CRON_SECRET z .env.local (wbudowane process.loadEnvFile
// w Node – bez bibliotek). Sekret NIE jest wypisywany.
//   npm run briefing:test  → http://localhost:3000 (serwer musi działać: npm run dev, w PowerShell npm.cmd run dev)
//   npm run briefing:prod  → adres z APP_URL w .env.local (aplikacja na Vercel; to nie sekret)
const PROD = process.argv[2] === "prod";
const PATH = "/api/cron/morning";

try {
  process.loadEnvFile(".env.local");
} catch {
  console.error("Nie znalazłem pliku .env.local. Uruchom polecenie w folderze projektu.");
  process.exit(1);
}
let BASE = "http://localhost:3000";
if (PROD) {
  const raw = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (!raw) {
    console.error("Brak zmiennej APP_URL w .env.local. Dopisz adres aplikacji na Vercel, np. APP_URL=https://twoja-aplikacja.vercel.app");
    process.exit(1);
  }
  if (!/^https?:\/\//.test(raw)) {
    console.error("APP_URL musi zaczynać się od https:// (np. https://twoja-aplikacja.vercel.app).");
    process.exit(1);
  }
  BASE = raw;
}
const secret = process.env.CRON_SECRET?.trim();
if (!secret) {
  console.error(
    "Brak zmiennej CRON_SECRET w .env.local. Dopisz ją (tylko litery i cyfry, min. 20 znaków)." +
      (PROD ? " Na Vercel ta sama wartość musi być w Settings → Environment Variables (Production), potem nowa publikacja." : " Potem uruchom serwer ponownie."),
  );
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
  else if (PROD) console.error(`Nie udało się połączyć z ${BASE}. Sprawdź APP_URL, połączenie z internetem i czy publikacja na Vercel jest gotowa.`);
  else console.error(`Serwer pod ${BASE} nie odpowiada. Uruchom aplikację w drugim oknie terminala: npm run dev (Windows PowerShell: npm.cmd run dev).`);
  process.exit(1);
}

console.log(`Status odpowiedzi: ${res.status}`);
if (res.status >= 300 && res.status < 400) {
  console.error(`Przekierowanie na ${res.headers.get("location")} zamiast odpowiedzi endpointu – plik proxy.ts przenosi /api/ na logowanie.`);
  process.exit(1);
}
if (res.status === 401) {
  console.error(
    PROD
      ? "401: sekret się nie zgadza. CRON_SECRET na Vercel (Production) musi być taki sam jak w .env.local, a po zmianie zmiennej trzeba opublikować aplikację ponownie."
      : "401: sekret się nie zgadza. Sprawdź CRON_SECRET w .env.local (tylko litery i cyfry, bez spacji) i uruchom serwer ponownie.",
  );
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
if (body.powtorka) {
  console.log(`Powtórka: ${body.message}`);
  process.exit(0);
}
const opis = { ok: "wszystkie źródła odpowiedziały", "częściowy": "część źródeł nie odpowiedziała", "błąd": "żadne źródło nie odpowiedziało – model nie był wywoływany" };
console.log(`Briefing zapisany (id ${body.id}, wyzwalacz: ${body.trigger}, status: ${body.status} – ${opis[body.status] ?? "?"}, ${body.godzina}).`);
if (Array.isArray(body.braki) && body.braki.length) console.log(`Braki: ${body.braki.length}`);
if (body.content) console.log(`\n${body.content}`);
if (body.status === "błąd") process.exit(1);
