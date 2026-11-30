import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_USER_LOCATION, locateStationsForUser } from "@/lib/geo";
import { buildNavigationRoute } from "@/lib/navigation";
import { readDatabase } from "@/lib/store";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const stationId = searchParams.get("stationId");
  const lat = Number(searchParams.get("lat") ?? DEFAULT_USER_LOCATION.lat);
  const lng = Number(searchParams.get("lng") ?? DEFAULT_USER_LOCATION.lng);

  if (!stationId) {
    return NextResponse.json(
      { error: "stationId is required" },
      { status: 400 }
    );
  }

  const db = readDatabase();
  const located = locateStationsForUser(
    db.stations,
    Number.isNaN(lat) ? DEFAULT_USER_LOCATION.lat : lat,
    Number.isNaN(lng) ? DEFAULT_USER_LOCATION.lng : lng
  );
  const station = located.find((s) => s.id === stationId);

  if (!station) {
    return NextResponse.json({ error: "Station not found" }, { status: 404 });
  }

  const route = buildNavigationRoute(
    station,
    Number.isNaN(lat) ? DEFAULT_USER_LOCATION.lat : lat,
    Number.isNaN(lng) ? DEFAULT_USER_LOCATION.lng : lng
  );

  return NextResponse.json({ route });
}
