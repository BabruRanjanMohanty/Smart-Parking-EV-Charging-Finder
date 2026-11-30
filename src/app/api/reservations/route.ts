import { NextRequest, NextResponse } from "next/server";
import { calculatePricing } from "@/lib/pricing";
import { readDatabase, writeDatabase } from "@/lib/store";
import { Reservation } from "@/types";

export async function GET() {
  const db = readDatabase();
  return NextResponse.json({
    reservations: db.reservations,
    walletBalance: db.walletBalance,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      stationId,
      bayId,
      durationHours = 2,
      arrivalTime = "Now (Immediate Entry)",
      vehicleModel = "Tata Nexon EV",
      licensePlate = "KA-01-EV-2026",
      promoCode,
      targetKwh,
    } = body as {
      stationId: string;
      bayId?: string;
      durationHours?: number;
      arrivalTime?: string;
      vehicleModel?: string;
      licensePlate?: string;
      promoCode?: string;
      targetKwh?: number;
    };

    if (!stationId) {
      return NextResponse.json(
        { error: "stationId is required" },
        { status: 400 }
      );
    }

    const db = readDatabase();
    const station = db.stations.find((s) => s.id === stationId);
    if (!station) {
      return NextResponse.json(
        { error: "Station not found" },
        { status: 404 }
      );
    }

    const chosenBay = bayId
      ? station.bays.find((b) => b.id === bayId)
      : station.bays.find((b) => b.status === "available");

    if (!chosenBay || chosenBay.status !== "available") {
      return NextResponse.json(
        { error: "Selected bay is no longer available. Please pick another." },
        { status: 409 }
      );
    }

    const clampedDuration = Math.min(
      station.maxDurationHours,
      Math.max(0.5, Number(durationHours))
    );

    const pricing = calculatePricing({
      station,
      durationHours: clampedDuration,
      isEV: chosenBay.isEV,
      powerKw: chosenBay.powerKw,
      targetKwh,
      promoCode,
    });

    chosenBay.status = "reserved";
    chosenBay.estimatedFreeInMins = Math.round(clampedDuration * 60);
    if (chosenBay.isEV && station.availableChargers > 0) {
      station.availableChargers -= 1;
    }
    if (station.availableParkingSpots > 0) {
      station.availableParkingSpots -= 1;
    }

    const bookingCode = `VP-${Math.floor(1000 + Math.random() * 9000)}`;
    const reservation: Reservation = {
      id: `res-${Date.now()}`,
      bookingCode,
      stationId: station.id,
      stationName: station.name,
      stationAddress: station.address,
      bayId: chosenBay.id,
      bayLabel: chosenBay.label,
      isEV: chosenBay.isEV,
      connectorType: chosenBay.connectorType,
      powerKw: chosenBay.powerKw,
      vehicleModel: vehicleModel.trim() || "Electric Vehicle",
      licensePlate: licensePlate.trim().toUpperCase() || "KA-01-EV",
      arrivalTime,
      durationHours: clampedDuration,
      status: "confirmed",
      paymentStatus: "pending",
      pricing,
      createdAt: new Date().toISOString(),
    };

    db.reservations.unshift(reservation);
    writeDatabase(db);

    return NextResponse.json({ reservation, station }, { status: 201 });
  } catch (err) {
    console.error("POST /api/reservations error:", err);
    return NextResponse.json(
      { error: "Invalid reservation request" },
      { status: 400 }
    );
  }
}
