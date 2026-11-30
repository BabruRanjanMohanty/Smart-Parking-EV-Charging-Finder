import { PricingBreakdown, Station } from "@/types";

export const PROMO_CODES: Record<
  string,
  { type: "percent" | "flat"; value: number; label: string }
> = {
  EVFREE20: { type: "percent", value: 20, label: "20% off EV & Parking" },
  PARK50: { type: "flat", value: 50, label: "₹50 Instant Discount" },
  GREEN15: { type: "percent", value: 15, label: "15% Green Mobility" },
};

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function calculatePricing(params: {
  station: Station;
  durationHours: number;
  isEV: boolean;
  powerKw?: number;
  targetKwh?: number;
  promoCode?: string;
}): PricingBreakdown {
  const { station, durationHours, isEV, powerKw = 0, targetKwh, promoCode } =
    params;

  const parkingFee = Math.round(station.parkingRatePerHour * durationHours);

  const estimatedKwh = isEV
    ? targetKwh ??
      Math.min(55, Math.round(powerKw * Math.min(durationHours, 1.2) * 0.65))
    : 0;

  const chargingFee = isEV
    ? Math.round(estimatedKwh * station.evRatePerKwh)
    : 0;

  const subtotal = parkingFee + chargingFee;
  const serviceFee = Math.max(10, Math.round(subtotal * 0.04));

  let discount = 0;
  if (promoCode) {
    const promo = PROMO_CODES[promoCode.trim().toUpperCase()];
    if (promo) {
      discount =
        promo.type === "percent"
          ? Math.round((subtotal * promo.value) / 100)
          : Math.min(subtotal, promo.value);
    }
  }

  const total = Math.max(0, subtotal + serviceFee - discount);

  return {
    parkingFee,
    chargingFee,
    serviceFee,
    discount,
    total,
    estimatedKwh,
  };
}
