# Lista do oddania

Stan na 14.12.2026. ✅ = gotowe, ⬜ = do zrobienia przez Ciebie.

Platforma kursu: https://edu.l-a-b-a.pl (kurs „Tworzenie i wdrażanie autonomicznych Agentów AI – edycja 2”).
Każde zadanie ma własną stronę z polem **„Załącz plik z odpowiedzią”** (albo link), **„Dodatkowe uwagi”** i przyciskiem **Prześlij**.
Strony zadań: Zadanie 10 – `…unit=…` (sprawdzone w Chrome), Zadanie 11 – ta sama platforma, pozycja „Zadanie 11 - Przygotowanie produktu”.

Co trzeba oddać w obu zadaniach: **link do kodu lub commita**, **wynik testu** (opis, zrzut lub nagranie) i **krótki opis zmian**.

## Zadanie 10 – Bezpieczeństwo i koszty (12 pkt, termin 17.12.2026, 23:59)

Kryteria: trzy udokumentowane próby i poprawki (3 pkt); walidacja wejścia i filtr wyjścia (2 pkt); limit 50 wiadomości/h (2 pkt); api_usage i limit 10 000 tokenów/dzień (3 pkt); panel z logami, alertami i użytkownikami (2 pkt).

- ✅ Próby ataku przed zabezpieczeniami i po nich – [docs/lekcja-10-do-oddania/README.md](../lekcja-10-do-oddania/README.md)
- ✅ Walidacja wejścia, filtr wyjścia, limit 50/h, `api_usage`, limit dzienny, panel – zrzuty w `docs/lekcja-10-do-oddania/zrzuty/`
- ✅ Link do repo: https://github.com/sebastiankozub/nextjs-agent
- ⬜ **Wyślij agenta 3 osobom** i zapisz ich próby w `ATAKI_TESTOWE.md` (teraz same puste ⬜). Potrzebne do pkt „trzy udokumentowane próby” – obecne próby to Twoje, nie cudze.
- ⬜ **Dopisz krótki opis zmian** w polu „Dodatkowe uwagi” (np. z `docs/lekcja-10-do-oddania/README.md`).
- ⬜ **Prześlij na platformie** (plik z opisem albo link do repo + zrzut panelu `/admin/security`).

## Zadanie 11 – Przygotowanie produktu (10 pkt, termin **22.12.2026**, 23:59)

Kryteria: landing i CTA (2 pkt); dashboard z użytkownikami, rozmowami, tokenami i kosztami (3 pkt); **domena/subdomena i HTTPS (2 pkt)**; ogimage, favicon, PWA i oba motywy (3 pkt).

- ✅ Landing i CTA – strona powitalna, przycisk wejścia
- ✅ Dashboard `/admin/dashboard` (4 kafelki, wykresy, 7/30 dni) – zrzut `docs/lekcja-11-do-oddania/zrzuty/05…`
- ✅ ogimage, favicon, PWA (manifest) i motywy jasny/ciemny – zrzuty `01…`, `02…`, `03…`, `06…`
- ⏭️ **Domena/subdomena i HTTPS (2 pkt) – pominięte (decyzja: bez domeny, bez pytania prowadzącego).** Mamy HTTPS na `nextjs-agent-five.vercel.app`. Te 2 pkt mogą nie zostać przyznane. Plan darmowych opcji zostaje w [docs/plany-na-przyszlosc.md](../plany-na-przyszlosc.md), pkt 4.
- ⬜ **Uwagi od 5 osób.** Obecne 5 punktów w `docs/lekcja-11-do-oddania/README.md` to przewidywania, nie prawdziwe opinie. Wyślij link 5 osobom i wpisz ich słowa (imię albo „osoba 1–5”).
- ⬜ **Napisz, który poziom zrobiłeś w każdym warsztacie** (W1–W3) – do pola „Dodatkowe uwagi”.
- ⬜ **Prześlij na platformie:** link do repo, zrzut dashboardu i krótki opis zmian.
- ⬜ **5-minutowa prezentacja** na ostatnie zajęcia (plan jest w pliku lekcji 11).

## Pozostałe

- ⬜ Zadanie 12 (projekt końcowy) – jeszcze nie sprawdzone. Na platformie przy certyfikatach widnieje „Zablokowane do 16 Dec 2026”.

## Stan wszystkich zadań na platformie (sprawdzone 14.12.2026)

| Zadanie | Platforma | Termin (z dokumentów) | Co brakuje lokalnie (⬜ w `docs/lekcja-NN-*`) |
|---|---|---|---|
| 1 – pierwszy chatbot | ✅ Zaliczono | – | – |
| 2 – instrukcje | ✅ Przesłano | – | – |
| 3 – narzędzia | ✅ Przesłano | 24.11.2026 (minął) | – |
| 4 – ReAct, asystent podróży | ⬜ W trakcie | nieznany (`____`) | zrzut z krokami, dwa zdania, testy W1 (tabela ⬜) |
| 5 – pamięć w Supabase | ⬜ W trakcie | nieznany (`____`) | zmienne na Vercelu, testy W2/W3 (⬜) |
| 6 – baza wiedzy RAG | ⬜ Nie rozpoczęto | nieznany (`____`) | zmienne na Vercelu, testy W2/W3 (⬜) |
| 7 – logowanie | ⬜ W trakcie | **8.12.2026 (minął)** | zrzuty testerów, opinia testerów (⬜) |
| 8 – misje | ⬜ W trakcie | **10.12.2026 (minął)** | własna misja W3, zrzut na czacie (⬜) |
| 9 – cron i webhook | ⬜ W trakcie | nieznany (`____`) | zrzuty crona, wpis „cron” po 7:00, zrzut na czacie (⬜) |
| 10 – bezpieczeństwo | ⬜ W trakcie | 17.12.2026 | patrz wyżej: 3 próby osób, zrzut, przesłanie |
| 11 – produkt | ⬜ W trakcie | 22.12.2026 | patrz wyżej |
| 12 – projekt końcowy | ⬜ Nie rozpoczęto | – | prezentacja końcowa |

Uwaga: platforma pokazuje status „W trakcie” lub „Nie rozpoczęto” przy przycisku „test” każdego zadania. Nie wiem, czy to oznacza brak przesłanej pracy dla wszystkich, czy tylko dla quizu. Sprawdź to przed jutrem na stronie konkretnego zadania.
