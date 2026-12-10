import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BRAND } from "../lib/brand";
import { fontVariables } from "../lib/fonts";
import { STORED_THEMES, THEME_STORAGE_KEY } from "../lib/theme";
import BackGuard from "./back-guard";

// Adres bazowy dla pełnych adresów obrazków (podgląd linku). Zły albo pusty adres = localhost (tylko lokalnie).
function siteUrl(): URL {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  try {
    if (raw) return new URL(raw.includes("://") ? raw : `https://${raw}`);
  } catch {
    // zły adres w zmiennej – niżej adres lokalny
  }
  return new URL(`http://localhost:${process.env.PORT ?? 3000}`);
}

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: BRAND.name, template: `%s · ${BRAND.name}` },
  description: BRAND.description,
  applicationName: BRAND.name,
  openGraph: {
    type: "website",
    locale: "pl_PL",
    siteName: BRAND.name,
    // Podgląd linku: nazwa i hasło strony powitalnej (zamiast ogólnego opisu).
    title: `${BRAND.name} – ${BRAND.headline}`,
    description: `${BRAND.headline} ${BRAND.headlineAccent}`,
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} – ${BRAND.headline}`,
    description: `${BRAND.headline} ${BRAND.headlineAccent}`,
  },
};

// Kolor paska przeglądarki na telefonie – krem w jasnym, granat w ciemnym motywie systemu.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: BRAND.colors.cream },
    { media: "(prefers-color-scheme: dark)", color: BRAND.colors.navy },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // suppressHydrationWarning: skrypt niżej może ustawić data-theme zanim React przejmie stronę.
    <html lang="pl" className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Zapisany motyw ustawiony przed pierwszym malowaniem – bez mignięcia jasnego ekranu. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(${JSON.stringify(STORED_THEMES)}.indexOf(t)>-1)document.documentElement.setAttribute("data-theme",t)}catch(e){}`,
          }}
        />
      </head>
      <body>
        <BackGuard />
        {children}
      </body>
    </html>
  );
}
