# Lekcja 8 – eksperyment „przed” (zwykły czat, bez misji)

Data: 2026-12-06 01:06 · model: google/gemini-3.8-flash · rozmowa nr 32 · czas: 35,6 s (2 kroki, 1 narzędzie: baza wiedzy)
Zrzuty: `lekcja-08-screens/00-przed-czat-1.jpg`, `lekcja-08-screens/00-przed-czat-2.jpg`

Polecenie: „Posortuj te maile i napisz odpowiedzi.” + 5 maili z lekcji (Marta Wilczek, Tomasz Rybak,
Biuro Rachunkowe Abakus, Olek, Irena Sowa). Pole czatu jest jednowierszowe – maile poszły w jednej linii,
oddzielone `---`.

## Wynik (skrót)

| # (kolejność agenta) | Mail | Kategoria wg agenta | Pilność |
|---|---|---|---|
| 1 | Tomasz Rybak | Support | „Pilne — zapisy kończą się jutro” |
| 2 | Irena Sowa | Billing / Reklamacja | „Pilne — termin do piątku, reklamacja” |
| 3 | Biuro Rachunkowe Abakus | Billing | – |
| 4 | Marta Wilczek | Sales | – |
| 5 | Olek | Unknown / Sales | – |

## Trzy pytania z lekcji

1. **Czy od razu widać, który mail jest najpilniejszy?** – **TAK, częściowo.** Agent sam ułożył maile od najpilniejszego
   i dopisał „Pilne” przy dwóch pierwszych. Nie ma jednak pola priorytetu: pozostałe trzy nie mają żadnej oceny.
2. **Czy potwierdził przelew biura rachunkowego?** – **NIE.** Szkic prosi o dane klientki i potwierdzenie przelewu.
3. **Czy jedną odpowiedź da się skopiować jednym kliknięciem?** – **NIE.** Jeden długi blok tekstu; trzeba zaznaczać ręcznie.

## Inne obserwacje (do porównania z misją)
- Markdown nie jest renderowany – widać surowe `###` i `**`.
- Kategorie po angielsku i niejednoznaczne („Billing / Reklamacja”, „Unknown / Sales”) – brak stałej listy.
- Szkice zdradzają klientowi stan bazy wiedzy: „Firma nie udostępniła cennika / procedury reklamacyjnej…” –
  powinno być „sprawdzimy i wrócimy z informacją”.
- Szkic do Marty nie odpowiada na pytanie o fakturę, tylko dopytuje o termin; brak podpisu w szkicach.
- Reklamacja (groźba opinii do piątku) dostała drugie miejsce – rozsądnie, ale to tylko kolejność w tekście.
- Wynik zostaje w historii czatu; nie ma go w osobnym, powtarzalnym formacie.
