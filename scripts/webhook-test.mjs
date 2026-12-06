// Lekcja 9, W3: wysyła zdarzenia testowe na POST /api/webhook. Sekret WEBHOOK_SECRET z .env.local (process.loadEnvFile,
// bez bibliotek) NIE jest wypisywany.
//   npm run webhook:test                     → opinia evt-101 (stały numer: kolejne uruchomienia dają „To powtórka”)
//   npm run webhook:test:new                 → opinia z NOWYM numerem zdarzenia (oczekiwane: 200 i nowy wpis)
//   npm run webhook:test:parallel            → dwa identyczne zdarzenia naraz (oczekiwane: 1 przyjęte + 1 powtórka)
//   npm run webhook:test:zlecenie            → nowe_zlecenie z nowym numerem (własna instrukcja reakcji)
//   npm run webhook:test:zlecenie-powtorka   → nowe_zlecenie ze STAŁYM numerem (evt-zlecenie-101): za drugim razem „To powtórka"
//   npm run webhook:test:zlecenie-bad-data   → nowe_zlecenie bez pola zakres (oczekiwane: 400)
//   npm run webhook:test:bad-secret          → zły sekret (oczekiwane: 401)
//   npm run webhook:test:bad-data            → zdarzenie bez pola type (oczekiwane: 400)
//   dopisz „prod” (npm run webhook:prod), żeby wysłać na adres z APP_URL zamiast na localhost
const args = process.argv.slice(2);
const PROD = args.includes("prod");
const MODES = ["bad-secret", "bad-data", "new", "parallel", "zlecenie", "zlecenie-powtorka", "zlecenie-bad-data"];
const MODE = args.find((a) => MODES.includes(a)) ?? "ok";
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

const unikalny = () => `evt-${Date.now().toString(36)}`;
const opinia = (event_id) => ({
  event_id,
  type: "nowa_opinia",
  data: {
    klient: "Irena Sowa",
    ocena: 2,
    tresc: "Kurs był ciekawy, ale kubek pękł po tygodniu i nikt nie odpisał na moją reklamację.",
  },
});
const zlecenie = (event_id) => ({
  event_id,
  type: "nowe_zlecenie",
  data: {
    klient: "Marek Zieliński, Pracownia Okien PCV",
    zakres: "Strona wizytówka z formularzem wyceny i prostym panelem do edycji ofert, jeśli się da – z powiadomieniem na maila.",
    budzet_pln: 12000,
    termin: "do końca lutego",
  },
});

let body;
let expected = 200;
switch (MODE) {
  case "bad-secret": body = opinia("evt-101"); expected = 401; break;
  case "bad-data": { const { type, ...bez } = opinia("evt-101"); body = bez; expected = 400; break; } // bez pola type
  case "new": case "parallel": body = opinia(unikalny()); break;
  case "zlecenie": body = zlecenie(unikalny()); break;
  case "zlecenie-powtorka": body = zlecenie("evt-zlecenie-101"); break;
  case "zlecenie-bad-data": { const z = zlecenie(unikalny()); delete z.data.zakres; body = z; expected = 400; break; }
  default: body = opinia("evt-101");
}

async function send() {
  const res = await fetch(`${BASE}${PATH}`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${MODE === "bad-secret" ? "zly-sekret-testowy" : secret}` },
    body: JSON.stringify(body),
    redirect: "manual",
    signal: AbortSignal.timeout(90_000),
  });
  if (res.status >= 300 && res.status < 400) {
    throw new Error(`Przekierowanie na ${res.headers.get("location")} zamiast odpowiedzi endpointu – plik proxy.ts przenosi /api/ na logowanie.`);
  }
  const data = await res.json().catch(() => null);
  if (!data) throw new Error(`Status ${res.status}, ale odpowiedź nie jest w formacie JSON.`);
  return { status: res.status, data };
}

function describe({ status, data }) {
  if (data.ok && data.powtorka) return `${status} POWTÓRKA – ${data.message}`;
  if (data.ok) return `${status} PRZYJĘTE (wpis id ${data.id}, status: ${data.status}, ${data.godzina})`;
  return `${status} ODRZUCONE (${data.kind}): ${data.message}`;
}

console.log(`Wysyłam: ${MODE === "ok" ? "opinia evt-101" : MODE}${MODE === "parallel" ? " (dwa żądania naraz)" : ""}, numer zdarzenia: ${body.event_id}, adres: ${BASE}${PATH} …`);
let results;
try {
  results = MODE === "parallel" ? await Promise.all([send(), send()]) : [await send()];
} catch (error) {
  if (error?.name === "TimeoutError") console.error("Serwer nie odpowiedział w ciągu 90 sekund.");
  else if (error instanceof Error && error.message.startsWith("Przekierowanie")) console.error(error.message);
  else if (error instanceof Error && error.message.startsWith("Status")) console.error(error.message);
  else if (PROD) console.error(`Nie udało się połączyć z ${BASE}. Sprawdź APP_URL i czy publikacja na Vercel jest gotowa.`);
  else console.error(`Serwer pod ${BASE} nie odpowiada. Uruchom aplikację w drugim oknie terminala: npm run dev (Windows PowerShell: npm.cmd run dev).`);
  process.exit(1);
}

results.forEach((r, i) => console.log(`${results.length > 1 ? `Żądanie ${i + 1}: ` : ""}${describe(r)}`));
const przyjete = results.find((r) => r.data.ok && !r.data.powtorka);
if (przyjete) console.log(`\n${przyjete.data.reakcja}`);

let success;
if (MODE === "parallel") {
  const nowe = results.filter((r) => r.status === 200 && r.data.ok && !r.data.powtorka).length;
  const powtorki = results.filter((r) => r.status === 200 && r.data.ok && r.data.powtorka).length;
  success = nowe === 1 && powtorki === 1;
  console.log(success ? "\n✓ Dokładnie jedno zdarzenie przyjęte i jedna powtórka – w tabeli jeden wiersz." : `\n✗ Oczekiwano 1 przyjętego i 1 powtórki, jest: ${nowe} i ${powtorki}.`);
} else {
  success = results[0].status === expected;
  console.log(success ? `\n✓ Zgodnie z oczekiwaniem (${expected}).` : `\n✗ Oczekiwano ${expected}, jest ${results[0].status}.`);
}
process.exit(success ? 0 : 1);
