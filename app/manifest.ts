import type { MetadataRoute } from "next";
import { BRAND } from "../lib/brand";

// Opis aplikacji dla przeglądarki i telefonu (nazwa, kolory, ikona). Bez trybu offline – brak service workera.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND.name} – asystent rozwoju osobistego`,
    short_name: BRAND.shortName,
    description: BRAND.description,
    lang: "pl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: BRAND.colors.cream,
    theme_color: BRAND.colors.indigo,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/manifest-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/manifest-icon/512", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
