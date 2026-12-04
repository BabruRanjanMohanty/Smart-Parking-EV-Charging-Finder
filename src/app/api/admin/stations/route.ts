import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { DEFAULT_USER_LOCATION } from "@/lib/geo";
import { readDatabase, writeDatabase } from "@/lib/store";
import { ConnectorType, Station, StationCategory } from "@/types";

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const {
      name,
      area = "City Hub",
      address,
      category = "both",
      parkingRatePerHour = 50,
      evRatePerKwh = 18,
      totalParkingSpots = 60,
      totalChargers = 4,
      maxPowerKw = 120,
      chargerTypes = ["CCS2", "Type 2"],
    } = body as {
      name?: string;
      area?: string;
      address?: string;
      category?: StationCategory;
      parkingRatePerHour?: number;
      evRatePerKwh?: number;
      totalParkingSpots?: number;
      totalChargers?: number;
      maxPowerKw?: number;
      chargerTypes?: ConnectorType[];
    };

    if (!name || !address) {
      return NextResponse.json(
        { error: "Station name and address are required." },
        { status: 400 }
      );
    }

    const db = readDatabase();
    const id = `st-${Date.now()}`;
    const offsetLat = (Math.random() - 0.5) * 0.03;
    const offsetLng = (Math.random() - 0.5) * 0.03;
    const chargerCount = category === "parking" ? 0 : Math.max(1, Number(totalChargers));
    const spotCount = Math.max(10, Number(totalParkingSpots));

    const bays = [
      ...Array.from({ length: chargerCount }).map((_, idx) => ({
        id: `${id}-ev-${idx + 1}`,
        label: `EV-${String(idx + 1).padStart(2, "0")}`,
        level: "P1 EV Zone",
        isEV: true,
        connectorType: chargerTypes[idx % chargerTypes.length] ?? "CCS2",
        powerKw: Number(maxPowerKw),
        status: "available" as const,
      })),
      ...Array.from({ length: Math.min(4, spotCount) }).map((_, idx) => ({
        id: `${id}-pk-${idx + 1}`,
        label: `P-${String(idx + 1).padStart(2, "0")}`,
        level: "Ground Level",
        isEV: false,
        status: "available" as const,
      })),
    ];

    const station: Station = {
      id,
      name: name.trim(),
      area: area.trim(),
      address: address.trim(),
      category,
      coordinates: {
        lat: +(DEFAULT_USER_LOCATION.lat + offsetLat).toFixed(5),
        lng: +(DEFAULT_USER_LOCATION.lng + offsetLng).toFixed(5),
      },
      totalParkingSpots: spotCount,
      availableParkingSpots: spotCount,
      totalChargers: chargerCount,
      availableChargers: chargerCount,
      parkingRatePerHour: Math.max(10, Number(parkingRatePerHour)),
      evRatePerKwh: category === "parking" ? 0 : Math.max(5, Number(evRatePerKwh)),
      idleFeePerMin: 6,
      maxDurationHours: 24,
      chargerTypes: category === "parking" ? [] : chargerTypes,
      maxPowerKw: category === "parking" ? 0 : Number(maxPowerKw),
      rating: 4.8,
      amenities: ["Covered", "24/7 CCTV", "UPI Gate"],
      open24Hours: true,
      bays,
    };

    db.stations.unshift(station);
    writeDatabase(db);

    return NextResponse.json({ station }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to add station" },
      { status: 400 }
    );
  }
}
