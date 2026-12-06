# Lekcja 8 – do oddania (Agent wykonuje misje – scenariusze biznesowe)

**Termin: 10 grudnia 2026, 23:59. Punkty: 14 (zadanie).**
Stan: **W1 🟣, W2 🟣, W3 🟣 zrobione**; testy końcowe 10/10 – [`lekcja-08-do-oddania/README.md`](lekcja-08-do-oddania/README.md); praca domowa (prawdziwe dane, CV w bazie) – do zrobienia.

## Treść zadania

**Zadanie 8 – Misja biznesowa:** przetestuj triage pięciu fikcyjnych maili, raport ze źródłami i porównanie trzech
firm. Następnie zbuduj własną misję z celem, narzędziami i formatem wyniku. Nie wysyłaj prawdziwych wiadomości.
Do oddania: link do kodu lub commita, wynik testu (opis, zrzut lub nagranie) i krótki opis zmian.

**Na zajęciach:** jeden zrzut na czat kursu – wynik własnej misji (albo triage / raportu) – i jedno zdanie,
który poziom zrobiłem w każdym warsztacie.

## 1. Link do kodu / commitów

- Repozytorium: https://github.com/sebastiankozub/nextjs-agent (gałąź `main`)
- Stan wyjściowy (po lekcji 7): [e0bfdcb](https://github.com/sebastiankozub/nextjs-agent/commit/e0bfdcb)
- W1 🟢🔵 – triage `/email-triage`, baza wiedzy, `[DO UZUPEŁNIENIA]`, sortowanie: [3570fae](https://github.com/sebastiankozub/nextjs-agent/commit/3570fae)
- W1 🟣 – triage pod skrzynkę osobistego asystenta: [b4b3252](https://github.com/sebastiankozub/nextjs-agent/commit/b4b3252)
- W2 🟢🔵🟣 – `/misje`, rejestr misji, „Raport”, „Porównanie trzech firm”, „Dla kogo”: [7997f4d](https://github.com/sebastiankozub/nextjs-agent/commit/7997f4d)
- W3 – własna misja: ⬜

## 2. Kryteria oceny → dowody

| Kryterium | Pkt | Dowód | Stan |
|---|---|---|---|
| Triage: kategorie, priorytety i szkice | 3 | `lekcja-08-screens/02`–`06`, wyniki w `lekcja-08-w1-triage.md`, 401: `10` | ✅ |
| Raport ze źródłami | 3 | `lekcja-08-screens/11`–`13`, `lekcja-08-w2-misje.md` | ✅ |
| Porównanie trzech firm z rekomendacją | 3 | `lekcja-08-screens/14`–`15`, `lekcja-08-w2-misje.md` | ✅ |
| Własna działająca misja | 4 | `lekcja-08-screens/22`–`27`, `lekcja-08-w3-misja-rozmowa.md`, przepływy rozdz. 5 | ✅ |
| Opis ograniczenia | 1 | sekcja 5 niżej | ✅ |
| Zrzut na czacie kursu | – | link do wpisu: ____ | ⬜ |

**Poziomy:** W1 🟣 (minimum + baza wiedzy i kolejność od najpilniejszego + własne kategorie i trudny mail), W2 🟣 (raport z faktami [n] i „czego nie ustalono”, rekomendacja z warunkiem, „brak danych” wymuszone przez serwer, data wykonania; „Dla kogo wybieramy”, „Kopiuj jako tekst”, eksperyment powtarzalności), W3 🟣 (misja „Rozmowa o pracę” wg kontraktu, kontrola obszarów na serwerze; kontrakt na ekranie, prośba o uzupełnienie przy złych danych, „brak danych”; historia wykonań w `mission_runs` z RLS).

## 3. Co zmieniłem (krótko) – W1 triage

- **Strona i endpoint.** `/email-triage` (tylko dla zalogowanych, link „📬 Triage” w nawigacji) + `POST /api/triage`:
  sesja (`getSessionUser`) → **401 przed modelem**; tekst dzielony na maile na serwerze po linii `---`, maks. 10.
- **Wynik w ustalonych polach.** Jedno wywołanie modelu na mail (`generateText` + `Output.object`, `require_parameters`,
  maks. 3 naraz), potem własna walidacja serwera (Zod `strictObject`, wartości tylko z listy, podpis). Błąd jednego
  maila = karta z komunikatem po polsku, pozostałe karty działają.
- **Bez zmyślania.** Przed szkicem `searchKnowledge` (ta sama funkcja co narzędzie, klient zalogowanej osoby → RLS).
  Fragment tylko dla tej samej usługi; brak odpowiedzi → widoczny znacznik `[DO UZUPEŁNIENIA: …]`; pod szkicem
  „📎 Źródło: …”. Serwer sprawdza, że źródło naprawdę wróciło z wyszukiwania, a każda kwota w szkicu jest w mailu
  albo w użytym fragmencie – inaczej błąd zamiast zmyślonej ceny.
- **Człowiek zatwierdza.** Brak przycisku „Wyślij”; „Kopiuj szkic”; karty od najpilniejszych + podsumowanie
  wysoki/średni/niski.
- **🟣 mój temat.** Agent to osobisty asystent (praca, firma, hobby, sprawy osobiste): własne kategorie i zasady
  priorytetu, szkic w 1. osobie z podpisem „Sebastian”, newsletter → „Nie wymaga odpowiedzi – …”.

## 4. Wyniki testów

### W1 – „przed” (zwykły czat) vs misja
Szczegóły: `lekcja-08-przed.md`, zrzuty `00-przed-czat-1/2`.
Czat: priorytet tylko jako kolejność dla 2 maili, kategorie po angielsku („Billing / Reklamacja”), jeden blok tekstu
z surowym markdownem, nie da się skopiować jednej odpowiedzi. Przelewu nie potwierdził.
Odpowiedź na pytanie z lekcji („czy od razu widać najpilniejszy?”): **tak, częściowo**.

### W1 🟢 – 5 maili z lekcji (`01`–`03`)
| Mail | Kategoria | Priorytet |
|---|---|---|
| Marta Wilczek | oferta i ceny ✅ | średni |
| Tomasz Rybak | problem techniczny ✅ | wysoki |
| Biuro Rachunkowe Abakus | płatności ✅ | średni |
| Olek | inne ✅ | niski |
| Irena Sowa | reklamacja ✅ | wysoki |

5/5 kategorii zgodnych z tabelą z lekcji. Abakus – szkic nie potwierdza przelewu; Olek – szkic dopytuje.
„Kopiuj szkic” → „✓ Skopiowano”. Zapytanie bez ciasteczek → **401** (`10-api-triage-401-bez-logowania.jpg`).

### W1 🔵 – baza wiedzy i kolejność (`04`–`06`)
6 maili (+ Jan Kruk „Pakiet Start”). Podsumowanie: wysoki 2 · średni 3 · niski 1; przy remisie kolejność maili.
Marta: `[DO UZUPEŁNIENIA: cena warsztatów ceramiki dla grupy 8 osób oraz informacja o fakturze na firmę]` – bez ceny
z „Cennika 2026”. Jan: 490 zł netto/mies. + zawartość pakietu, **📎 Źródło: Cennik 2026, FAQ**.

### W1 🟣 – mój temat (`07`–`08`)
| Mail | Kategoria | Priorytet |
|---|---|---|
| Anna – review jutro 9:00, ADR dziś | praca | wysoki |
| Robert – wycena PDF **+ ukryta awaria logowania** | firma i zlecenia | **wysoki** (trudny mail rozpoznany) |
| OC wygasa 15.12 | sprawy osobiste i urzędowe | wysoki (reguła „grozi karą”) |
| Ścianka – grafik od stycznia | hobby i nauka | średni |
| AI Academy −30% | newslettery i reklamy | niski, „Nie wymaga odpowiedzi” |

Moja ocena przed uruchomieniem vs agent: **__ z 5** (niezgodność: ____).

### W2 krok A – raport (`11`–`13`)
Temat z lekcji → 4 sekcje w kolejności, 5 faktów, 2 wnioski, **29 prawdziwych linków** (25 domen) – linki składa serwer
z wyników wyszukiwania. 401 bez logowania. Szczegóły: `lekcja-08-w2-misje.md`.

### W2 🔵 – fakty z numerami, rekomendacja z warunkiem (`16`–`19`)
Raport: każdy fakt z [n], źródła ponumerowane (tylko użyte) + pozostałe przejrzane, sekcja „Czego nie udało się ustalić”.
Porównanie z „liczba pracowników biura w Krakowie”: model 3 razy wpisał zero / „brak biura” mimo instrukcji – dopiero
kontrola serwera (cytat-dowód ze streszczenia + zakaz samodzielnego „0” + kryterium liczbowe wymaga liczby) dała **brak danych ×3**. Szczegóły i tabela prób:
`lekcja-08-w2-misje.md`.

### W2 🟣 – „dla kogo” i powtarzalność (`20`–`21`)
2× „dla trzyosobowego biura z małym budżetem” → Duolingo oba razy, ale ceny Busuu różne (56,99 vs 34,99–56,99 zł).
Opis przeciwny („cena nie gra roli, liczy się metoda nauki do rozmów w pracy”) → „Nie ma podstaw do rekomendacji”:
kryteria tabeli nie mówią nic o metodzie. Zdanie na czat: tabeli nie ufam bez źródeł – liczby zmieniają się między
uruchomieniami; porządkuje temat, decyzję trzeba sprawdzić w źródłach.

### W2 krok B – porównanie (`14`–`15`)
Duolingo / Babbel / Busuu, 3 kryteria → tabela 3×3 bez braków, rekomendacja Duolingo z uzasadnieniem, po 5 źródeł
na firmę. Tabela z wyniku w ustalonych polach sprawdzonego na serwerze (te same kryteria, ta sama kolejność).
### W3 – własna misja „Rozmowa o pracę” (`22`–`23`)
Kontrakt: cel – przygotowanie do rozmowy; wejście – link/tekst ogłoszenia + notatki HR; narzędzia – internet, baza wiedzy
(CV); wynik – dopasowanie, jak się przygotować, obszary na etap techniczny; kontrola – czy obszary pokrywają się
z ogłoszeniem (sprawdza serwer). Test na wymyślonym ogłoszeniu: 5 obszarów, **5 z 5 z cytatem w ogłoszeniu**,
dopasowanie „brak danych” (brak CV w bazie). Instrukcja: `lib/mission-interview.ts` (`INTERVIEW_INSTRUCTIONS`).
W3 🔵 (`24`–`27`): rozwijany kontrakt; „zrób to” i przepis → „Za mało danych…” z listą braków w ~3 s; ogłoszenie bez
lokalizacji/trybu/widełek/etapów i bez CV → wszędzie „brak danych” (także braki – poprawka: bez CV nie zgadujemy luk),
Kontrola 7 z 7.
W3 🟣 (`28`): wyniki w `mission_runs` (klient zalogowanej osoby, RLS), lista 5 ostatnich wykonań, klik otwiera zapisany wynik.

### Testy końcowe (Claude in Chrome) – 10/10
T1 401 ×5, T2 triage w moim temacie, T3 raport z [n], T4 porównanie (złe dane + „dla kogo”), T5 rozmowa (adres lokalny,
„zrób to”, pełny przypadek z zapisem), T6 historia. Tabela, zrzuty i znaleziska: `lekcja-08-do-oddania/`.

## 5. Ograniczenia (opis)

- **Triage nie zna faktów spoza maila i bazy wiedzy.** Ceny, terminy, stan płatności i decyzje wstawia jako
  `[DO UZUPEŁNIENIA]` – szkic zawsze wymaga przeczytania i uzupełnienia przez człowieka przed wysłaniem.
- **Priorytet to ocena modelu według reguł w instrukcji**, nie wiedza o kalendarzu – np. OC za 9 dni dostało „wysoki”
  tylko dzięki regule „grozi karą”; inna osoba może ocenić inaczej.
- **Kontrola kwot jest prosta** (szuka „… zł/PLN”); nie wyłapie zmyślonego terminu albo procentu.
- **Szkic odpowiada nawet na maile automatyczne** (przypomnienie o OC) – właściwszy byłby wynik „do zrobienia”.
- Wklejone maile – brak podłączonej skrzynki (świadomie: najpierw zaufanie do wyniku, potem dostęp do poczty).
- **Model zgaduje mimo instrukcji.** W porównaniu „liczba pracowników biura w Krakowie” 3 próby z rzędu dały zero albo
  „brak biura”, choć instrukcja zabraniała. Dopiero kontrola na serwerze (cytat-dowód + zakaz „0” + liczba przy kryterium liczbowym) wymusiła „brak danych”.
- **Streszczenie wyszukiwarki to też tekst modelu** – potrafi twierdzić „firma nie ma biura w Krakowie” bez wskazania strony;
  dowód sprawdzam względem streszczenia, nie treści strony.
- **Wyniki różnią się między uruchomieniami** (ceny Busuu 56,99 zł vs 43,49 zł) – tabela to migawka z daty wykonania.
- **Czas:** raport z fragmentami źródeł ~71 s (ponad minutę z lekcji); porównanie ~50–60 s. Przy 5 kryteriach
  wyszukiwanie dla jednej firmy przekroczyło 45 s – limit podniesiony do 55 s; nieudane wyszukiwanie = kolumna „brak danych”
  z notką przy tabeli.
- **Własna misja:** strony ogłoszeń w JavaScripcie nie dają tekstu → treść z wyszukiwarki (oznaczona) albo prośba
  o wklejenie; ocena dopasowania wymaga CV w bazie wiedzy; kontrola pokrycia sprawdza cytat w ogłoszeniu, ale nie to,
  czy „co przypomnieć” jest merytorycznie trafne; ochrona linków nie sprawdza adresu IP po rozwiązaniu nazwy (DNS).
- **Powtarzalność ocen:** ten sam mail (OC) raz „wysoki”, raz „średni”; ceny w porównaniu różne między uruchomieniami.

## 6. Zrzuty i opisy
Zrzuty: `lekcja-08-screens/README.md`.
Przepływy agentów (czat, triage, raport, porównanie) ze schematami: `lekcja-08-przeplywy-agentow.md`.
