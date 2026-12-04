import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { readDatabase, writeDatabase } from "@/lib/store";
import { BayStatus } from "@/types";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const { parkingRatePerHour, evRatePerKwh, bayId, bayStatus } = body as {
      parkingRatePerHour?: number;
      evRatePerKwh?: number;
      bayId?: string;
      bayStatus?: BayStatus;
    };

    const db = readDatabase();
    const station = db.stations.find((s) => s.id === id);
    if (!station) {
      return NextResponse.json({ error: "Station not found" }, { status: 404 });
    }

    if (typeof parkingRatePerHour === "number" && parkingRatePerHour >= 10) {
      station.parkingRatePerHour = Math.round(parkingRatePerHour);
    }
    if (typeof evRatePerKwh === "number" && evRatePerKwh >= 0) {
      station.evRatePerKwh = Math.round(evRatePerKwh);
    }

    if (bayId && bayStatus) {
      const bay = station.bays.find((b) => b.id === bayId);
      if (bay && bay.status !== bayStatus) {
        const wasAvail = bay.status === "available";
        const nowAvail = bayStatus === "available";
        bay.status = bayStatus;

        if (!wasAvail && nowAvail) {
          station.availableParkingSpots = Math.min(
            station.totalParkingSpots,
            station.availableParkingSpots + 1
          );
          if (bay.isEV) {
            station.availableChargers = Math.min(
              station.totalChargers,
              station.availableChargers + 1
            );
          }
        } else if (wasAvail && !nowAvail) {
          station.availableParkingSpots = Math.max(
            0,
            station.availableParkingSpots - 1
          );
          if (bay.isEV) {
            station.availableChargers = Math.max(
              0,
              station.availableChargers - 1
            );
          }
        }
      }
    }

    writeDatabase(db);
    return NextResponse.json({ station });
  } catch {
    return NextResponse.json(
      { error: "Failed to update station" },
      { status: 400 }
    );
  }
}
