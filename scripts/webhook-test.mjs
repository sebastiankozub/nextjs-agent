// Lekcja 9, W3: wysyła zdarzenie testowe na POST /api/webhook. Sekret WEBHOOK_SECRET z .env.local (process.loadEnvFile,
// bez bibliotek) NIE jest wypisywany.
//   npm run webhook:test             → poprawne zdarzenie evt-101 (oczekiwane: 200 i reakcja agenta)
//   npm run webhook:test:bad-secret  → zły sekret (oczekiwane: 401)
//   npm run webhook:test:bad-data    → zdarzenie bez pola type (oczekiwane: 400)
//   dopisz „prod” na końcu (npm run webhook:prod), żeby wysłać na adres z APP_URL zamiast na localhost
const args = process.argv.slice(2);
const PROD = args.includes("prod");
const MODE = args.find((a) => a === "bad-secret" || a === "bad-data") ?? "ok";
const PATH = "/api/webhook";

try {
  process.loadEnvFile(".env.local");
} catch {
  console.error("Nie znalazłem pliku .env.local. Uruchom polecenie w folderze projektu.");
  process.exit(1);
}

let BASE = "http://localhost:3000";
if (PROD) {
  const raw = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (!raw || !/^https?:\/\//.test(raw)) {
    console.error("Brak (albo zły) APP_URL w .env.local. Dopisz np. APP_URL=https://twoja-aplikacja.vercel.app");
    process.exit(1);
  }
  BASE = raw;
}

const secret = process.env.WEBHOOK_SECRET?.trim();
if (!secret) {
  console.error("Brak zmiennej WEBHOOK_SECRET w .env.local. Dopisz ją (tylko litery i cyfry, min. 20 znaków).");
  process.exit(1);
}

const event = {
  event_id: "evt-101",
  type: "nowa_opinia",
  data: {
    klient: "Irena Sowa",
    ocena: 2,
    tresc: "Kurs był ciekawy, ale kubek pękł po tygodniu i nikt nie odpisał na moją reklamację.",
  },
};
const body = MODE === "bad-data" ? { event_id: event.event_id, data: event.data } : event; // bez pola type

console.log(`Wysyłam zdarzenie (${MODE === "ok" ? "poprawne" : MODE}) na ${BASE}${PATH} …`);
let res;
try {
  res = await fetch(`${BASE}${PATH}`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${MODE === "bad-secret" ? "zly-sekret-testowy" : secret}` },
    body: JSON.stringify(body),
    redirect: "manual",
    signal: AbortSignal.timeout(90_000),
  });
} catch (error) {
  if (error?.name === "TimeoutError") console.error("Serwer nie odpowiedział w ciągu 90 sekund.");
  else if (PROD) console.error(`Nie udało się połączyć z ${BASE}. Sprawdź APP_URL i czy publikacja na Vercel jest gotowa.`);
  else console.error(`Serwer pod ${BASE} nie odpowiada. Uruchom aplikację w drugim oknie terminala: npm run dev (Windows PowerShell: npm.cmd run dev).`);
  process.exit(1);
}

console.log(`Status odpowiedzi: ${res.status}`);
if (res.status >= 300 && res.status < 400) {
  console.error(`Przekierowanie na ${res.headers.get("location")} zamiast odpowiedzi endpointu – plik proxy.ts przenosi /api/ na logowanie.`);
  process.exit(1);
}
const data = await res.json().catch(() => null);
if (!data) {
  console.error("Odpowiedź nie jest w formacie JSON.");
  process.exit(1);
}
const expected = { ok: 200, "bad-secret": 401, "bad-data": 400 }[MODE];
if (data.ok) {
  console.log(`Zdarzenie przyjęte (wpis id ${data.id}, wyzwalacz: ${data.trigger}, status: ${data.status}, ${data.godzina}).\n`);
  console.log(data.reakcja);
} else {
  console.log(`Odrzucone (${data.kind}): ${data.message}`);
}
console.log(res.status === expected ? `\n✓ Zgodnie z oczekiwaniem (${expected}).` : `\n✗ Oczekiwano ${expected}, jest ${res.status}.`);
process.exit(res.status === expected ? 0 : 1);
