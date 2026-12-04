import { redirect } from "next/navigation";
import AdminDashboard from "@/components/AdminDashboard";
import { getServerSession } from "@/lib/auth";
import { readDatabase } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    redirect("/login?role=admin");
  }

  const db = readDatabase();

  return (
    <AdminDashboard
      session={session}
      initialStations={db.stations}
      initialReservations={db.reservations}
    />
  );
}
