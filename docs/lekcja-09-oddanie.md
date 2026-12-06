# Lekcja 9 – do oddania (Agent pracuje, gdy śpisz – cron jobs i webhooki)

**Praca domowa: 12 pkt** (cron i publikacja 4, briefing powstał sam – zrzut z datą 4, zrzut na czacie 4).
Stan: **W1, W2, W3 zrobione** (🟣 – własny temat webhooka); zostaje zrzut porannego briefingu z crona (patrz sekcja 2).

## Treść zadania

**Praca domowa:** skonfiguruj cron i opublikuj na Vercel. Jutro rano sprawdź, czy agent sam wygenerował briefing.
Zrzut na czat kursu (widać datę i godzinę briefingu).

## 1. Link do kodu / commitów

- Repozytorium: https://github.com/sebastiankozub/nextjs-agent (gałąź `main`)
- Stan wyjściowy (po lekcji 8): [98f716b](https://github.com/sebastiankozub/nextjs-agent/commit/98f716b)
- W1 – poranny briefing (pogoda, kursy, krypto, prasówka, 3 sekcje AI), `GET /api/cron/morning`: [bfed5b1](https://github.com/sebastiankozub/nextjs-agent/commit/bfed5b1)
- W2 – harmonogram Vercel Cron `0 5 * * *`: [4d8b09e](https://github.com/sebastiankozub/nextjs-agent/commit/4d8b09e)
- Poprawka błędu 500 (format ceny krypto): [3440ff6](https://github.com/sebastiankozub/nextjs-agent/commit/3440ff6)
- W2 standard + W3 – czas polski, ochrona przed dublem crona, `POST /api/webhook`, `/briefings`: [eb41761](https://github.com/sebastiankozub/nextjs-agent/commit/eb41761)
- W3 dla szybkich – idempotencja po `event_id`, typ `nowe_zlecenie`, testy automatyczne: [7e06834](https://github.com/sebastiankozub/nextjs-agent/commit/7e06834)
- Tryb testowy powtórki zlecenia: [88ab91b](https://github.com/sebastiankozub/nextjs-agent/commit/88ab91b)
- **Aplikacja online:** https://nextjs-agent-five.vercel.app/ (strona `/briefings` po zalogowaniu)

## 2. Kryteria oceny → dowody

| Kryterium | Pkt | Dowód | Stan |
|---|---|---|---|
| Cron ustawiony i aplikacja opublikowana | 4 | `vercel.json` (`0 5 * * *`), zrzut Vercel → Observability → Schedules → Cron Jobs: `lekcja-09-screens/01`, `02` | ⬜ zrzut |
| Briefing powstał sam, bez kliknięcia (zrzut z datą) | 4 | `/briefings` z wpisem „cron” i polską godziną: `lekcja-09-screens/03` | ⬜ po 7:00 |
| Zrzut na czacie kursu | 4 | link do wpisu: ____ | ⬜ |

**Poziomy:** W1 🟣 (briefing z 7 źródeł, daty i źródła danych, statusy ok / częściowy / błąd), W2 🟣 (czas polski, dedupe crona, krótka odpowiedź do logów, `briefing:prod`), W3 🟣 (webhook z sekretem, idempotencja po `event_id`, drugi typ zdarzenia z własnej tematyki: `nowe_zlecenie`).

## 3. Co zmieniłem (krótko)

- **Briefing.** `lib/briefing.ts`: pogoda (Leszno), kursy NBP (EUR, USD), top‑5 krypto bez stablecoinów, prasówka RSS,
  trzy sekcje „AI tech” (USA, Chiny, reszta świata) z wyszukiwarki. Każde źródło zapisane osobno (typ, data danych,
  czas pobrania); podsumowanie od modelu osobno. Brak źródła → status „częściowy”; wszystkie padły → „błąd” bez modelu.
  Konfiguracja (miasto, waluty, liczba kryptowalut, sekcje) w jednym pliku `lib/briefing-config.ts`.
- **Cron.** `vercel.json`: `0 5 * * *` (UTC; zimą 6:00, latem 7:00 w Polsce – plan Hobby: raz dziennie).
  `GET /api/cron/morning` sprawdza `Authorization: Bearer CRON_SECRET` (porównanie stałoczasowe), wyzwalacz „cron”
  rozpoznaje po nagłówku `x-vercel-cron-schedule`. Dzisiejszy wpis „cron” już istnieje → „powtórka”, bez drugiego.
- **Czas.** W bazie UTC, na ekranie i w treści czas polski z dopiskiem „(czas polski)”; dzień liczony w Europe/Warsaw.
- **Webhook.** `POST /api/webhook` (`WEBHOOK_SECRET`): kolejność – sekret (401) → rozmiar/JSON/kształt (400) →
  kontrola pól typu zdarzenia (400) → rezerwacja `event_id` → reakcja modelu (bez narzędzi, treść zdarzenia traktowana
  jako dane) → zapis. Ten sam `event_id` (także dwa niemal jednoczesne) → jeden wpis, odpowiedź „To powtórka”.
  Kolumna `event_id` + unikalny indeks w `baza.sql`; nieudana reakcja modelu zwalnia rezerwację (można ponowić).
- **Własny typ zdarzenia – `nowe_zlecenie`** (pola: `klient`, `zakres`, `budzet_pln?`, `termin?`) z własną instrukcją reakcji
  i polecaniami testowymi.
- **`/briefings`.** Lista 20 ostatnich wpisów (wyzwalacz, status, czas polski), tylko po zalogowaniu; link w nawigacji.
- **Błąd, który znalazłem po publikacji.** Produkcja zwracała 500: `RangeError: maximumFractionDigits` w formatowaniu ceny
  krypto (cena od 1000 zł) – znaleziony w logach Vercel, poprawiony w [3440ff6](https://github.com/sebastiankozub/nextjs-agent/commit/3440ff6).

## 4. SQL uruchomiony w Supabase

| Plik | Co robi |
|---|---|
| `baza.sql` (tabela `briefings`) | tabela wspólna dla wpisów crona / ręcznych / webhooka, RLS bez polityk (dostęp tylko kluczem secret) |
| `baza.sql` (`event_id`) | `alter table … add column if not exists event_id text` + unikalny indeks `briefings_event_id_key` |

## 5. Wyniki testów

Automatyczne (bez sieci i bazy): `npm run test:webhook` – **15/15**, `npm run test:analysis` – **66/66**, `tsc --noEmit` bez błędów.
Pokrywają: kształt zdarzenia i komunikaty 400 (bez echa treści), pola `nowe_zlecenie`, parser RSS (CDATA, encje, niebezpieczne linki),
sortowanie najnowszych, dzień polski (czas letni i zimowy).

Ręczne (lokalnie i na produkcji – wyniki wpisz po uruchomieniu):

| Polecenie | Oczekiwany wynik | Wynik |
|---|---|---|
| `npm run briefing:test` | 200, briefing w terminalu i w `/briefings` | ✅ (działa) |
| `npm run briefing:prod` | to samo na Vercel | ✅ (po poprawce 500) |
| `npm run webhook:test:new` | 200, nowy wpis | ⬜ |
| `npm run webhook:test` (2×) | 2. raz „To powtórka” | ⬜ |
| `npm run webhook:test:parallel` | 1 przyjęte + 1 powtórka, jeden wiersz | ⬜ |
| `npm run webhook:test:zlecenie` | 200, reakcja wg instrukcji zlecenia | ⬜ |
| `npm run webhook:test:zlecenie-powtorka` (2×) | 2. raz „To powtórka” | ✅ |
| `npm run webhook:test:zlecenie-bad-data` | 400 z listą pól | ⬜ |
| `npm run webhook:test:bad-secret` | 401 | ⬜ |
| `npm run webhook:test:bad-data` | 400 | ⬜ |
| `npm run webhook:prod` | 200 na produkcji (po dodaniu `WEBHOOK_SECRET` na Vercel + Redeploy) | ⬜ |

## 6. Opis ograniczenia

- Plan Hobby: cron raz na dobę, start „między 6:00 a 7:00” – nie co do minuty; stały zapis w UTC, więc latem briefing
  przychodzi o 7:00, zimą o 6:00 czasu polskiego.
- Webhook zapisuje reakcję w bazie i **niczego nie wysyła na zewnątrz** (brak e-maili i wiadomości).
- Idempotencja działa po `event_id`, nie po treści: dwa różne zdarzenia o tym samym opisie to dwa zlecenia.
- Wyszukiwarka internetowa (sekcje AI) jest płatna przy każdym briefingu – trzy wywołania dziennie.
