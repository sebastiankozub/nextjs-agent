# Lekcja 8, W2 – misje `/misje`

## Krok A 🟢 – misja „Raport”

Data testu: 2026-12-06 ok. 11:55 · zrzuty: `11-misja-raport-agent-pracuje.jpg`, `12-misja-raport-wynik.jpg`, `13-misja-raport-zrodla.jpg`.

### Zmiany
- `lib/web-search.ts` – `searchWeb()`: wyszukiwanie wydzielone z czatu (to samo wywołanie OpenRouter `webSearch`,
  linki tylko z `result.sources`). Narzędzie czatu `wyszukajWInternecie` (`lib/chat/tools.ts`) korzysta z tej funkcji
  – działanie bez zmian. (Kurs podaje `lib/model.ts` – u nas wyszukiwanie było w `lib/chat/tools.ts`.)
- `lib/missions.ts` – **rejestr misji w jednym miejscu**: id, nazwa, opis, pola formularza, instrukcja dla modelu,
  funkcja wykonująca; `publicMissions()` → do przeglądarki bez instrukcji; `parseMissionInput()` – pola tylko z definicji,
  wymagalność, maks. długość. Typy wspólne: `lib/missions-shared.ts` (wynik = sekcje: tekst / punkty / linki / komunikat).
- `lib/mission-report.ts` – dwa kroki:
  1. agent z narzędziem `wyszukaj` (sam układa 2–3 zapytania; limit 3 wyszukiwań, `isStepCount(AGENT_MAX_STEPS)`
     jak w czacie, 45 s na szukanie); serwer zbiera streszczenia i linki,
  2. raport w ustalonych polach (`Output.object` + walidacja Zod: podsumowanie, 4–6 informacji, 2–3 wnioski)
     tylko ze streszczeń. **Sekcję „Źródła” składa serwer** z linków z wyszukiwania – model nie może dopisać adresu.
     Brak wyników → raport mówi wprost „Wyszukiwanie … nie zwróciło stron”, bez wołania modelu.
- `POST /api/missions` – sesja → 401 przed modelem; nic nie zapisuje w bazie i nic nie wysyła.
- `/misje` (tylko dla zalogowanych) – lista misji, formularz z pól definicji, „Agent pracuje…” + blokada,
  błąd po polsku z odblokowaniem; link „🎯 Misje” w nawigacji.

### Test
- `POST /api/missions` bez ciasteczek → **401**.
- Temat: „Jak małe firmy w Polsce używają agentów AI do obsługi klienta” → wynik po ok. 45 s.
- Sekcje w kolejności: Podsumowanie (3 zdania) / Najważniejsze informacje (5 punktów) / Wnioski (2) / Źródła ✅
- **Źródła: 29 klikalnych linków, 29 różnych stron z 25 domen** (m.in. rzecznikmsp.gov.pl, parp.gov.pl, ey.com).
  Mój typ na czacie: ___ źródeł.

### Obserwacje
- Wyszukiwarka OpenRouter (`engine: native`) zwraca dużo więcej cytowań niż `maxResults: 3` – 3 zapytania dały 29 stron.
  Lista jest prawdziwa, ale długa i nie wiadomo, który punkt z której strony – to rozwiąże poziom 🔵 (fakty z numerem źródła).
- Fakty mają konkretne liczby (25% MŚP, 83% organizacji, 1600 połączeń) – do kontroli w źródłach przed użyciem.

## Krok B 🟢 – misja „Porównanie trzech firm”

Data testu: 2026-12-06 ok. 12:07 · zrzuty: `14-misja-porownanie-formularz.jpg` („Agent pracuje…”), `15-misja-porownanie-tabela-zrodla.jpg`.

### Zmiany
- `lib/mission-compare.ts` – dwa kroki (wyszukiwanie z wynikiem w ustalonych polach w jednym wywołaniu nie łączy się –
  linki z `webSearch` przychodzą tylko przy zwykłym tekście):
  1. `searchWeb` osobno dla każdej firmy, **równolegle** (3 wyszukiwania naraz – całość mieści się w minucie);
  2. tabela w ustalonych polach (`Output.object`): wiersz na kryterium, 3 wartości, rekomendacja {firma, uzasadnienie}.
- Walidacja serwera: dokładnie te kryteria i w tej kolejności, 3 wartości w wierszu, rekomendacja = jedna z trzech firm
  albo „brak danych”; firma, dla której wyszukiwanie się nie udało → wszystkie jej komórki „brak danych”.
  **Tabelę i źródła (osobno dla każdej firmy) składa serwer**; model nie pisze tabeli w tekście ani adresów.
- Rejestr misji: druga pozycja w `lib/missions.ts` (3 pola + „Kryteria”), `validate`: 3 różne firmy, 2–5 różnych kryteriów.
  Błąd danych wejściowych → 400 z komunikatem po polsku.
- Strona: tabela (firmy w kolumnach, kryteria w wierszach), „brak danych” wyróżnione, rekomendacja, źródła.

### Test – Duolingo / Babbel / Busuu, kryteria z lekcji (wynik po ok. 46 s)

| Kryterium | Duolingo | Babbel | Busuu |
|---|---|---|---|
| cena miesięczna w Polsce | 34,99–59,99 zł (od 18,75 zł/mies. rocznie) | 49,99 zł (od 22,50 zł/mies. rocznie) | ok. 50–80 zł (App Store 56,99 zł, od 25–35 zł/mies. rocznie) |
| liczba języków | ponad 40 (9 z polskiego) | 14 (2 z polskiego) | 14 |
| czy jest wersja darmowa | tak (z reklamami i życiami) | nie (tylko pierwsza lekcja) | tak (podstawowe lekcje, z reklamami) |

Rekomendacja: **Duolingo** – darmowy dostęp do wszystkich kursów, najwięcej języków, najniższa cena wyjściowa.
Źródła: po 5 linków na firmę (strony producentów, App Store, centra pomocy, porównania cen).
Mój typ na czacie: ______ .

### Obserwacje
- Każda komórka ma wartość – nie było potrzeby „brak danych” (sprawdzimy w 🔵 z kryterium „pracownicy biura w Krakowie”).
- Ceny są widełkami z różnych źródeł (App Store vs strona) – w tabeli nie widać, z którego źródła jest wartość.
- Rekomendacja nie ma warunku („jeśli zależy Ci na…”) – to poziom 🔵.

## 🔵 Standard – fakty z numerami źródeł, rekomendacja z warunkiem, data wykonania

Zrzuty: `16-raport-std-fakty-z-numerami.jpg`, `17-raport-std-zrodla-data.jpg`, `18-porownanie-std-brak-danych-warunek.png`,
`19-porownanie-std-data-wykonania.png`.

### Zmiany
- `lib/web-search.ts`: przy każdym linku zapisuję **fragment** – treść strony z adnotacji `url_citation` OpenRoutera
  (`providerMetadata.openrouter.content`) + zdanie streszczenia, które ten link potwierdza (`startIndex`/`endIndex`).
  Czat dostaje źródła jak dotąd (bez fragmentów).
- Raport: model dostaje streszczenia + ponumerowane źródła [1]…[n] z fragmentami (maks. 20). Pola: `fakty[{tresc, zrodlo}]`,
  `nie_ustalono` (1–4), `wnioski` (tylko interpretacje). Serwer sprawdza, że numer istnieje na liście, numeruje użyte źródła
  od 1 w kolejności użycia, dopisuje „[n]” do faktu. Sekcje: Podsumowanie / Fakty / Czego nie udało się ustalić / Wnioski /
  Źródła (ponumerowane = te z faktów) / Pozostałe przejrzane strony.
- Porównanie: rekomendacja `{firma, warunek, uzasadnienie}` → „X – najlepszy wybór, jeśli zależy Ci na …”.
  Gdy „brak danych” > 1/3 komórek → serwer pokazuje „Nie ma podstaw do rekomendacji” (niezależnie od modelu).
- **Kontrola „bez zgadywania” w tabeli** (znalezisko z testu, niżej): każda komórka ma `dowod` – dosłowny cytat ze
  streszczenia TEJ firmy; serwer sprawdza go (≥80% słów cytatu w streszczeniu). Brak dowodu, dowód typu „nie znaleziono…”
  albo samodzielne „0” → „brak danych” + komunikat „Serwer zamienił na »brak danych« N wartości…”.
  Dowód widać po najechaniu myszą na komórkę.
- Pod każdym wynikiem: „🕒 Misja wykonana: 6 grudnia 2026 12:20:52” (strefa Europe/Warsaw).

### Test raportu (ten sam temat, ok. 71 s)
Fakty z numerami: 32% MŚP z botami w 2025 (9% w 2022) [1]; 52% widzi potencjał AI [2]; 6% używa AI w sprzedaży
zagranicznej [2]; voiceboty jako recepcja [3]; 83% contact center redukuje koszty [4]. Czego nie ustalono: odsetek per branża,
koszty wdrożenia. Źródła: 4 ponumerowane (wsparcie.ai, e-biznes.pl, wprowadzamy.ai, ey.com) + 5 pozostałych przejrzanych.

### Test porównania – kryterium „liczba pracowników biura w Krakowie”
| Próba | Ostatni wiersz | Co się stało |
|---|---|---|
| 1 (tylko instrukcja) | `brak biura (0)` ×3 | model zgadł i wpisał zero ❌ |
| 2 (+ kontrola „(0)”) | `0 (brak biura)`, `brak biura`, `brak biura` | zero w innym zapisie, „brak biura” z niczego ❌ |
| 3 (+ dowód-cytat) | `brak biura (0 pracowników)` ×3, dowód: „Duolingo nie posiada biura w Krakowie…” | dowód prawdziwy – **to streszczenie wyszukiwarki tak twierdzi**; zero nadal ❌ |
| 4 (+ każde samodzielne „0”) | **brak danych ×3** ✅ | „Serwer zamienił na »brak danych« 2 wartości…” |
| 5 (użytkownik, „Bussuu”) | `brak danych`, `brak biura`, `brak biura` ❌ | słowna odpowiedź na pytanie o liczbę przeszła |
| 6 (+ kryterium liczbowe wymaga liczby) | **brak danych ×3** ✅ | „…3 wartości…”; wyjątki: „0 zł”, „darmowa” przy cenie |

Reguła 6: kryterium z „liczba / ile / cena / koszt / kwota / opłata / stawka / odsetek / procent / wynagrodzenie” → komórka
musi zawierać cyfrę (albo „darmowa/bezpłatna”), inaczej „brak danych”. Rekomendacja: zdanie z warunkiem wyróżnione
(pogrubione, z ramką), uzasadnienie pod spodem.

Rekomendacja (próba 4): „Duolingo – najlepszy wybór, jeśli zależy Ci na najniższej cenie miesięcznej oraz największym
wyborze języków.” + uzasadnienie z wartości tabeli. 3/9 komórek „brak danych” (= 1/3, nie więcej) → rekomendacja pokazana.

### Obserwacje / ograniczenia
- Instrukcja „nie zgaduj, nie wpisuj zera” **nie wystarczyła** – pomogła dopiero kontrola na serwerze (dowód + zero).
- Streszczenie wyszukiwarki samo bywa „pewne siebie” („nie posiada biura w Krakowie”) – dowód sprawdza zgodność ze
  streszczeniem, nie z treścią strony.
- Ceny Busuu różnią się między uruchomieniami (56,99 zł / 43,49 zł Premium) – różne strony, różne plany.
- Raport z fragmentami trwa dłużej (71 s vs 46 s) – ponad minutę z lekcji.
- Kryterium o pracownikach ściąga strony z danymi osób (katalogi pracowników) – nie fotografuję tej listy źródeł.

### Poprawka – limit czasu wyszukiwania (test użytkownika, 13:03)
5 kryteriów („cena miesięczna, liczba języków, rodzaj abonamentu, ilu ludzi zatrudnia, ile w Krakowie?”): wyszukiwanie
dla Duolingo przekroczyło wspólny limit 45 s → cała kolumna „brak danych”, 6/15 braków → „Nie ma podstaw do rekomendacji”
(poprawna reakcja), ale komunikat był po angielsku i schowany w źródłach.
Zmiany: szukanie 55 s + tabela 30 s (razem < 90 s endpointu), komunikat po polsku („wyszukiwanie trwało za długo…”),
notka przy tabeli „Brak wyników wyszukiwania dla: … – uruchom ponownie”, w rekomendacji dopisek o nieudanym wyszukiwaniu.
Powtórka: pełna tabela 5×3, ostatni wiersz „brak danych” ×3, rekomendacja z warunkiem, 60 s.

## 🟣 Dla szybkich – „Dla kogo wybieramy” i eksperyment

Zrzuty: `20-porownanie-szybcy-maly-budzet.png`, `21-porownanie-szybcy-cena-nie-gra-roli.png`.

### Zmiany
- Pole „Dla kogo wybieramy (opcjonalnie)”, maks. 200 znaków; trafia do promptu jako dane (`<<< >>>`).
- Rekomendacja ma pole `dla_kogo` – jak opis wpływa na wybór; serwer odrzuca rekomendację bez odniesienia, gdy opis podano.
  Na ekranie: wyróżnione „X – najlepszy wybór, jeśli…”, uzasadnienie, punkt „Dla kogo: „…” – …”.
- „Kopiuj jako tekst” przy wyniku obu misji (`missionResultToText`: tytuł, sekcje, tabela w kolumnach „|”, źródła, data).

### Eksperyment (Duolingo / Babbel / Busuu; cena miesięczna w Polsce, liczba języków, czy jest wersja darmowa)

| Próba | Dla kogo | Ceny w tabeli | Rekomendacja |
|---|---|---|---|
| 1 | dla trzyosobowego biura z małym budżetem | Duolingo 34,99–59,99 · Babbel 49,99 · **Busuu 56,99 (okresowo 25,99–39,99)** | **Duolingo** – „nauka bez kosztów… lub tania opcja zespołowa”; dla kogo: brak stałych opłat |
| 2 | to samo, bez zmian | Duolingo 34,99–59,99 · Babbel 49,99 · **Busuu od 34,99 do 56,99** | **Duolingo** – „zerowe koszty nauki dla pracowników + ponad 40 języków” |
| 3 | cena nie gra roli, liczy się najlepsza metoda nauki do rozmów w pracy | Duolingo 34,99–59,99 · Babbel 49,99 za język · **Busuu 43,49 / 52,99** | **Nie ma podstaw do rekomendacji** – tabela ma tylko ceny, liczbę języków i wersję darmową, nic o metodzie nauki |

Wnioski:
1. **Powtarzalność:** rekomendacja ta sama (Duolingo), uzasadnienie innymi słowami; **ceny Busuu różne w każdej próbie**
   (różne strony i plany) – tabela to migawka wyszukiwania, nie cennik.
2. **Wpływ „dla kogo”:** opis przeciwny nie przerzucił rekomendacji na Babbel – agent uczciwie powiedział, że kryteria
   w tabeli nie pozwalają ocenić „metody nauki”. Wniosek dla użytkownika: kryteria trzeba dobrać do celu (np. dodać
   „konwersacje z lektorem”, „kursy biznesowe”).
3. **Czy zaufałbym tabeli bez klikania w źródła?** Nie – liczby (szczególnie ceny) zmieniają się między uruchomieniami;
   tabela dobrze porządkuje temat, ale wartości przed decyzją trzeba sprawdzić w źródłach (dowód po najechaniu pomaga).
