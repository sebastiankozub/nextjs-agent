-- Lekcja 7, W2 dla szybkich: flaga „nie pytaj o parametry do śledzenia”.
-- false (domyślnie) = agent dopytuje o parametry dla hobby, które ich nie mają;
-- true = użytkownik jawnie odmówił – agent więcej nie pyta. Ustawia ją narzędzie zapiszProfil (nieSledzParametrow).
-- Polityka „tylko wlasny profil” obejmuje także tę kolumnę – nikt nie zmieni cudzej flagi.
alter table public.user_profiles
  add column if not exists tracking_declined boolean not null default false;
