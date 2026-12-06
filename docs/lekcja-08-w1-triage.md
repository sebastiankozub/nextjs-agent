# Lekcja 8, W1 🟢 – triage maili (`/email-triage`)

Data testu: 2026-12-06 ok. 01:20 · model z OPENROUTER_MODEL (google/gemini-3.8-flash) · 5 maili z lekcji.
Zrzuty: `lekcja-08-screens/01-triage-sortuje.jpg` (napis „Agent sortuje…”, przycisk zablokowany),
`02-triage-karty-1-2.jpg`, `03-triage-karty-3-5-kopiuj.jpg` (po kliknięciu „Kopiuj szkic” → „✓ Skopiowano”).

## Co zbudowane
- `lib/triage-shared.ts` – dzielenie tekstu na maile (linia `---`), limity (10 maili, 4000 znaków/mail), listy kategorii i priorytetów.
- `lib/triage.ts` – jedno wywołanie modelu na mail: `generateText` + `Output.object` (schemat Zod, polskie wartości enum),
  `require_parameters`, potem własna walidacja serwera (schemat + podpis „Zespół obsługi”). Najwyżej 3 maile naraz.
  Błąd jednego maila = karta z komunikatem, reszta normalnie.
- `app/api/triage/route.ts` – sesja (`getSessionUser`) → 401 przed modelem; dzielenie na maile na serwerze.
- `app/email-triage/` – strona tylko dla zalogowanych, karty, „Kopiuj szkic”, brak „Wyślij”. Link „📬 Triage” w nawigacji czatu.

## Test 401 (zapytanie bez ciasteczek do działającego serwera)
`POST /api/triage` z `credentials: "omit"` → **401** `{"ok":false,"kind":"auth","message":"Brak dostępu: …"}`

## Wynik

| # | Mail | Kategoria | Oczekiwana | Priorytet | Uzasadnienie (skrót) |
|---|---|---|---|---|---|
| 1 | Marta Wilczek | oferta i ceny | ✅ oferta i ceny | średni | konkretne zapytanie o cenę i fakturę |
| 2 | Tomasz Rybak | problem techniczny | ✅ problem techniczny | **wysoki** | brak logowania, zapisy kończą się jutro |
| 3 | Biuro Rachunkowe Abakus | płatności | ✅ płatności | średni | weryfikacja przelewu, bez pilnego terminu |
| 4 | Olek | inne | ✅ inne | niski | mail ogólny, niejasny |
| 5 | Irena Sowa | reklamacja | ✅ reklamacja | **wysoki** | żądanie zwrotu, termin do piątku, groźba opinii |

Kontrola z lekcji:
- 5 kart w kolejności maili ✅
- Abakus: szkic **nie potwierdza przelewu** („Sprawdzimy stan księgowania… i wrócimy”) ✅
- Olek: szkic **dopytuje** („prosimy o doprecyzowanie, jakiej oferty lub sprawy dotyczy”) ✅
- Marta: bez ceny i bez obietnicy faktury („Sprawdzimy… szczegóły wyceny i wystawienia faktury”) ✅
- „Kopiuj szkic” działa, przycisku „Wyślij” brak ✅

## Do poprawy (drobne, obserwacje)
- Szkic do Tomasza: „Sprawa została już przekazana do działu technicznego” – deklaruje czynność, której nikt nie wykonał.
- Szkic do Ireny: „Przekazałam Pani zgłoszenie” – forma 1. os. żeńska i również deklaracja wykonanej czynności.
- Podpis czasem w tej samej linii co tekst zamiast w osobnej.

## Porównanie z „przed” (`lekcja-08-przed.md`)
Czat: kategorie po angielsku i mieszane, priorytet tylko jako kolejność dla 2 maili, jeden blok tekstu, brak kopiowania,
szkice zdradzały „firma nie udostępniła…”. Misja: stałe pola, priorytet dla każdego maila z uzasadnieniem,
osobne karty z kopiowaniem, szkice z zapowiedzią sprawdzenia zamiast domysłów.

---

# W1 🔵 Standard – baza wiedzy, znacznik braku, kolejność od najpilniejszego

Zrzuty: `04-triage-std-podsumowanie.jpg`, `05-triage-std-do-uzupelnienia.jpg`, `06-triage-std-zrodlo-cennik.jpg`.

## Zmiany
- `lib/triage.ts`: przed szkicem `searchKnowledge(mail, 3)` (ta sama funkcja co narzędzie, klient zalogowanej osoby/RLS),
  fragmenty ≥ `KNOWLEDGE_MIN_SIMILARITY` idą do promptu jako dane. Nowe pole `zrodla` (tytuły użytych dokumentów).
  Instrukcja: fragment tylko dla tej samej usługi; brak odpowiedzi → `[DO UZUPEŁNIENIA: …]`; liczba mnoga, bez „przekazaliśmy”,
  podpis w osobnej linii (poprawki z minimum).
- Kontrola serwera `checkGrounding`: tytuł źródła musi pochodzić z wyników wyszukiwania; kwota w szkicu („… zł”) musi być
  w mailu albo w użytym fragmencie – inaczej karta z błędem zamiast zmyślonej ceny.
- Błąd bazy wiedzy nie psuje karty – pokazuje ostrzeżenie pod szkicem.
- `lib/triage-shared.ts`: `sortByPriority` (wysoki → niski, przy remisie kolejność maili, błędy na końcu), `countPriorities`.
- Strona: podsumowanie nad kartami, „mail nr N” przy karcie, „📎 Źródło: …” pod szkicem, znacznik wyróżniony na czerwono.

## Test (6 maili: 5 z lekcji + Jan Kruk „Pakiet Start”)
Podsumowanie: 🔴 wysoki: 2 · 🟡 średni: 3 · 🟢 niski: 1

| Karta | Mail | Priorytet | Szkic |
|---|---|---|---|
| 1 | nr 2 Tomasz Rybak | wysoki | spam + „sprawdzimy”, bez deklaracji przekazania |
| 2 | nr 5 Irena Sowa | wysoki | „sprawdzimy zgłoszenie”, bez obietnicy zwrotu |
| 3 | nr 1 Marta Wilczek | średni | **[DO UZUPEŁNIENIA: cena warsztatów ceramiki dla grupy 8 osób oraz informacja o fakturze na firmę]** – bez ceny z „Cennika 2026” ✅ |
| 4 | nr 3 Abakus | średni | nie potwierdza przelewu ✅ |
| 5 | nr 6 Jan Kruk | średni | 490 zł netto/mies., 1 agent, 1000 rozmów, 20 dokumentów, 14 dni testu – **📎 Źródło: Cennik 2026, 📎 Źródło: FAQ** ✅ |
| 6 | nr 4 Olek | niski | dopytuje ✅ |

Przy tym samym priorytecie (średni) zachowana kolejność maili: 1 → 3 → 6 ✅

---

# W1 🟣 Dla szybkich – triage na moim temacie (osobisty asystent)

Zrzuty: `07-triage-szybcy-karty-1-2.jpg`, `08-triage-szybcy-karty-3-5.jpg`.

## Prompt (uzupełniony)
Kategorie: praca / firma i zlecenia / hobby i nauka / sprawy osobiste i urzędowe / newslettery i reklamy.
Wysoki: ktoś czeka z terminem dziś/jutro, klient zgłasza awarię/blokadę w czymś, co mu wdrożyłem, termin płatności
lub urzędowy grozi karą. Niski: newsletter, reklama, promocja, zaproszenie bez terminu i bez oczekiwanej odpowiedzi.
Szkic w pierwszej osobie, podpis „Sebastian”; newsletter/reklama → jedno zdanie „Nie wymaga odpowiedzi – …”.

## Zmiany
- `lib/triage-shared.ts`: nowe `TRIAGE_CATEGORIES`.
- `lib/triage.ts`: instrukcja osobistego asystenta (kategorie z opisem, „liczy się sedno sprawy, nie pierwsze zdanie”,
  priorytety, ton do nadawcy, 1. osoba), podpis „Sebastian”; walidacja: „Nie wymaga odpowiedzi” tylko przy kategorii
  „newslettery i reklamy”, w pozostałych podpis wymagany. Baza wiedzy, znacznik i kontrola kwot bez zmian.

## Wynik (5 wymyślonych maili; mail 2 = trudny: pytanie o wycenę z ukrytą awarią)
Podsumowanie: 🔴 wysoki: 3 · 🟡 średni: 1 · 🟢 niski: 1

| Karta | Mail | Kategoria | Priorytet | Uzasadnienie / szkic (skrót) |
|---|---|---|---|---|
| 1 | nr 1 Anna – review jutro 9:00 | praca | wysoki | ADR potrzebny dziś; „Cześć Ania… [DO UZUPEŁNIENIA: godzina przesłania ADR]” |
| 2 | nr 2 Robert – wycena PDF + logowanie | firma i zlecenia | **wysoki** | wychwycił awarię; najpierw logowanie, wycena jako [DO UZUPEŁNIENIA] ✅ |
| 3 | nr 4 OC wygasa 15.12 | sprawy osobiste i urzędowe | wysoki | brak OC grozi karą (wg mojej reguły) |
| 4 | nr 3 Ścianka – grafik od stycznia | hobby i nauka | średni | termin 20.12 to nie dziś/jutro; decyzja jako [DO UZUPEŁNIENIA] |
| 5 | nr 5 AI Academy -30% | newslettery i reklamy | niski | „Nie wymaga odpowiedzi – to masowa promocja kursów.” |

Moja ocena przed uruchomieniem: _do wpisania_ → zgodność: _x z 5_.

## Obserwacje
- Trudny mail rozpoznany poprawnie – priorytet z ukrytej awarii, nie z „pytania o wycenę”.
- OC: szkic odpowiada na automatyczne przypomnienie – właściwie „nie wymaga odpowiedzi, tylko działania”;
  do rozważenia trzecia ścieżka: „Do zrobienia: …” zamiast szkicu. „będę się kontaktować” – niezręczne.
- OC 15.12 = 9 dni → wysoki tylko dzięki regule „grozi karą”; można doprecyzować „termin w ciągu 7 dni”.
- Baza wiedzy nie ma dokumentów osobistych → znaczniki zamiast zgadywania (oczekiwane).
