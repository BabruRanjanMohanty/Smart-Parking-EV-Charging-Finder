import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_USER_LOCATION, locateStationsForUser } from "@/lib/geo";
import { readDatabase } from "@/lib/store";
import { ConnectorType, StationCategory } from "@/types";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim().toLowerCase();
  const category = (searchParams.get("category") ?? "all") as
    | StationCategory
    | "all";
  const chargerType = searchParams.get("chargerType") as ConnectorType | null;
  const maxPrice = Number(searchParams.get("maxPrice") ?? "500");
  const availableOnly = searchParams.get("availableOnly") === "true";

  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");
  const userLat =
    latParam && !Number.isNaN(Number(latParam))
      ? Number(latParam)
      : DEFAULT_USER_LOCATION.lat;
  const userLng =
    lngParam && !Number.isNaN(Number(lngParam))
      ? Number(lngParam)
      : DEFAULT_USER_LOCATION.lng;

  const db = readDatabase();
  const located = locateStationsForUser(db.stations, userLat, userLng);

  const stations = located.filter((station) => {
    if (query) {
      const hay =
        `${station.name} ${station.area} ${station.address} ${station.chargerTypes.join(" ")}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }

    if (category === "ev" && station.totalChargers === 0) return false;
    if (category === "parking" && station.totalParkingSpots === 0)
      return false;

    if (chargerType && !station.chargerTypes.includes(chargerType)) {
      return false;
    }

    if (station.parkingRatePerHour > maxPrice) {
      return false;
    }

    if (availableOnly) {
      if (category === "ev" && station.availableChargers <= 0) return false;
      if (
        station.availableParkingSpots <= 0 &&
        station.availableChargers <= 0
      ) {
        return false;
      }
    }

    return true;
  });

  return NextResponse.json({
    stations,
    userLocation: { lat: userLat, lng: userLng },
    updatedAt: new Date().toISOString(),
  });
}
