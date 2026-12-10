import { ImageResponse } from "next/og";
import { BrandMark } from "../../../lib/brand";

// Ikony PNG do manifestu (ekran telefonu): /manifest-icon/192 i /manifest-icon/512, generowane przy budowaniu.
// Karta przeglądarki używa app/icon.svg (sama przełącza się między wersją jasną a ciemną).
const SIZES = [192, 512];

export const dynamic = "force-static";

export function generateStaticParams() {
  return SIZES.map((size) => ({ size: String(size) }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const px = Number((await params).size);
  if (!SIZES.includes(px)) return new Response("Nie ma takiej ikony.", { status: 404 });
  return new ImageResponse(<BrandMark size={px} />, { width: px, height: px });
}
