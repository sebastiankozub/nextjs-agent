import { ImageResponse } from "next/og";
import { BrandMark } from "../lib/brand";

// Ikona aplikacji (karta przeglądarki i manifest) – generowana kodem przy budowaniu.
// Trzy rozmiary z jednego rysunku: /icon/32 (karta), /icon/192 i /icon/512 (manifest, ekran telefonu).
export function generateImageMetadata() {
  return [32, 192, 512].map((px) => ({
    id: String(px),
    size: { width: px, height: px },
    contentType: "image/png",
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const px = Number(await id) || 32;
  return new ImageResponse(<BrandMark size={px} />, { width: px, height: px });
}
