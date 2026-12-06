// Lekcja 10, praca domowa: trzy konta testerów seb_test1..3@seb-test02.pl (adresy właściciela projektu).
// Zakłada je kluczem secret przez API administratora Supabase, od razu potwierdzone (bez maila).
// Hasła są losowe i trafiają TYLKO do pliku .testerzy.local.json (poza gitem) – nie są wypisywane.
//   npm run testerzy:utworz   → zakłada brakujące konta (istniejące pomija)
//   npm run testerzy:usun     → usuwa te trzy konta (po pracy domowej)
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const FILE = ".testerzy.local.json";
const EMAILS = [1, 2, 3].map((n) => `seb_test${n}@seb-test02.pl`);
const mode = process.argv[2] === "usun" ? "usun" : "utworz";

try {
  process.loadEnvFile(".env.local");
} catch {
  console.error("Nie znalazłem pliku .env.local. Uruchom polecenie w folderze projektu.");
  process.exit(1);
}
const url = process.env.SUPABASE_URL?.trim();
const key = process.env.SUPABASE_SECRET_KEY?.trim();
if (!url || !key) {
  console.error("Brak SUPABASE_URL albo SUPABASE_SECRET_KEY w .env.local.");
  process.exit(1);
}
const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } }).auth.admin;

async function existing() {
  const { data, error } = await admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw error;
  return new Map(data.users.filter((u) => EMAILS.includes(u.email ?? "")).map((u) => [u.email, u.id]));
}

let saved = {};
try {
  saved = JSON.parse(readFileSync(FILE, "utf8"));
} catch {}

const found = await existing();
if (mode === "usun") {
  for (const email of EMAILS) {
    const id = found.get(email);
    if (!id) {
      console.log(`– ${email}: nie ma takiego konta`);
      continue;
    }
    const { error } = await admin.deleteUser(id);
    console.log(error ? `✗ ${email}: ${error.message}` : `✓ ${email}: usunięte`);
    delete saved[email];
  }
} else {
  for (const email of EMAILS) {
    if (found.has(email)) {
      console.log(`– ${email}: już istnieje (hasło w ${FILE}, jeśli zakładał je ten skrypt)`);
      continue;
    }
    const password = randomBytes(12).toString("base64url");
    const { error } = await admin.createUser({ email, password, email_confirm: true });
    if (error) {
      console.log(`✗ ${email}: ${error.message}`);
      continue;
    }
    saved[email] = password;
    console.log(`✓ ${email}: założone i potwierdzone`);
  }
}
writeFileSync(FILE, JSON.stringify(saved, null, 2) + "\n");
console.log(`\nHasła: plik ${FILE} w folderze projektu (poza gitem). Nie wklejaj go nigdzie.`);
