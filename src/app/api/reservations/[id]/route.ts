import { NextRequest, NextResponse } from "next/server";
import { calculatePricing } from "@/lib/pricing";
import { readDatabase, writeDatabase } from "@/lib/store";
import { Reservation } from "@/types";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const {
      action,
      extraHours,
      reservation: clientReservation,
      walletBalance: clientWalletBalance,
    } = body as {
      action: "check_in" | "extend" | "cancel" | "complete";
      extraHours?: number;
      reservation?: Reservation;
      walletBalance?: number;
    };

    const db = readDatabase();
    if (
      typeof clientWalletBalance === "number" &&
      !Number.isNaN(clientWalletBalance) &&
      (process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV))
    ) {
      db.walletBalance = Math.max(0, Math.round(clientWalletBalance));
    }

    let reservation = db.reservations.find((r) => r.id === id);
    if (!reservation && clientReservation && clientReservation.id === id) {
      reservation = structuredClone(clientReservation);
      db.reservations.unshift(reservation);
    }

    if (!reservation) {
      return NextResponse.json(
        { error: "Reservation not found" },
        { status: 404 }
      );
    }

    const station = db.stations.find((s) => s.id === reservation.stationId);

    if (action === "check_in") {
      reservation.status = "checked_in";
      if (station) {
        const bay = station.bays.find((b) => b.id === reservation.bayId);
        if (bay) bay.status = "occupied";
      }
    } else if (action === "extend") {
      const add = Math.max(0.5, Number(extraHours ?? 1));
      const newDuration = station
        ? Math.min(station.maxDurationHours, reservation.durationHours + add)
        : reservation.durationHours + add;
      reservation.durationHours = newDuration;

      if (station) {
        reservation.pricing = calculatePricing({
          station,
          durationHours: newDuration,
          isEV: reservation.isEV,
          powerKw: reservation.powerKw,
        });
      }
    } else if (action === "complete" || action === "cancel") {
      const wasActive =
        reservation.status === "confirmed" ||
        reservation.status === "checked_in";
      reservation.status = action === "complete" ? "completed" : "cancelled";

      if (action === "cancel" && reservation.paymentStatus === "paid") {
        reservation.paymentStatus = "refunded";
        if (reservation.paymentMethod === "wallet") {
          db.walletBalance = Math.round(
            db.walletBalance + reservation.pricing.total
          );
        }
        const tx = db.transactions.find(
          (t) => t.reservationId === reservation.id
        );
        if (tx) tx.status = "refunded";
      }

      if (wasActive && station) {
        const bay = station.bays.find((b) => b.id === reservation.bayId);
        if (bay) {
          bay.status = "available";
          bay.estimatedFreeInMins = undefined;
        }
        if (reservation.isEV) {
          station.availableChargers = Math.min(
            station.totalChargers,
            station.availableChargers + 1
          );
        }
        station.availableParkingSpots = Math.min(
          station.totalParkingSpots,
          station.availableParkingSpots + 1
        );
      }
    } else {
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }

    writeDatabase(db);
    return NextResponse.json({
      reservation,
      walletBalance: db.walletBalance,
    });
  } catch (err) {
    console.error("PATCH /api/reservations/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update reservation" },
      { status: 400 }
    );
  }
}
