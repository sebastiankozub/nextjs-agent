# Plany na przyszłość

Pomysły, które nie są w kodzie. Przed wdrożeniem każdy punkt trzeba sprawdzić (ceny, modele, zgodność z biblioteką).

## 1. Głos w aplikacji

### 1a. Lektor w rolce zamiast Higgsfield (`/rolka`)

- **Co:** wygenerować lektora do rolki (`public/media/lektor.*`) przez OpenRouter zamiast płatnego Higgsfield.
- **Endpoint:** `POST https://openrouter.ai/api/v1/audio/speech` (modele: GPT-4o Mini TTS, Gemini Flash TTS, Voxtral Mini TTS). Wynik: MP3 albo PCM.
- **Do sprawdzenia:** czy wybrany głos czyta po polsku (test na jednym zdaniu); ceny za nagranie.
- **Źródło:** [OpenRouter – audio APIs](https://openrouter.ai/blog/announcements/announcing-audio-apis).

### 1b. Dyktowanie wiadomości w czacie (zamiana mowy na tekst)

- **Co:** przycisk mikrofonu w `app/chat/composer.tsx`; nagranie idzie do transkrypcji, tekst trafia do pola wiadomości.
- **Endpoint:** `POST https://openrouter.ai/api/v1/audio/transcriptions` (np. `openai/whisper-large-v3`, GPT-4o Transcribe, Google Chirp 3).
- **Limity:** multipart do 25 MB; zapytanie do 60 s, dłuższe nagrania dzielić.
- **Alternatywa bez opłat:** Web Speech API w przeglądarce (nie wymaga kluczy, działa zależnie od przeglądarki).
- **Źródło:** [OpenRouter – STT](https://openrouter.ai/docs/guides/overview/multimodal/stt).

### 1c. Sterowanie głosem (komendy i odsłuch odpowiedzi)

- **Co:** mówisz polecenie, a aplikacja je wykonuje. Np. „otwórz Postępy”, „nowa rozmowa”, „dodaj wynik: 5 km”. Odpowiedź asystenta można też odsłuchać (zamiana tekstu na mowę z 1a).
- **Jak:** zamiana mowy na tekst (1b) → zamiana na polecenie. Proste komendy (nawigacja, „nowa rozmowa”) jako zwykłe dopasowanie słów bez modelu. Wszystko inne idzie do czatu jak zwykła wiadomość.
- **Zasady bezpieczeństwa:**
  - Głos nie omija logowania ani limitów: polecenie idzie tą samą drogą co tekst (sesja → `checkRateLimit` → model).
  - Akcje zmieniające dane (usunięcie rozmowy, zapis wyniku, blokada) wymagają potwierdzenia, także głosowego.
  - Wypowiedź traktujemy jak wiadomość użytkownika: nie jest instrukcją dla systemu.
- **Do sprawdzenia:** dokładność rozpoznawania polskiej mowy, opóźnienie i koszt na każde polecenie, zachowanie na telefonie (mikrofon wymaga HTTPS).

### Uwagi techniczne

- `@openrouter/ai-sdk-provider` 3.1.0 nie ma modeli do mowy ani transkrypcji. Trzeba wołać endpointy przez `fetch`.
- Klucz zostaje po stronie serwera (`OPENROUTER_API_KEY`), jak w pozostałych endpointach. Nagranie wysyłamy przez `/api/...` z sesją i `checkRateLimit`.

## 2. Koszty

- **Nie trzeba nic kupować z góry.** OpenRouter rozlicza z salda, które już jest w aplikacji; płaci się za każde użycie.
- **Higgsfield:** płatny, kredyty za każdą generację. Cennik do sprawdzenia przed użyciem.
- **Ceny modeli TTS i STT:** jeszcze nie sprawdzone. Zanim cokolwiek wdrożymy, wpisać je tutaj z datą.

## 3. Wykończenie: własna domena z HTTPS (lekcja 11, W3 Standard)

- Pominięte, bo wymaga domeny i ustawień DNS.
- Do zrobienia, jeśli będzie domena: adres w Vercelu, `NEXT_PUBLIC_SITE_URL`, `APP_URL` i Redirect URLs w Supabase.

## 4. Adres własny za darmo (Zadanie 11, 2 pkt: „domena/subdomena i HTTPS”)

Stan: mamy `nextjs-agent-five.vercel.app` (HTTPS). Nie mamy własnej domeny i nic nie kupujemy.
Nic z poniższego nie jest wdrożone. To plan do decyzji.

**Opcja A – zostać przy `*.vercel.app` i zapytać prowadzącego (0 zł, 0 pracy).**
Pytanie: czy subdomena `vercel.app` zalicza się pod „domena/subdomena i HTTPS”.

**Opcja B – darmowa subdomena przez is-a.dev (0 zł).**
- Usługa społecznościowa: wybierasz `twojanazwa.is-a.dev`.
- Rejestracja przez pull request do repozytorium is-a.dev na GitHubie (plik JSON z rekordem CNAME).
- W Vercelu dodajesz tę domenę do projektu i wpisujesz rekord CNAME wskazany w dokumentacji is-a.dev (`cname.vercel-dns.com` według jednego z poradników).
- Dodatkowy rekord TXT do weryfikacji w Vercelu; `www` wymaga osobnego pliku i osobnego PR.
- Ryzyko: ktoś inny może już mieć tę nazwę w Vercelu (zgłaszane w społeczności).
- Źródła: [poradnik DEV o is-a.dev](https://dev.to/yoan-gilliand/how-to-get-a-free-is-adev-subdomain-for-your-vercel-app-47f1), [przegląd pułapek is-a.dev](https://dev.to/cynthizo/the-is-adev-vercel-field-guide-every-pitfall-mapped-1g0o), [lista darmowych domen](https://github.com/Redben1000/free-domains).

**Opcja C – inna nazwa projektu w Vercelu (0 zł).**
- Zmiana nazwy projektu zmienia adres `nazwa.vercel.app`. To nadal `vercel.app`, więc tak samo jak dziś może nie wystarczyć. Sprawdzić w ustawieniach projektu, czy zmiana jest dostępna na planie darmowym.

**Co wiemy o planie darmowym (Hobby):**
- Darmowy plan Vercela obejmuje domenę `vercel.app`. Pełna lista funkcji Hobby nie została potwierdzona – sprawdzić w dokumentacji planu przed podpinaniem domeny.
- Darmowa domena przy planie płatnym (Pro) dotyczy zespołów i ma warunki; nie dotyczy nas bez płatności.
- Źródło: [Vercel – domeny](https://vercel.com/docs/domains/working-with-domains.md), [Vercel – plan Hobby](https://vercel.com/docs/plans/hobby.md).

**Kroki, jeśli wybierzemy B (po decyzji):**
1. Wybrać nazwę i sprawdzić dostępność w is-a.dev.
2. Złożyć PR w repozytorium is-a.dev (to działanie na zewnętrznym serwisie – tylko po Twojej zgodzie).
3. W Vercelu: Settings → Domains → dodać `nazwa.is-a.dev`, wpisać rekordy DNS i poczekać na weryfikację.
4. Zaktualizować `NEXT_PUBLIC_SITE_URL` i `APP_URL` na Vercelu, a w Supabase Redirect URLs dodać `https://nazwa.is-a.dev/auth/callback` (Site URL zostaje lub zmienia się po weryfikacji).
5. Sprawdzić HTTPS, logowanie Google i podgląd linku (`/opengraph-image`) na nowym adresie.
6. Zrobić zrzut paska adresu z HTTPS do oddania.
