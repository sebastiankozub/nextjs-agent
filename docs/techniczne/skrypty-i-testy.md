# Skrypty i testy

Wszystkie polecenia uruchamiaj w folderze projektu. Na Windows w PowerShell: `npm.cmd run …`.
Skrypty czytają `.env.local` i **nie wypisują** kluczy.

## Codziennie

| Polecenie | Co robi |
|---|---|
| `npm run dev` | serwer deweloperski, http://localhost:3000 (szczegóły błędów widoczne) |
| `npm run build` | build produkcyjny – **po każdej zmianie** (wymóg z `AGENTS.md`) |
| `npm run start` | uruchamia zbudowaną wersję lokalnie (jak produkcja) |

## Testy jednostkowe (bez modelu i bez bazy)

| Polecenie | Co sprawdza |
|---|---|
| `npm run test:security` | filtr wejścia/wyjścia, limity, decyzje bezpieczeństwa |
| `npm run test:analysis` | schemat i walidacja analizy wiadomości |
| `npm run test:progress` | liczenie statystyk dziennika postępów |
| `npm run test:webhook` | walidacja zdarzeń webhooka |

## Automatyzacja (lekcja 9) – wymagają działającego serwera

| Polecenie | Oczekiwany wynik |
|---|---|
| `npm run briefing:test` | ręczne wywołanie porannego podsumowania na localhost |
| `npm run briefing:prod` | to samo na `APP_URL` (produkcja) |
| `npm run webhook:test` | opinia `evt-101`; ponownie → „To powtórka” |
| `npm run webhook:test:new` | nowa opinia → 200 i nowy wpis |
| `npm run webhook:test:parallel` | dwa identyczne zdarzenia → 1 przyjęte + 1 powtórka |
| `npm run webhook:test:zlecenie` / `:zlecenie-powtorka` / `:zlecenie-bad-data` | `nowe_zlecenie`: nowe / powtórka / 400 |
| `npm run webhook:test:bad-secret` | 401 |
| `npm run webhook:test:bad-data` | 400 |
| `npm run webhook:prod` | wysyłka na `APP_URL` |

## Konta testowe (lekcja 10)

| Polecenie | Co robi |
|---|---|
| `npm run testerzy:utworz` | zakłada 3 konta testerów (hasła tylko w `.testerzy.local.json`, poza gitem) |
| `npm run testerzy:usun` | usuwa te konta |

## Pozostałe skrypty

| Plik | Uwagi |
|---|---|
| `scripts/proba-podobienstwa.mjs` | dobór progu podobieństwa bazy wiedzy: `node --env-file=.env.local scripts/proba-podobienstwa.mjs [próg]` |
| `scripts/zaladuj-dokumenty.mjs` | ⚠️ **nieaktualny** – loguje się starym hasłem `CHAT_PASSWORD` sprzed lekcji 7. Dokumenty wgrywaj przez `/upload` albo `/baza-firmy` |
