import SmartParkingDashboard from "@/components/SmartParkingDashboard";
import { DEFAULT_USER_LOCATION, locateStationsForUser } from "@/lib/geo";
import { readDatabase } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const db = readDatabase();
  const locatedStations = locateStationsForUser(
    db.stations,
    DEFAULT_USER_LOCATION.lat,
    DEFAULT_USER_LOCATION.lng
  );

  return (
    <SmartParkingDashboard
      initialStations={locatedStations}
      initialReservations={db.reservations}
      initialTransactions={db.transactions}
      initialWalletBalance={db.walletBalance}
    />
  );
}
