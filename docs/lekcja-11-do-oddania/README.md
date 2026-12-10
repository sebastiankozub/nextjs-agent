# Zadanie 11 – Premiera: strona powitalna, panel, wykończenie

**Praca domowa: 10 pkt.** Repozytorium: https://github.com/sebastiankozub/nextjs-agent
Aplikacja: **StepByStep** – asystent rozwoju osobistego („Każdy dzień o krok dalej. I widać to na wykresie.”).

## Co zrobiłem na zajęciach

| Warsztat | Poziom | Co powstało | Commit |
|---|---|---|---|
| W1 – strona powitalna | Minimum, Standard, Dla szybkich | strona powitalna pod `/`, rolka 15 s pod `/rolka`, nagłówek i teksty dla nowego odbiorcy | [3045f58](https://github.com/sebastiankozub/nextjs-agent/commit/3045f58), [3bf68c7](https://github.com/sebastiankozub/nextjs-agent/commit/3bf68c7) |
| W2 – panel z wykresami | Minimum, Standard, Dla szybkich | `/admin/dashboard` (wykresy Recharts), `/admin/users` (blokada konta), okres 7/30 dni, tokeny wejście/wyjście, metryki „Dziennik postępów” i „Powracający użytkownicy” | [0963c29](https://github.com/sebastiankozub/nextjs-agent/commit/0963c29), [60b5643](https://github.com/sebastiankozub/nextjs-agent/commit/60b5643), [8164393](https://github.com/sebastiankozub/nextjs-agent/commit/8164393) |
| W3 – wykończenie | Minimum, Dla szybkich (Standard – bez własnej domeny) | ikona, obraz podglądu linku z hasłem, manifest, motyw jasny/ciemny bez mignięcia, przegląd wyglądu wszystkich stron, kolory spójne ze stroną powitalną | [9e3dea2](https://github.com/sebastiankozub/nextjs-agent/commit/9e3dea2), [ce4adb7](https://github.com/sebastiankozub/nextjs-agent/commit/ce4adb7) |

Zrzuty:
- `zrzuty/01-w3-podglad-linku.png` – obraz, który pokazuje się przy wysłaniu linku (hasło ze strony powitalnej, polskie znaki).
- `zrzuty/02-w3-czat-jasny-wybor-stylu.jpg` – czat w jasnym motywie z otwartym menu stylów.
- `zrzuty/03-w3-czat-ciemny.jpg` – ten sam ekran w ciemnym motywie (logo w ciemnej wersji).
- `zrzuty/04-w3-telefon-360px.jpg` – czat na telefonie (360 px).
- `zrzuty/05-w2-panel-przeglad.jpg` – panel administratora, przegląd z wykresem.
- `zrzuty/06-w3-ikona-512.png` – ikona aplikacji.

## Uwagi od 5 osób

> ⚠️ **Do uzupełnienia.** Poniższe 5 uwag to **przewidywane** opinie, przygotowane na podstawie znanych zasad
> projektowania (UX), zanim wyślę link ludziom. Nie są to jeszcze wypowiedzi prawdziwych osób.
> Po zebraniu odpowiedzi wpisuję obok, kto co powiedział (imię albo „osoba 1–5”), i zostawiam tylko te,
> które się potwierdziły.

| # | Co mogłaby powiedzieć osoba, która nie zna projektu | Zasada UX, z której to wynika (po ludzku) | Co z tym zrobić |
|---|---|---|---|
| 1 | „Po zalogowaniu zobaczyłem dziesięć przycisków naraz i nie wiedziałem, od czego zacząć.” | **Im więcej wyborów, tym dłużej się waha** (prawo Hicka). Nowa osoba potrzebuje jednej oczywistej pierwszej czynności, a nie całego menu. | Na start pokazać 3–4 najważniejsze strony (Postępy, Historia, Profil), resztę schować pod „Więcej”. |
| 2 | „Co to jest »model: google/gemini…«, »Briefingi«, »Analiza wiadomości«? Brzmi jak dla informatyka.” | **Mów językiem użytkownika, nie programisty** (heurystyka Nielsena nr 2). Nazwy techniczne odstraszają i nic nie mówią. | Ukryć nazwę modelu przed zwykłymi użytkownikami, przemianować zakładki na proste słowa, np. „Poranne podsumowanie”. |
| 3 | „Wysłałem wiadomość i przez dłuższą chwilę nic się nie działo – myślałem, że się zawiesiło.” | **Pokazuj, co się dzieje** (heurystyka Nielsena nr 1). Przy dłuższym czekaniu człowiek musi widzieć, że program pracuje i ile mniej więcej to potrwa. | Przy dłuższych zadaniach pokazać krótki opis kroku („Szukam w Twoich notatkach…”) i przybliżony czas. |
| 4 | „Napisałem zwykłe pytanie i dostałem komunikat, że to »próba zmiany zasad asystenta«. Poczułem się oskarżony i nie wiedziałem, co mam zmienić.” | **Komunikat o błędzie ma mówić, jak wyjść z problemu** (heurystyka Nielsena nr 9). Sama odmowa zostawia człowieka bez drogi. | Dopisać do odmowy podpowiedź: „Spróbuj zapytać inaczej, np. …” i złagodzić ton. |
| 5 | „Na telefonie pole do pisania i trzy przyciski zajmują jedną trzecią ekranu, rozmowy prawie nie widać.” | **Na telefonie liczy się każdy centymetr i kciuk** (projektowanie „najpierw telefon”, prawo Fittsa). Najważniejsza jest rozmowa i przycisk „Wyślij”. | Na wąskim ekranie schować „Dodaj zdjęcie” i „Wygeneruj obraz” pod jedną ikonę „+”, zostawić pole i „Wyślij”. |

## Jedna rzecz poprawiona po uwagach

**Uwaga 2 – nazwy techniczne.** Zmieniłem tylko teksty, adresy stron zostały te same.

| Było | Jest |
|---|---|
| „model: google/gemini-3.8-flash” pod nazwą – widzi każdy | widzi tylko administrator (do porównywania testów) |
| zakładka „Analiza wiadomości” | „Sprawdź wiadomość” |
| „Baza wiedzy” (menu, tytuł strony, „Dodaj do bazy wiedzy”) | „Moje dokumenty”, „Dodaj dokument”, „Twoje dokumenty” |
| „Baza firmy” / „Baza wiedzy firmy” | „Dokumenty firmy” |
| „Briefingi” / „Poranne briefingi” | „Poranne podsumowania” |

Zrzuty: przed – `zrzuty/02-w3-czat-jasny-wybor-stylu.jpg`, po – `zrzuty/07-poprawka-2-po-proste-nazwy.jpg`
(zrzut „po” jest z konta administratora, dlatego nazwa modelu nadal jest widoczna; zwykłe konto jej nie widzi).

Przy okazji dwa nowe style wyglądu w menu stylów: **Fińska zima** (ciemny: nocny granat, śnieżnobiałe przyciski i dymki,
czarno-biały wzór w romby jak na swetrze) i **Chorwackie lato** (jasne tło, czerwień szachownicy, adriatycki błękit). Kontrast tekstu
w obu co najmniej 4.7:1 (norma WCAG AA: 4.5:1). Zrzuty: `zrzuty/08-styl-finska-zima.jpg`, `zrzuty/09-styl-chorwackie-lato.jpg`.

## Plan prezentacji (5 minut, 3 punkty)

1. **Demo na żywo (2 min)** – link z podglądem w komunikatorze → strona powitalna → logowanie → w czacie
   „Przebiegłem dziś 5 km” → strona `/postepy` z wykresem. Pokazuje hasło „Każdy dzień o krok dalej. I widać to na wykresie.”
2. **Najciekawsza funkcja i własny scenariusz (2 min)** – dziennik postępów: agent sam zapisuje wynik z rozmowy,
   a liczby żyją tylko w bazie (każdy widzi tylko swoje, RLS). Do tego panel administratora z kosztami i blokadą konta.
3. **Czego się nauczyłem (1 min)** – od czatu do produktu: narzędzia agenta, baza wiedzy (RAG), automatyzacje,
   warstwy bezpieczeństwa (limity, filtry, red team), panel i wykończenie przed premierą. Co zrobiłbym dalej: uwagi od 5 osób.
