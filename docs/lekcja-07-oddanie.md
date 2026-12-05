# Lekcja 7 – do oddania (Agent dla wielu osób: logowanie i prywatne dane)

**Termin: 8 grudnia 2026, 23:59. Punkty: 12 (zadanie) + 12 (praca domowa).**

## Treść zadania

**Zadanie 7:** Supabase Auth – e-mail i hasło oraz Google OAuth; izolacja danych użytkowników i personalizacja;
test dostępu z dwóch kont testowych. Do oddania: link do kodu lub commita, wynik testu (opis, zrzut lub nagranie)
i krótki opis zmian.

**Na zajęciach:** jeden zrzut na czat kursu – aplikacja po zalogowaniu z imieniem (i avatarem) – i jedno zdanie,
który poziom zrobiłem w każdym warsztacie.

**Praca domowa:** dwie osoby zakładają konto i rozmawiają z agentem; w Supabase 3 użytkowników z osobnymi rozmowami.

## 1. Link do kodu / commitów

- Repozytorium: https://github.com/sebastiankozub/nextjs-agent (gałąź `main`)
- Stan wyjściowy (po lekcji 6 + refaktor): [4b68163](https://github.com/sebastiankozub/nextjs-agent/commit/4b68163)
- W1 – konta Supabase Auth zamiast wspólnego hasła, `/login`, `proxy.ts`, 401 bez sesji: [80d7918](https://github.com/sebastiankozub/nextjs-agent/commit/80d7918)
- W2 – prywatne dane (RLS), baza wiedzy per konto, „Nie znaleziono”, pierwsze wejście: [3ca34ce](https://github.com/sebastiankozub/nextjs-agent/commit/3ca34ce)
- W3 – logowanie przez Google (PKCE), imię i avatar w nagłówku: [4144efd](https://github.com/sebastiankozub/nextjs-agent/commit/4144efd)
- W2 dla szybkich – dopytywanie o parametry hobby, flaga `tracking_declined`: [0bec62b](https://github.com/sebastiankozub/nextjs-agent/commit/0bec62b)
- W3 standard – imię z Google do profilu, kółko z literą, wybór konta: [709568a](https://github.com/sebastiankozub/nextjs-agent/commit/709568a)
- Poprawka – asystent nie zdradza szczegółów działania: [9a81802](https://github.com/sebastiankozub/nextjs-agent/commit/9a81802)
- **Aplikacja online:** https://nextjs-agent-five.vercel.app/ (konto e-mailem albo Google – Google tylko dla użytkowników testowych)

## 2. Kryteria oceny → dowody

| Kryterium | Pkt | Dowód |
|---|---|---|
| Logowanie e-mail/hasło i wylogowanie | 3 | `lekcja-07-screens/02-login-email-i-google.jpg`, testy W1 w `../lekcja-07-testy.md` (§1) |
| Google OAuth z imieniem i avatarem | 3 | `lekcja-07-screens/01-czat-google-imie-avatar-vercel.jpg`, testy W3 (§5 niżej) |
| Izolacja rozmów potwierdzona testem dwóch kont + RLS | 4 | `03a`/`03b`, `07-supabase-conversations-user-id.jpg`, `08-supabase-polityki-rls.jpg`, `lekcja-07-rls-dowod.md` |
| Personalizacja | 2 | `01` (powitanie po imieniu), `04-pierwsze-wejscie-hobby.jpg` |
| Zrzut na czacie kursu | – | link do wpisu: ____ |

**Poziomy:** W1 🟣 (logowanie + standard + próby wejścia bez konta), W2 🟣 (RLS, baza wiedzy per konto, dowód samym
kluczem publishable, pierwsze wejście w moim temacie), W3 🔵 (Google + imię do profilu, kółko z literą, wybór konta).

## 3. Co zmieniłem (krótko)

- **Konta zamiast wspólnego hasła.** `@supabase/ssr`: klient serwera (`lib/supabase-server.ts`), przeglądarki
  (`lib/supabase-browser.ts`), odświeżanie sesji w `proxy.ts`. Tożsamość ustala tylko serwer:
  `getSessionUser()` → `getClaims()` (weryfikacja podpisu tokenu). Każdy endpoint bez sesji → 401, strony → `/login?powrot=…`
  (powrót tylko na ścieżki wewnątrz aplikacji). Usunięte `CHAT_PASSWORD` i `SESSION_SECRET`; podpis odpowiedzi
  agenta został (`lib/reply-signature.ts`, klucz wyprowadzony z `SUPABASE_SECRET_KEY`).
- **Prywatne dane.** Rozmowy, wiadomości, profil i baza wiedzy idą klientem zalogowanej osoby (`getUserDb()`), więc
  pilnuje ich RLS. `user_id` wpisuje baza (`auth.uid()`), nigdy przeglądarka ani model. Cudza rozmowa →
  „Nie znaleziono” (strona, czat, obraz, usuwanie) – zanim ruszy model. `match_chunks` szuka tylko we własnych fragmentach.
- **Google OAuth.** `app/auth/google` (start PKCE na serwerze, adres powrotu z adresu, pod którym działa aplikacja)
  i `app/auth/callback` (wymiana kodu na sesję, błąd/anulowanie → komunikat po polsku). Nagłówek: imię
  (`full_name`) i avatar (`avatar_url`, zwykły `img`) – pola sprawdzone w rzeczywistych danych użytkownika.
- **Personalizacja w moim temacie.** Pierwsze wejście: pytanie o hobby, po 2 parametry do śledzenia na hobby;
  dopytywanie do skutku albo do jawnej odmowy (kolumna `user_profiles.tracking_declined`).
- **Bezpieczeństwo (znaleziska z testów).** Polityka `messages` pozwalała dopisać wiadomość do cudzej rozmowy –
  poprawiona (wiadomość tylko do własnej rozmowy). Agent zdradzał szczegóły działania – reguła poufności w instrukcji.

## 4. SQL uruchomiony w Supabase

| Plik / skrypt | Co robi |
|---|---|
| skrypt z `lekcja_07.md`, W2 część A | `user_id` + RLS + polityki dla `conversations`, `messages`, `user_profiles` |
| `lekcja-07-w2-baza-wiedzy.sql` | to samo dla `documents` i `chunks`, `match_chunks` tylko własne fragmenty, stare dokumenty → konto właściciela |
| SQL w odpowiedzi czatu (przypisanie starych rozmów) | stare rozmowy, wiadomości i profil (`user_id = NULL`) → konto właściciela |
| poprawka w `lekcja-07-rls-dowod.md` | polityka `messages`: wiadomość tylko do własnej rozmowy |
| `lekcja-07-w2-tracking-declined.sql` | kolumna `user_profiles.tracking_declined` |

## 5. Wyniki testów

Szczegóły i pełne tabele:
- `../lekcja-07-testy.md` – W1 standard (rejestracja, logowanie, złe hasło, wylogowanie, „Wstecz”, powrót) i
  W1 dla szybkich (5 sposobów wejścia bez konta; znalezisko: token działa do 60 min po wylogowaniu).
- `lekcja-07-rls-dowod.md` – dowód samym kluczem publishable (anon i konto B), znalezisko w `messages` i poprawka.

Skrót – konto B z identyfikatorem rozmowy konta A (W2 standard):

| Zapytanie jako konto B | Wynik |
|---|---|
| `GET /?rozmowa=22` | „Nie znaleziono rozmowy nr 22”, bez danych A ✅ |
| `POST /api/agent` / `POST /api/image` z `conversationId: 22` | 404 „Nie znaleziono…”, model nie ruszył ✅ |
| `DELETE /api/conversations/22` | 404 ✅ |
| `GET /api/knowledge`, `DELETE /api/knowledge/<dokument A>` | pusta lista / 404 ✅ |
| pytanie czatu o treść dokumentu A | „Nie mam tej informacji w bazie wiedzy” ✅ |
| `PUT /api/profile` z obcym `user_id` w body | zmienia tylko profil B ✅ |

Google (W3):

| Test | Wynik |
|---|---|
| Logowanie przez Google (z `/login?powrot=/upload`) | powrót na `/upload`, zalogowany ✅ |
| Nagłówek | imię + zdjęcie; konto bez zdjęcia → kółko z literą ✅ |
| Anulowanie (`error=access_denied`) | `/login` + „Logowanie przez Google zostało anulowane.” ✅ |
| Zły kod / brak kodu / obcy adres powrotu | `/login` + „Nie udało się zalogować przez Google…”, obcy adres odrzucony ✅ |
| Wylogowanie → „Wstecz” → `/upload` | brak danych na ekranie, `/login?powrot=/upload` ✅ |
| Ponowne „Zaloguj przez Google” | wybór konta Google, bez błędu ✅ |
| „Anuluj” na prawdziwym ekranie Google | ⬜ zrzut `13-google-anuluj.png` (opcjonalnie) |

## 6. Praca domowa (12 pkt)

| Kryterium | Pkt | Dowód | Stan |
|---|---|---|---|
| Trzech użytkowników w Supabase (adresy zasłonięte) | 4 | `lekcja-07-screens/10-pd-trzech-uzytkownikow.png` | ⬜ |
| Każdy ma tylko swoje rozmowy | 4 | `lekcja-07-screens/11-pd-conversations-trzy-user-id.png` | ⬜ |
| Zrzut + jedno zdanie, co powiedzieli testerzy | 4 | `lekcja-07-screens/12-pd-opinia-testerow.png` + zdanie: ____ | ⬜ |

Testerzy zakładają konto **e-mailem i hasłem** na https://nextjs-agent-five.vercel.app/ (Google działa tylko dla
użytkowników testowych z Google Cloud → Audience).

## 7. Zostało do zrobienia

- [ ] wpis na czacie kursu: zrzut `01-czat-google-imie-avatar-vercel.jpg` + zdanie o poziomach (sekcja 2)
- [ ] praca domowa: 2 testerów, zrzuty 10–12
- [ ] oddanie na platformie: link do repozytorium/commitów (sekcja 1), wynik testu (sekcja 5), opis zmian (sekcja 3)
- [ ] Vercel → Environment Variables: usunąć niepotrzebne `CHAT_PASSWORD` i `SESSION_SECRET`
- [ ] (decyzja) nazwa modelu i statystyki kroków widoczne w interfejsie – zostawić / tylko dev / tylko właściciel
