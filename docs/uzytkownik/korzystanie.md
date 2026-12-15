# Jak korzystać z aplikacji

Adres: http://localhost:3000 (lokalnie) albo adres z Vercela. Bez logowania widać tylko stronę powitalną.

## Logowanie

- **E-mail i hasło** (min. 8 znaków) albo **Zaloguj przez Google** (jeśli włączone w Supabase).
- Każde konto widzi wyłącznie swoje rozmowy, profil, dokumenty, notatki i postępy – pilnuje tego baza danych.
- Wylogowanie: przycisk w prawym górnym rogu.

## Czat (strona główna po zalogowaniu)

- Pisz zwykłym językiem, np. „Chcę zacząć regularnie biegać. Od czego zacząć w tym tygodniu?”.
- Nad odpowiedzią widać, z jakich narzędzi skorzystał asystent (🌤️ pogoda, 💱 waluty, 📈 postępy…), pod nią – źródła.
- **Stop** przerywa pracę asystenta; to, co zdążył zrobić, zostaje w rozmowie.
- **Dodaj zdjęcie** – JPG/PNG/WEBP do 4 MB; asystent opisze zdjęcie albo odpowie na pytanie o nie.
- **Wygeneruj obraz** – opis do 500 znaków → obraz w rozmowie.
- Co asystent potrafi: zapisać wynik do dziennika („przebiegłem 5 km”), zapamiętać fakt o Tobie, zapisać notatkę,
  odpowiedzieć z Twoich dokumentów, sprawdzić pogodę, kurs waluty lub kryptowaluty, święta, strefy czasowe, dane firmy po NIP,
  poszukać w internecie, policzyć.
- Gdy zadanie jest duże, asystent może zatrzymać się po kilku krokach i zaproponować dalsze polecenie w polu wiadomości.

### Sprawdź wiadomość

Druga zakładka nad czatem. Wklej wiadomość (np. od klienta) → kategoria, priorytet, szkic odpowiedzi i informacja,
czy człowiek powinien to sprawdzić. Można też dodać **zdjęcie dokumentu** (wizytówka, paragon, faktura, zrzut wiadomości)
– aplikacja odczyta pola i oznaczy te niepewne.

## Strony w menu

| Strona | Co tu zrobisz |
|---|---|
| 🧠 **Profil** | zobaczysz i poprawisz, co asystent o Tobie pamięta (imię, cele, hobby, co śledzimy). Elementy hobby są jedną pozycją z listą, np. „pianino – lista (utwory)”: „sonata księżycowa, etiuda bertiniego” – nowe dopisują się same |
| 📈 **Postępy** | dziennik wyników z wykresem; wpisy dodaje asystent, gdy w rozmowie podasz wynik. Wynik dla konkretnych elementów hobby (np. „sonata 30 minut i etiuda 40 minut”) to osobne wykresy dla każdego utworu, trasy czy książki plus wykres „Razem” dla całego parametru i suma od początku („Łącznie”). Przełącznik **Dni / Tygodnie / Miesiące** nad wykresem łączy wpisy z danego okresu; dla tygodni i miesięcy drugi przełącznik **Suma / Maks. / Średnia** (np. czas – suma, ciężar – maksimum, tempo – średnia). Dni zawsze sumują |
| 🗂 **Historia** | lista rozmów: otwórz, zacznij nową, usuń |
| 🎯 **Misje** | dłuższe zadania: **Raport** (szukanie w internecie), **Porównanie trzech firm** (tabela wg Twoich kryteriów), **Rozmowa o pracę** (ogłoszenie + CV z Twoich dokumentów). Wyniki zostają na liście |
| 📬 **Sortowanie maili** | wklej maile oddzielone linią „---” → kategoria, priorytet i szkic odpowiedzi. Niczego nie wysyła |
| 📚 **Moje dokumenty** | dodaj tekst (tytuł do 200 znaków, treść do 20 000) – asystent odpowie z niego i poda „📎 Źródło” |
| ✈ **Asystent podróży** | miasto i termin → pogoda, waluta, święta, Wikipedia, czas; porównanie dwóch miast z rekomendacją |

Strony tylko dla administratora (🌅 Poranne podsumowania, 🏢 Dokumenty firmy, 🧭 Panel) – [administrator.md](administrator.md).

## Wygląd

- Przełącznik jasny/ciemny w nagłówku.
- Menu stylów: Systemowy, Jasny, Ciemny, Ciepła kawiarnia, Techniczny i surowy, Spokojny gabinet, Nocna biblioteka,
  Nordycki poranek, Fińska zima, Chorwackie lato. Wybór zapamiętuje przeglądarka.
- Aplikację można „zainstalować” na telefonie (Dodaj do ekranu głównego).

## Limity

Każde konto ma limit wywołań asystenta na godzinę (domyślnie 50) i limit tokenów na dobę (domyślnie 10 000, od północy).
Po przekroczeniu aplikacja powie, za ile minut spróbować ponownie. Wiadomości wyglądające na próbę zmiany zasad asystenta
są odrzucane – wtedy zapytaj innymi słowami.
