import { NextRequest, NextResponse } from "next/server";
import { calculatePricing } from "@/lib/pricing";
import { readDatabase, writeDatabase } from "@/lib/store";
import { PaymentMethod, PaymentTransaction } from "@/types";

export async function GET() {
  const db = readDatabase();
  return NextResponse.json({
    transactions: db.transactions,
    walletBalance: db.walletBalance,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      reservationId,
      method = "upi",
      promoCode,
      topUpAmount,
    } = body as {
      reservationId?: string;
      method?: PaymentMethod;
      promoCode?: string;
      topUpAmount?: number;
    };

    const db = readDatabase();

    if (topUpAmount && topUpAmount > 0) {
      db.walletBalance = Math.round(db.walletBalance + Number(topUpAmount));
      writeDatabase(db);
      return NextResponse.json({ walletBalance: db.walletBalance });
    }

    if (!reservationId) {
      return NextResponse.json(
        { error: "reservationId is required" },
        { status: 400 }
      );
    }

    const reservation = db.reservations.find((r) => r.id === reservationId);
    if (!reservation) {
      return NextResponse.json(
        { error: "Reservation not found" },
        { status: 404 }
      );
    }

    const station = db.stations.find((s) => s.id === reservation.stationId);
    if (station && promoCode) {
      reservation.pricing = calculatePricing({
        station,
        durationHours: reservation.durationHours,
        isEV: reservation.isEV,
        powerKw: reservation.powerKw,
        targetKwh: reservation.pricing.estimatedKwh,
        promoCode,
      });
    }

    const amount = reservation.pricing.total;

    if (method === "wallet") {
      if (db.walletBalance < amount) {
        return NextResponse.json(
          {
            error: `Insufficient wallet balance (₹${db.walletBalance} available, ₹${amount} required)`,
          },
          { status: 400 }
        );
      }
      db.walletBalance = Math.round(db.walletBalance - amount);
    }

    const txId = `TXN-${Math.floor(10000 + Math.random() * 89999)}`;
    const transaction: PaymentTransaction = {
      id: txId,
      reservationId: reservation.id,
      bookingCode: reservation.bookingCode,
      stationName: reservation.stationName,
      amount,
      method,
      promoCode: promoCode ? promoCode.trim().toUpperCase() : undefined,
      discountApplied: reservation.pricing.discount,
      status: "succeeded",
      createdAt: new Date().toISOString(),
    };

    reservation.paymentStatus = "paid";
    reservation.paymentMethod = method;
    reservation.transactionId = txId;

    db.transactions.unshift(transaction);
    writeDatabase(db);

    return NextResponse.json(
      {
        transaction,
        reservation,
        walletBalance: db.walletBalance,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/payments error:", err);
    return NextResponse.json(
      { error: "Payment processing failed" },
      { status: 400 }
    );
  }
}
