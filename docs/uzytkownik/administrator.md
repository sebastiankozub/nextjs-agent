# Administrator

Administratorem jest każde konto, którego e-mail jest w zmiennej `ADMIN_EMAILS` (po przecinku).
Zmiana listy = edycja `.env.local` (lokalnie) albo Vercel → Settings → Environment Variables, potem restart / ponowny deploy.
Inne konta po wejściu na te strony widzą „Brak dostępu”, a próba trafia do dziennika bezpieczeństwa.

## 🧭 Panel (`/admin/dashboard`, `/admin/users`, `/admin/security`)

| Zakładka | Co pokazuje |
|---|---|
| **Przegląd** | wykresy: wywołania, tokeny (wejście/wyjście), szacowany koszt, rozmowy, wpisy dziennika, powracający użytkownicy; okres 7 lub 30 dni |
| **Użytkownicy** | lista kont z użyciem; **Zablokuj / Odblokuj** (nie da się zablokować siebie ani innego administratora) |
| **Bezpieczeństwo** | 50 ostatnich zdarzeń (odrzucone wiadomości, limity, brak dostępu), alerty limitów i top zużycia tokenów dziś |

- Panel **nie** pokazuje treści rozmów ani wartości z dzienników – tylko liczby.
- Koszt to szacunek: tokeny × ceny w `lib/admin-panel/prices.ts`. „Brak danych” = model bez wpisanej ceny – dopisz go tam.
- Blokada działa od razu dla asystenta (komunikat 403); strony zablokowana osoba widzi do wygaśnięcia sesji (ok. 1 h).

## 🏢 Dokumenty firmy (`/baza-firmy`)

Wspólna baza wiedzy dla wszystkich kont: dodawać i usuwać może tylko administrator, czytają (przez asystenta) wszyscy zalogowani.
Dokumenty z zakazanymi zwrotami (np. próby zmiany zasad asystenta) są odrzucane.

## 🌅 Poranne podsumowania (`/briefings`)

- Codziennie o 05:00 UTC (ok. 6:00/7:00 w Polsce) cron tworzy podsumowanie: pogoda, kursy walut i krypto, prasówka.
  Ustawienia (miasto, waluty, sekcje): `lib/briefing/briefing-config.ts`.
- Tu trafiają też reakcje na zdarzenia z webhooka (`nowa_opinia`, `nowe_zlecenie`). Asystent niczego nie wysyła na zewnątrz.
- Działa tylko na Vercelu (lokalnie: `npm.cmd run briefing:test`). Wymaga `CRON_SECRET`.

## Konta testerów

```powershell
npm.cmd run testerzy:utworz
```

```powershell
npm.cmd run testerzy:usun
```

Hasła trafiają tylko do pliku `.testerzy.local.json` (poza gitem).

## Limity

`RATE_LIMIT_PER_HOUR` (domyślnie 50 wywołań/h na osobę) i `DAILY_TOKEN_LIMIT` (domyślnie 10 000 tokenów/dobę).
Zmiana – w zmiennych środowiskowych, bez zmiany kodu.
