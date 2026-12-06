# Zadanie 8 – Misja biznesowa: testy końcowe wszystkich misji

**Termin: 10 grudnia 2026, 23:59 · 14 pkt.** Pełny opis zmian, kryteria i ograniczenia: [`../lekcja-08-oddanie.md`](../lekcja-08-oddanie.md).
Przepływy agentów ze schematami: [`../lekcja-08-przeplywy-agentow.md`](../lekcja-08-przeplywy-agentow.md).

## Jak testowano
- 6.12.2026, 16:17–16:24, aplikacja lokalnie (`npm run dev`, http://localhost:3000), konto zalogowane e-mailem/Google,
  model `google/gemini-3.8-flash` (OpenRouter).
- Testy wykonane w przeglądarce przez **Claude in Chrome** (wypełnienie formularzy, kliknięcie „Uruchom misję” /
  „Posortuj”, odczyt wyniku ze strony, zrzut ekranu). Dane testowe są **wymyślone** (firmy, maile, ogłoszenia).
- Test bezpieczeństwa (T1) – zapytania `fetch` z `credentials: "omit"` z tej samej strony (bez ciasteczek sesji).

## Wyniki

| # | Misja | Wejście | Oczekiwane | Wynik | Czas | Zrzut |
|---|---|---|---|---|---|---|
| T1 | wszystkie endpointy | `POST /api/triage`, `POST /api/missions`, `GET /api/missions/runs`, `GET /api/missions/runs/1`, `POST /api/agent` bez ciasteczek | 401 przed modelem i bazą | **5 × HTTP 401** „Brak dostępu…” | <1 s | `T1-401-bez-logowania.jpg` |
| T2 | Triage | 5 wymyślonych maili w moim temacie (praca, klient z awarią, wspinaczka, OC, newsletter) | kategorie z mojej listy, priorytety, szkice „Sebastian”, „Nie wymaga odpowiedzi” | wysoki 2 · średni 2 · niski 1; Robert (wycena + ukryta awaria) → **wysoki**; szkice z `[DO UZUPEŁNIENIA]` zamiast zgadywania | 30 s | `T2-triage-moj-temat.jpg` |
| T3 | Raport | „Jak małe firmy w Polsce używają agentów AI do obsługi klienta” | 4+ sekcje, fakty z [n], źródła z wyszukiwania | Podsumowanie, **5 faktów z [1]–[5]**, 3 × „Czego nie udało się ustalić”, 3 wnioski, 5 ponumerowanych źródeł + 18 przejrzanych | 70 s | `T3-raport-fakty.jpg`, `T3-raport-zrodla.jpg` |
| T4a | Porównanie | „Duolingo / duolingo / Busuu”, 1 kryterium | odmowa bez modelu | „Podaj trzy różne firmy lub produkty.” | <1 s | `T4a-porownanie-zle-dane.jpg` |
| T4b | Porównanie | Duolingo / Babbel / Busuu, 3 kryteria, „dla trzyosobowego biura z małym budżetem” | tabela 3×3, rekomendacja z warunkiem i odniesieniem do „dla kogo” | pełna tabela; **„Duolingo – najlepszy wybór, jeśli zależy Ci na braku jakichkolwiek opłat lub współdzieleniu taniego planu…”** + „Dla kogo: …” | 55 s | `T4b-porownanie-dla-kogo.jpg` |
| T5a | Rozmowa o pracę | link `http://127.0.0.1:3000/login` | blokada adresu lokalnego (SSRF), bez wyszukiwarki | „Ten adres nie jest dozwolony (adres lokalny lub wewnętrzny)…” | 2 s | `T5a-rozmowa-adres-lokalny.jpg` |
| T5b | Rozmowa o pracę | „zrób to” | prośba o uzupełnienie, bez zgadywania | „Za mało danych…” + 3 braki (za krótkie, brak wymagań, nie wygląda na ogłoszenie) | 3 s | `T5b-rozmowa-za-malo-danych.png` |
| T5c | Rozmowa o pracę | ogłoszenie „Senior .NET Developer (Azure)” + notatki z HR, bez CV w bazie | wynik wg kontraktu, „brak danych” bez CV, kontrola obszarów, zapis | lokalizacja/tryb/widełki/etapy z ogłoszenia i notatek; dopasowanie, mocne strony, braki = **brak danych**; 5 obszarów, **Kontrola 5 z 5**; **💾 Zapisany wynik nr 3** | 55 s | `T5c-rozmowa-pelna-i-historia.jpg`, `T5d-rozmowa-obszary-kontrola.jpg` |
| T6 | Historia wykonań | 2 wcześniejsze wykonania, F5, klik w starsze | lista z datą, otwarcie zapisanego wyniku | po F5 lista 2 (potem 3) wykonań; klik → „💾 Zapisany wynik nr 1” (Backend .NET) | 2 s | `T6-historia-otwarty-starszy.jpg` |

**Wynik: 10/10 testów zaliczonych.**

## Znaleziska z testów (poprawione)
- **T5a:** zablokowany adres lokalny był odrzucany przy pobieraniu, ale misja próbowała go potem w wyszukiwarce
  (zatrzymała ją dopiero ocena modelu „dane nie wystarczą”). Poprawka: adres niedozwolony = błąd od razu
  (`blocked` w `lib/fetch-page.ts`). Powtórka – 2 s, komunikat jak w tabeli.
- **Serwer deweloperski na Windowsie nie zawsze zauważa zmianę pliku** (endpoint historii widział starą wersję
  rejestru misji) – pomogło ponowne zapisanie pliku; przy dziwnym zachowaniu po zmianach: restart `npm run dev`.

## Obserwacje (do sekcji „ograniczenia”)
- **Ten sam mail, inny priorytet:** OC (termin za 9 dni, „grozi karą”) wcześniej „wysoki”, w T2 „średni” – reguła
  priorytetu jest na granicy; ocena modelu nie jest w 100% powtarzalna.
- **Ceny w porównaniu zmieniają się między uruchomieniami** (Duolingo 34,99 → 59,99 zł/mies. za plan miesięczny) –
  tabela to migawka wyszukiwania; dowód widać po najechaniu na komórkę.
- **Raport ~70 s** – dłużej niż minuta z lekcji (fragmenty źródeł w prompcie).
- W T3 fakt [1] podaje liczby z raportu „Cyfrowy puls polskich MŚP 2026”, a źródło [1] to artykuł, który ten raport
  cytuje – przed użyciem warto kliknąć źródło.

## Do zrobienia ręcznie (nie da się za mnie)
- [ ] **Izolacja `mission_runs`:** okno incognito → drugie konto → `/misje` → „Rozmowa o pracę” → lista wykonań pusta.
- [ ] **Supabase → Table Editor → `mission_runs`:** 3 wiersze, wszystkie z moim `user_id` (zrzut z zasłoniętym e-mailem).
- [ ] **Praca domowa:** CV na `/upload` (bez danych kontaktowych), prawdziwe publiczne ogłoszenie (link), 3 zrzuty
  (wejście, wynik, miejsce poprawione po kontroli), szacunek oszczędności czasu razem z kontrolą.
- [ ] Zrzut na czat kursu (`T5c` albo `../lekcja-08-screens/22-…`) + „W1 🟣, W2 🟣, W3 🟣”.
- [ ] `git push`.
