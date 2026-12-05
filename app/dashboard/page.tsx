import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth";
import TravelDashboard from "./travel-dashboard";

// Asystent podróży – tylko po zalogowaniu hasłem (bez sesji: powrót do strony logowania).
export default async function DashboardPage() {
  // Zweryfikowana sesja Supabase – bez niej na /login (proxy.ts robi to samo wcześniej).
  if (!(await getSessionUser())) redirect("/login");
  return <TravelDashboard />;
}
