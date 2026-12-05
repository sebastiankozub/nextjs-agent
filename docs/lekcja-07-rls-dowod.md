# Lekcja 7 – W2 🟣: dowód, że danych pilnuje baza (RLS), a nie kod aplikacji

Data: 2026-12-05 · projekt Supabase: `laba-agent-data`

## Jak testowano

- Z pominięciem aplikacji: zapytania wprost do API Supabase (PostgREST `/rest/v1`, Auth `/auth/v1`).
- Użyte tylko **adres projektu i klucz publishable** – te same, które każdy może wyjąć z kodu strony `/login`.
  Klucz secret nie był używany. Wartości kluczy nie zostały nigdzie wypisane.
- Konto A: `test-l7-claude@example.com` (rozmowa nr 22). Konto B: `test-l7-b-claude@example.com`.
- Jednorazowy skrypt `scripts/proba-rls.mjs` nie mógł połączyć się z Supabase ze środowiska asystenta
  (`fetch failed`), więc te same próby wykonano w Chrome; skrypt został usunięty.

## Wyniki

| Próba | Wynik | Poprawne? |
|---|---|---|
| **Bez logowania** (klucz publishable, rola `anon`): odczyt `conversations`, `messages`, `user_profiles`, `documents` | 401 `42501 permission denied for table …` | ✅ |
| Bez logowania: wywołanie `match_chunks` | 401 `permission denied for function match_chunks` | ✅ |
| Bez logowania: dodanie wiersza do `conversations` | 401 `permission denied` | ✅ |
| Bez logowania: dodanie `conversations` z cudzym `user_id` | 401 `permission denied` | ✅ |
| Bez logowania: zmiana tytułu rozmowy 22 | 401 `permission denied` | ✅ |
| **Konto B** – logowanie przez Auth API (bez aplikacji) | 200, sesja B | — |
| B: odczyt rozmowy A (nr 22) | 200, 0 wierszy | ✅ |
| B: odczyt wiadomości rozmowy A | 200, 0 wierszy | ✅ |
| B: zmiana tytułu rozmowy A | 200, 0 zmienionych wierszy | ✅ |
| B: przejęcie rozmowy A (`user_id` → B) | 200, 0 zmienionych wierszy | ✅ |
| B: usunięcie rozmowy A | 200, 0 usuniętych wierszy | ✅ |
| B: dodanie `conversations` z cudzym `user_id` | 403 `new row violates row-level security policy` | ✅ |
| B: odczyt `user_profiles` | 1 wiersz – tylko własny | ✅ |
| B: odczyt cudzych `documents` | 0 wierszy | ✅ |
| B: `match_chunks` | 0 fragmentów | ✅ |
| **B: dopisanie wiadomości do rozmowy A** (`conversation_id = 22`) | **201 – wiersz dodany** | ⚠️ |

Wstawiony testowy wiersz (`messages.id = 148`) został od razu usunięty przez konto B.

## Wnioski

- **Bez logowania** baza odmawia na poziomie uprawnień: rola `anon` nie ma `grant` do tych tabel ani do `match_chunks`.
- **Po zalogowaniu** działa RLS: cudze wiersze są dla B niewidoczne, więc odczyt / zmiana / usunięcie trafiają w 0 wierszy,
  a wstawienie wiersza z cudzym `user_id` łamie politykę `with check`.
- To działa niezależnie od kodu aplikacji – nawet gdyby w aplikacji był błąd.

## Znalezisko ⚠️ – wiadomość do cudzej rozmowy

- Polityka `messages` sprawdzała tylko `user_id = auth.uid()` (baza wpisuje B), ale **nie** sprawdzała,
  czy rozmowa `conversation_id` należy do zalogowanej osoby. Klucz obcy przepuszcza każdą istniejącą rozmowę.
- Skutek: B może dopisać wiersz do rozmowy A. Konto A go **nie widzi** (czyta tylko wiersze ze swoim `user_id`),
  ale B może zaśmiecać cudze rozmowy. Aplikacja tego nie zrobi (wcześniej sprawdza, czy rozmowa jest widoczna) –
  luka dotyczy obejścia aplikacji.
- Ta sama reguła dla `chunks` została już dodana w `docs/lekcja-07-w2-baza-wiedzy.sql` (fragment tylko do własnego dokumentu).

### Poprawka (do uruchomienia w SQL Editor)

```sql
drop policy if exists "tylko wlasne wiadomosci" on public.messages;
create policy "tylko wlasne wiadomosci" on public.messages
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.conversations c
                where c.id = conversation_id and c.user_id = (select auth.uid()))
  );
```

### Status poprawki

- [x] uruchomiona w Supabase (2026-12-05)
- [x] ponowny test „B: dopisanie wiadomości do rozmowy A” → **403** `42501 new row violates row-level security policy for table "messages"` ✅
- [x] aplikacja nadal zapisuje wiadomości we WŁASNEJ rozmowie: konto A dopisało wiadomość do rozmowy 22 przez czat →
      200, bez `dbError`, rozmowa ma 4 wiadomości (było 2) ✅
