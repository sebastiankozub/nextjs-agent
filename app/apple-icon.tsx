import { ImageResponse } from "next/og";
import { BrandMark } from "../lib/brand";

// Ikona na ekran główny iPhone'a. iOS sam zaokrągla rogi, więc rysujemy pełny kwadrat.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<BrandMark size={180} rounded={false} />, size);
}
