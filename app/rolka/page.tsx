import type { Metadata } from "next";
import { PRODUCT_NAME } from "../../lib/product";
import Reel from "./reel";

// Rolka 15 s do wysyłania (lekcja 11, W1 standard). Publiczna (proxy.ts), bez danych, bez modelu, bez bazy.
// Nie ma do niej linku w menu – otwiera się ją ręcznie pod /rolka i nagrywa ekran.
export const metadata: Metadata = {
  title: `${PRODUCT_NAME} – rolka`,
  robots: { index: false },
};

/** Adres do pokazania na ostatniej planszy: bez „https://” i końcowego „/”. Brak/zły adres = null (sama nazwa). */
function displayAddress(raw: string | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return `${url.host}${url.pathname === "/" ? "" : url.pathname.replace(/\/$/, "")}`;
  } catch {
    return null;
  }
}

export default function RolkaPage() {
  return <Reel address={displayAddress(process.env.NEXT_PUBLIC_SITE_URL)} />;
}
