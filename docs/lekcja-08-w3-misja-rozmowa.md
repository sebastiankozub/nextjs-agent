# Lekcja 8, W3 🟢 – moja misja „Rozmowa o pracę”

Zrzuty: `lekcja-08-screens/22-misja-rozmowa-wejscie-przygotowanie.jpg`, `23-misja-rozmowa-obszary-kontrola.jpg`.
Opis przepływu ze schematem: `lekcja-08-przeplywy-agentow.md`, rozdział 5.

## Kontrakt misji
```
Cel: przygotowanie do rozmowy o pracę
Wejście: link lub dokument ogłoszenia + opcjonalnie inne dokumenty, notatki z rozmowy wstępnej z HR
Narzędzia: internet, baza wiedzy (CV kandydata)
Wynik: dopasowanie, jak się przygotować, obszary do przypomnienia na etap techniczny
Kontrola: czy obszary pokrywają się z ogłoszeniem
```

## Gdzie jest instrukcja (prompt)
**`lib/mission-interview.ts` → stała `INTERVIEW_INSTRUCTIONS`** (zwykły tekst – można poprawiać samodzielnie).
Misja jest zarejestrowana w `lib/missions.ts` (nazwa, opis, pola, `run`). Pobieranie strony: `lib/fetch-page.ts`.

## Jak działa (skrót)
1. Ogłoszenie: wklejony tekst albo link → serwer pobiera stronę (JSON-LD `JobPosting` + tekst; ochrona przed adresami
   lokalnymi); strona bez tekstu → wyszukiwarka; nic → prośba o wklejenie treści.
2. Równolegle: wyszukiwanie o firmie (produkty, technologie, kultura, rekrutacja) + fragmenty CV z bazy wiedzy.
3. Wynik w ustalonych polach → sekcje: Ogłoszenie, Dopasowanie (✓ mocne strony z cytatem z CV, ✗ braki), Jak się
   przygotować, Obszary na etap techniczny (każdy z cytatem z ogłoszenia), **Kontrola: X z Y obszarów pokrywa się
   z ogłoszeniem**, O firmie, Czego nie ustalono, Źródła.
4. Kontrolę z kontraktu robi serwer: cytat obszaru musi być w treści ogłoszenia; mocna strona – wymaganie w ogłoszeniu
   i dowód w CV; bez CV dopasowanie = „brak danych”.

## Test 1 – wymyślone ogłoszenie (wklejone), notatki z HR, bez CV w bazie
„Senior .NET Developer (Azure) – Nordlicht Software sp. z o.o.” + notatki (90 min technicznej z live codingiem C#,
Service Bus, potem CTO). Wynik po 55 s:
- Dopasowanie: **brak danych** + „W bazie wiedzy nie znaleziono CV – dodaj je na /upload”.
- Jak się przygotować: live coding C#, historie STAR o migracji do mikroserwisów/Azure, pytania o Service Bus,
  ustalenia z HR (etapy, dostępność, widełki), „firma nie figuruje w KRS – dopytaj”.
- Obszary techniczne (5): C#/.NET 8/ASP.NET Core, Azure (Service Bus, Functions, App Service), CQRS i MediatR,
  SQL Server + EF Core, migracja do mikroserwisów (Strangler Fig, Saga).
- **Kontrola: 5 z 5 obszarów ma cytat, który jest w ogłoszeniu.**
- Ciekawostka: agent sprawdził firmę w internecie i zauważył, że wymyślonej spółki nie ma w rejestrach.

## Do zrobienia (praca domowa – prawdziwe dane)
- Dodać własne CV do bazy wiedzy (`/upload`, tytuł np. „CV Sebastian”) – bez danych kontaktowych.
- Uruchomić na prawdziwym, publicznym ogłoszeniu (link) i własnych notatkach; 3 zrzuty: wejście, wynik, miejsce
  poprawione po kontroli; policzyć oszczędność czasu razem z kontrolą.

---

# W3 🔵 Standard – kontrakt na ekranie, prośba o uzupełnienie, „brak danych”

Zrzuty: `24-misja-rozmowa-kontrakt.jpg`, `25-misja-rozmowa-za-malo-danych.png`, `26-misja-rozmowa-brak-danych.jpg`,
`27-misja-rozmowa-obszary-7z7.jpg`.

## Zmiany
- **Rozwijany kontrakt** pod listą misji (`contract` w `lib/missions.ts`, widok `<details>` w `app/misje/missions-panel.tsx`):
  cel, dostępne narzędzia, format wyniku, co sprawdzić przed użyciem wyniku.
- **Dane puste / za krótkie / nie na temat** – dwie warstwy:
  1. `checkPostingText` przed wyszukiwaniem i modelem: < 200 znaków, brak wymagań, < 2 cechy ogłoszenia → „Za mało danych…”
     + lista braków (ok. 3 s),
  2. model ocenia `dane.wystarczajace` – `false` → prośba o uzupełnienie z jego listą braków, zamiast wyniku.
- **„brak danych”**: instrukcja + serwer – puste pola, nowe pola ogłoszenia (lokalizacja, tryb pracy, wynagrodzenie,
  etapy rekrutacji), puste listy i nieudane wyszukiwanie; bez CV także mocne strony i **braki** (poprawka po teście –
  wcześniej agent wypisywał „braki” bez CV, czyli zgadywał).

## Testy
| Wejście | Wynik |
|---|---|
| „zrób to” | ~3 s: „Za mało danych, żeby przygotować Cię do rozmowy…” – za krótkie (7 znaków), brak wymagań, nie wygląda na ogłoszenie |
| przepis na pierogi | ~3 s: brak wymagań, nie wygląda na ogłoszenie (brak stanowiska, obowiązków, oferty) |
| ogłoszenie „Backend Developer .NET” bez lokalizacji, trybu, widełek i etapów; bez notatek i CV | 55 s: lokalizacja / tryb / wynagrodzenie / etapy / CV / ocena / mocne strony / braki = **brak danych**; 7 obszarów, **Kontrola 7 z 7**; wyszukiwanie o firmie przekroczyło 40 s → „O firmie: brak danych – wyszukiwanie przerwane” |

---

# W3 🟣 Dla szybkich – misja, do której wracasz (`mission_runs`)

Zrzut: `lekcja-08-screens/28-misja-rozmowa-historia-wykonan.jpg`, test T6 w `lekcja-08-do-oddania/`.

## Zmiany
- Tabela `mission_runs` (SQL z lekcji, RLS „tylko wlasne wyniki misji”) – już istniała.
- `lib/mission-runs.ts`: `saveMissionRun` / `listMissionRuns` (5 ostatnich) / `getMissionRun` – **klient zalogowanej osoby**
  (`getUserDb()`, klucz publishable + sesja), nie klucz secret; `user_id` wpisuje baza. Czytelne błędy dla braku tabeli
  i braku uprawnień (wskazówka: uruchom ponownie SQL z lekcji).
- `POST /api/missions`: misja z `saveRuns: true` (Rozmowa o pracę) zapisuje `mission`, `input` (JSON pól), `result`
  (JSON wyniku); błąd zapisu nie psuje wyniku – pokazuje ostrzeżenie.
- `GET /api/missions/runs?mission=…`, `GET /api/missions/runs/{id}` – sesja → 401; cudzy wynik = „Nie znaleziono” (RLS).
- Strona: „Ostatnie wykonania (5)” pod misją (data + stanowisko/firma), klik otwiera zapisany wynik („💾 Zapisany wynik nr …”).

## Test
2 wykonania (Backend .NET, Frontend Angular) → lista 2 pozycji → F5 → lista została → klik w starsze → wynik nr 1.
Trzecie wykonanie w testach końcowych → wynik nr 3, lista 3 pozycji. 401 bez logowania dla obu nowych endpointów.
Izolacja drugiego konta i podgląd w Supabase – do zrobienia ręcznie (lista w `lekcja-08-do-oddania/README.md`).
