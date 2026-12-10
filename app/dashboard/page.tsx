import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth";
import TravelDashboard from "./travel-dashboard";

// Tytuł karty przeglądarki (szablon „… · StepByStep” w app/layout.tsx).
export const metadata: Metadata = { title: "Asystent podróży" };

// Asystent podróży – tylko po zalogowaniu hasłem (bez sesji: powrót do strony logowania).
export default async function DashboardPage() {
  // Zweryfikowana sesja Supabase – bez niej na /login (proxy.ts robi to samo wcześniej).
  if (!(await getSessionUser())) redirect("/login");
  return <TravelDashboard />;
}
