# Lista do oddania

Stan na 14.12.2026 (strony zadań sprawdzone w Chrome). ✅ = gotowe, ⬜ = do zrobienia przez Ciebie.

Platforma kursu: https://edu.l-a-b-a.pl (kurs „Tworzenie i wdrażanie autonomicznych Agentów AI – edycja 2”), lewe menu → „Zadanie N”.
Na stronie zadania: przycisk **Start** → pole **„Załącz plik z odpowiedzią”** (można dodać kilka plików), **„Dodatkowe uwagi”**, **Prześlij**.
Wzór, jak to wyglądało w zadaniu 2: zrzuty `.png` (przed/po) + pliki `.md` z opisem zmian i wynikami testów.

Zadania 4–12 wymagają tego samego: **link do kodu lub commita**, **wynik testu** (opis, zrzut lub nagranie) i **krótki opis zmian**.
Wszystko to jest w plikach `docs/lekcja-NN-oddanie.md` – wystarczy je załączyć razem ze zrzutami.

## Stan wszystkich zadań

| Zadanie | Pkt | Termin | Na platformie | Do zrobienia |
|---|---|---|---|---|
| 1 – pierwszy chatbot | – | – | ✅ zaliczone | – |
| 2 – instrukcje | – | – | ✅ przesłane 12.11, czeka na ocenę | – |
| 3 – narzędzia | – | – | ✅ przesłane 20.11, czeka na ocenę | – |
| 4 – ReAct, asystent podróży | 16 | 26.11 (minął) | ⬜ nieprzesłane | zrzuty – patrz niżej |
| 5 – pamięć w Supabase | 12 | 1.12 (minął) | ⬜ nieprzesłane | zrzuty – patrz niżej |
| 6 – baza wiedzy RAG | 16 | 3.12 (minął) | ⬜ nieprzesłane | zrzuty – patrz niżej |
| 7 – logowanie | 12 | 8.12 (minął) | ⬜ nieprzesłane | gotowe do wysłania |
| 8 – misje | 14 | 10.12 (minął) | ⬜ nieprzesłane | gotowe do wysłania |
| 9 – cron i webhook | 12 | **15.12 (jutro)** | ⬜ nieprzesłane | zrzut crona z Vercela |
| 10 – bezpieczeństwo | 12 | 17.12 | ⬜ nieprzesłane | gotowe do wysłania |
| 11 – produkt | 10 | 22.12 | ⬜ nieprzesłane | opis poziomów |
| 12 – projekt końcowy | 60 | 30.12 | ⬜ nieprzesłane | patrz niżej |

„Nieprzesłane” = na stronie zadania jest przycisk **Start**. Przy przesłanych zamiast niego widać „Zadanie oczekuje na ocenę” i listę plików.
Platforma nie blokuje wysłania po terminie, ale nie wiadomo, czy prowadzący przyzna za to punkty.

Uwaga: kryteria na platformie są inne niż „praca domowa” w plikach lekcji. Ocena idzie według **platformy**.
Rzeczy z pracy domowej (zrzut na czacie kursu, testerzy, „3 osoby”) nie są w kryteriach platformy – warto je zrobić, ale nie blokują oddania.

## Zadanie 4 – ReAct i asystent podróży (16 pkt)

Kryteria: osiem działających narzędzi (4); pętla ReAct i stan między krokami (4); limit iteracji i obsługa błędów (4); dashboard z pięciu źródeł z czasem pobrania (4).

- ✅ Kod, commity, opis zmian, scenariusz – [`docs/lekcja-04-oddanie.md`](../lekcja-04-oddanie.md)
- ⬜ **Brak wszystkich zrzutów** (folder `docs/lekcja-04-screens/` jest pusty). Minimum – jeden zrzut na kryterium:
  - `04-react-waluty-kalkulator.png` – „Sprawdź kurs euro, a potem policz, ile euro dostanę za 1500 zł” (kroki 💱 → 🧮)
  - `02-scenariusz-limit.png` – to samo długie zadanie przy `AGENT_MAX_STEPS=2`
  - `03-scenariusz-blad-narzedzia.png` – błąd narzędzia (np. `AGENT_TOOL_TIMEOUT_SECONDS=1`)
  - `06-dashboard.png` – `/dashboard`, 5 kart z godzinami pobrania
  - dla „ośmiu narzędzi” wystarczy zrzut odpowiedzi z kilkoma narzędziami albo tabela W1 w opisie
- ⬜ W `lekcja-04-oddanie.md` zmień ⬜ na ✅ przy testach, które zrobisz, i wpisz termin 26.11.2026.

## Zadanie 5 – pamięć w Supabase (12 pkt)

Kryteria: zapis i odczyt rozmów po F5 (4); lista i ponowne otwarcie rozmowy (3); profil i preferencje wykorzystywane w odpowiedzi (3); opis testu (2).

- ✅ Kod, opis zmian, 12 testów oznaczonych ✅ – [`docs/lekcja-05-oddanie.md`](../lekcja-05-oddanie.md)
- ⬜ Zrzuty (folder `docs/lekcja-05-screens/` jest pusty): `03-history.png` (lista rozmów), `02-co-o-mnie-wiesz.png` (profil użyty w odpowiedzi), `01-user-profiles-wiersz.png` (Supabase).
- Pozostałe ⬜ (W2-6, W3-3…W3-7) to testy warsztatów – nie są w kryteriach platformy.

## Zadanie 6 – własna baza wiedzy RAG (16 pkt)

Kryteria: import, fragmenty i embeddingi (4); rzeczywiste wyszukiwanie wektorowe (4); odpowiedź oparta na źródłach z cytatami (4); test pytania bez odpowiedzi w bazie (4).

- ✅ Kod, opis, dokumenty testowe (`docs/lekcja-06-dokumenty/`) – [`docs/lekcja-06-oddanie.md`](../lekcja-06-oddanie.md)
- ⬜ Zrzuty (folder `docs/lekcja-06-screens/` jest pusty): `01-upload-lista.png`, `06-chunks.png` (Supabase, wypełniony `embedding`), `02-odpowiedz-ze-zrodlem.png`, `03-odmowa.png`.
- ✅ Build działa (sprawdzony 14.12) – w opisie można zmienić „`npm run build`: ⬜” na ✅.

## Zadanie 7 – logowanie i prywatne dane (12 pkt)

Kryteria: logowanie e-mail/hasło i wylogowanie (3); Google OAuth z imieniem i avatarem (3); izolacja rozmów – test dwóch kont i RLS (4); personalizacja (2).

- ✅ Wszystkie kryteria mają zrzuty w `docs/lekcja-07-screens/` (01–09) i opis w [`docs/lekcja-07-oddanie.md`](../lekcja-07-oddanie.md).
- ⬜ Prześlij. Zrzuty 10–13 (testerzy) to praca domowa z lekcji – nie są w kryteriach platformy.
- Uwaga: w menu platformy „Zadanie 7” jest dwa razy – to ta sama strona.

## Zadanie 8 – misja biznesowa (14 pkt)

Kryteria: triage (3); raport ze źródłami (3); porównanie trzech firm z rekomendacją (3); własna działająca misja (4); opis ograniczenia (1).

- ✅ Wszystko gotowe: zrzuty 00–28, opisy, ograniczenia – [`docs/lekcja-08-oddanie.md`](../lekcja-08-oddanie.md), [`docs/lekcja-08-do-oddania/`](../lekcja-08-do-oddania/README.md)
- W `lekcja-08-oddanie.md` linia „W3 – własna misja: ⬜” jest nieaktualna – commit W3 to [98f716b](https://github.com/sebastiankozub/nextjs-agent/commit/98f716b). Wpisz go w „Dodatkowych uwagach”.
- ⬜ Prześlij.

## Zadanie 9 – automatyczna praca agenta (12 pkt) – termin jutro

Kryteria: briefing z zapisem i widokiem historii (4); rzeczywiste wywołanie z harmonogramu (3); webhook z kontrolą dostępu i obsługą powtórzeń (3); dowody prób i obsługa błędu (2).

- ✅ Historia briefingów – `docs/lekcja-09-screens/03a`, `03b`; opis – [`docs/lekcja-09-oddanie.md`](../lekcja-09-oddanie.md)
- ✅ Webhook: automatyczne testy `npm run test:webhook` – 15/15 (sprawdzone 14.12)
- ⬜ **Zrzut z Vercela:** Observability → Cron Jobs (`/api/cron/morning`, `0 5 * * *`) i logi z wywołaniem 200 → `01-vercel-cron-lista.png`, `02-vercel-cron-logi.png`
- ⬜ **Zrzut `/briefings` z wpisem „cron”** (po 6:00/7:00 polskiego czasu) → `03-briefings-cron-rano.png`
- ⬜ (zalecane) zrzut terminala z `npm run webhook:test:bad-secret` (401) i powtórką → dowody prób i błędu
- ⬜ Prześlij do 15.12, 23:59.

## Zadanie 10 – Bezpieczeństwo i koszty (12 pkt, termin 17.12.2026, 23:59)

Kryteria: trzy udokumentowane próby i poprawki (3 pkt); walidacja wejścia i filtr wyjścia (2 pkt); limit 50 wiadomości/h (2 pkt); api_usage i limit 10 000 tokenów/dzień (3 pkt); panel z logami, alertami i użytkownikami (2 pkt).

- ✅ Próby ataku przed zabezpieczeniami i po nich – [docs/lekcja-10-do-oddania/README.md](../lekcja-10-do-oddania/README.md)
- ✅ Walidacja wejścia, filtr wyjścia, limit 50/h, `api_usage`, limit dzienny, panel – zrzuty w `docs/lekcja-10-do-oddania/zrzuty/`
- ✅ Link do repo: https://github.com/sebastiankozub/nextjs-agent
- ✅ „Trzy udokumentowane próby i poprawki” – Twoje próby (indirect injection, prompt extraction, data exfiltration) są opisane w `docs/lekcja-10-do-oddania/README.md`. Platforma nie wymaga cudzych prób.
- ⬜ (praca domowa z lekcji, nie kryterium platformy) wyślij agenta 3 osobom i zapisz ich próby w `ATAKI_TESTOWE.md`.
- ⬜ **Dopisz krótki opis zmian** w polu „Dodatkowe uwagi” (np. z `docs/lekcja-10-do-oddania/README.md`).
- ⬜ **Prześlij na platformie** (plik z opisem albo link do repo + zrzut panelu `/admin/security`).

## Zadanie 11 – Przygotowanie produktu (10 pkt, termin **22.12.2026**, 23:59)

Kryteria: landing i CTA (2 pkt); dashboard z użytkownikami, rozmowami, tokenami i kosztami (3 pkt); **domena/subdomena i HTTPS (2 pkt)**; ogimage, favicon, PWA i oba motywy (3 pkt).

- ✅ Landing i CTA – strona powitalna, przycisk wejścia
- ✅ Dashboard `/admin/dashboard` (4 kafelki, wykresy, 7/30 dni) – zrzut `docs/lekcja-11-do-oddania/zrzuty/05…`
- ✅ ogimage, favicon, PWA (manifest) i motywy jasny/ciemny – zrzuty `01…`, `02…`, `03…`, `06…`
- ✅ **Domena/subdomena i HTTPS (2 pkt)** – lekcja 11 mówi wprost: adres kończący się na `.vercel.app` jest Twoim własnym adresem z HTTPS i wystarcza na minimum; własna domena to poziom Standard „dla tych, którzy ją mają”. Wpisz w uwagach: `https://nextjs-agent-five.vercel.app`. Darmowe opcje na później: [docs/plany-na-przyszlosc.md](../plany-na-przyszlosc.md), pkt 4.
- ⬜ (praca domowa z lekcji, nie kryterium platformy) **Uwagi od 5 osób.** Obecne 5 punktów w `docs/lekcja-11-do-oddania/README.md` to przewidywania, nie prawdziwe opinie. Wyślij link 5 osobom i wpisz ich słowa (imię albo „osoba 1–5”).
- ⬜ **Napisz, który poziom zrobiłeś w każdym warsztacie** (W1–W3) – do pola „Dodatkowe uwagi”.
- ⬜ **Prześlij na platformie:** link do repo, zrzut dashboardu i krótki opis zmian.
- ⬜ **5-minutowa prezentacja** na ostatnie zajęcia (plan jest w pliku lekcji 11).

## Zadanie 12 – projekt końcowy (60 pkt, termin 30.12.2026, 23:59)

Kryteria: działające demo online i własna misja (15); narzędzia, pamięć i RAG w jednym procesie (15); logowanie, izolacja danych i kontrola kosztów (10);
repozytorium bez sekretów i instrukcja odtworzenia (5); prezentacja decyzji, ograniczeń i testów (5); karta wzajemnego feedbacku (5); poprawka błędu z ponownym testem i wdrożeniem (5).

Do oddania: link do aplikacji i repozytorium, instrukcja uruchomienia, karta feedbacku, opis poprawki.

- ✅ Demo online: https://nextjs-agent-five.vercel.app
- ✅ Repozytorium bez sekretów: https://github.com/sebastiankozub/nextjs-agent; instrukcja: [`docs/uzytkownik/instalacja.md`](../uzytkownik/instalacja.md)
- ✅ Misje, narzędzia, pamięć, RAG, logowanie, RLS, limity tokenów – zrobione w lekcjach 4–10
- ⬜ Przetestuj projekt partnera z kursu i odbierz od niego feedback (karta feedbacku)
- ⬜ Popraw jeden błąd z feedbacku, przetestuj ponownie, wdróż – opisz poprawkę
- ⬜ Prezentacja: decyzje, ograniczenia, testy
