# Lekcja 7 – testy logowania i bezpieczeństwa (W1)

Data: 2026-12-05 · serwer: `npm run dev` (localhost:3000) · przeglądarka: Chrome
Konto testowe: `test-l7-claude@example.com` (e-mail + hasło, Supabase Auth)
Sprawdzanie sesji na serwerze: `getSessionUser()` w `lib/auth.ts` → `supabase.auth.getClaims()`; strony dodatkowo przez `proxy.ts`.

---

## 1. W1 🔵 Standard – logowanie, wylogowanie, powrót

| Test | Wynik | OK? |
|---|---|---|
| Wejście na `/upload` bez sesji | przekierowanie na `/login?powrot=%2Fupload` | ✅ |
| Rejestracja z hasłem 7-znakowym | „Hasło jest za krótkie – minimum 8 znaków.” | ✅ |
| Rejestracja nowego konta | przycisk „Chwileczkę…” (zablokowany), potem powrót na `/upload` | ✅ |
| Czat po rejestracji | e-mail w nagłówku, `GET /api/profile` → 200 | ✅ |
| Rejestracja na istniejący adres | „Konto z tym adresem już istnieje…” | ✅ |
| Wylogowanie | „Chwileczkę…” → `/login`; `GET /api/profile` → 401 | ✅ |
| „Wstecz” po wylogowaniu | `/login`, brak e-maila i czatu na ekranie | ✅ |
| Złe hasło | „Nieprawidłowy e-mail lub hasło.” | ✅ |
| Logowanie z `?powrot=//evil.example.com/x` | ląduje na `localhost:3000/` | ✅ |
| Zalogowany wchodzi na `/login?powrot=/history` | od razu `/history` | ✅ |
| Każdy endpoint bez sesji (lista niżej, pkt 2.1) | 401 | ✅ |

---

## 2. W1 🟣 Dla szybkich – próby wejścia bez konta

Niczego nie naprawiano – to stan po W1 standard.

### 2.1 Zapytanie bez ciasteczek

| Próba | Odpowiedź serwera | OK? |
|---|---|---|
| POST `/api/agent`, `/api/image`, `/api/dashboard/summary`, `/api/dashboard/compare` | 401 | ✅ |
| GET/PUT/DELETE `/api/profile`; GET/POST `/api/knowledge`; DELETE `/api/knowledge/1`, `/api/conversations/1`; GET `/api/dashboard` | 401 | ✅ |
| Strony `/`, `/upload`, `/dashboard`, `/history` | przekierowanie na `/login` | ✅ |

### 2.2 Zmyślone / przerobione ciasteczko sesji (`sb-<ref>-auth-token`)

| Próba | Odpowiedź serwera | OK? |
|---|---|---|
| Prawdziwy token z podmienionym `sub` (cudzy identyfikator), stary podpis | 401, `/upload` → przekierowanie | ✅ |
| Token `alg: none`, bez podpisu | 401 | ✅ |
| Prawdziwy token z przedłużonym `exp` (+30 dni) | 401 – podpis nie pasuje | ✅ |
| Śmieci w ciasteczku | 401 | ✅ |

### 2.3 Sesja zakończona (wylogowanie) i ponowne użycie tokenu

| Próba | Odpowiedź serwera | OK? |
|---|---|---|
| Zwykłe wylogowanie | ciasteczko usunięte; `/api/profile` → 401 | ✅ |
| **Ciasteczko skopiowane przed wylogowaniem, wstawione z powrotem** | **`/api/profile` 200, `/api/knowledge` 200, `/upload` 200** | ⚠️ |

### 2.4 Bezpośrednio do endpointów / obejście `proxy.ts`

| Próba | Odpowiedź serwera | OK? |
|---|---|---|
| POST `/api/image` bez sesji; GET `/api/image` | 401; 405 | ✅ |
| `/upload`, `/dashboard` z nagłówkiem `x-middleware-subrequest` (obejście ze starszych Next.js) | przekierowanie | ✅ |
| `/upload`, `/dashboard` z nagłówkiem `RSC: 1` (dane strony bez HTML) | przekierowanie | ✅ |
| `/UPLOAD`, `/upload/`, `/%75pload`, `/_next/../upload`, `/dashboard/` | przekierowanie | ✅ |
| `/upload.png` (adres pomijany przez `proxy.ts`) | 404 | ✅ |
| GET `/api/agent`, PATCH `/api/profile`, HEAD `/api/profile`, OPTIONS `/api/agent` | 405, 405, 401, 204 (pusta) | ✅ |

### 2.5 Zmiana adresu powrotu (`/login?powrot=…`, zalogowany)

| Próba | Dokąd przekierował serwer | OK? |
|---|---|---|
| `//evil.example.com`, `/\evil.example.com`, `https://evil.example.com` | `/` | ✅ |
| `javascript:alert(1)`, `/\t/evil.example.com`, `%2F%2Fevil.example.com` | `/` | ✅ |
| `/api/profile`, `/login?powrot=//evil…` | `/` | ✅ |
| `/%2F%2Fevil.example.com` | ścieżka w aplikacji (404), nie obca strona | ✅ |
| `/history` | `/history` | ✅ |

---

## 3. Znalezisko ⚠️ – token działa do godziny po wylogowaniu

- Projekt Supabase podpisuje tokeny kluczem asymetrycznym (ES256). `getClaims()` sprawdza wtedy tylko podpis i `exp`
  lokalnie – nie pyta Supabase, czy sesja nadal istnieje.
- Token dostępu jest ważny 60 min. Wylogowanie unieważnia refresh token, ale wydany token dostępu działa do wygaśnięcia.
- Warunek ataku: ktoś musi wcześniej zdobyć ciasteczko (wspólny komputer, XSS – ciasteczka Supabase nie są HttpOnly).
- Możliwe naprawy (do decyzji, nie wdrożone):
  1. krótszy czas ważności tokenu w Supabase (Access token expiry),
  2. `getUser()` zamiast/oprócz `getClaims()` w endpointach – zapytanie do serwera Supabase, które odrzuci zakończoną sesję,
  3. połączenie 1 + 2.

## 4. Poza zakresem „bez konta” (do warsztatu 2)

- Każdy, kto zna adres, może założyć konto i korzystać z modelu.
- Po zalogowaniu wszystkie konta widzą te same rozmowy, profil i dokumenty – dane nie są jeszcze rozdzielone (RLS, `user_id`).
