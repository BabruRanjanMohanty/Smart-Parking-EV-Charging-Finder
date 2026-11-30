"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Navigation,
  ParkingSquare,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { calculatePricing, formatINR, PROMO_CODES } from "@/lib/pricing";
import { ChargerBay, Reservation, Station } from "@/types";

interface StationDrawerProps {
  station: Station | null;
  defaultDurationHours: number;
  onClose: () => void;
  onNavigate: (station: Station) => void;
  onReservationCreated: (
    reservation: Reservation,
    updatedStation: Station,
    openPaymentImmediately: boolean
  ) => void;
}

export default function StationDrawer({
  station,
  defaultDurationHours,
  onClose,
  onNavigate,
  onReservationCreated,
}: StationDrawerProps) {
  const [selectedBayId, setSelectedBayId] = useState<string>("");
  const [durationHours, setDurationHours] = useState<number>(
    defaultDurationHours
  );
  const [arrivalTime, setArrivalTime] = useState<string>(
    "Now (Immediate Entry)"
  );
  const [vehicleModel, setVehicleModel] = useState<string>("Tata Nexon EV");
  const [licensePlate, setLicensePlate] = useState<string>("KA-01-EV-2026");
  const [promoCode, setPromoCode] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setDurationHours(defaultDurationHours);
  }, [defaultDurationHours]);

  useEffect(() => {
    if (!station) return;
    const firstAvailable =
      station.bays.find((b) => b.isEV && b.status === "available") ??
      station.bays.find((b) => b.status === "available");
    setSelectedBayId(firstAvailable?.id ?? "");
    setErrorMsg(null);
  }, [station]);

  if (!station) return null;

  const selectedBay: ChargerBay | undefined = station.bays.find(
    (b) => b.id === selectedBayId
  );

  const pricing = calculatePricing({
    station,
    durationHours,
    isEV: Boolean(selectedBay?.isEV),
    powerKw: selectedBay?.powerKw,
    promoCode,
  });

  const promoInfo = promoCode.trim()
    ? PROMO_CODES[promoCode.trim().toUpperCase()]
    : undefined;

  async function handleReserve(payNow: boolean) {
    if (!station) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stationId: station.id,
          bayId: selectedBayId || undefined,
          durationHours,
          arrivalTime,
          vehicleModel,
          licensePlate,
          promoCode: promoCode.trim() || undefined,
          targetKwh: pricing.estimatedKwh,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Unable to create reservation");
        return;
      }
      onReservationCreated(data.reservation, data.station, payNow);
    } catch {
      setErrorMsg("Network error while creating reservation.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-end bg-slate-950/70 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-[#0b1222] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 p-5">
          <div>
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
              {station.distanceKm ?? 1.2} km away • {station.etaMins ?? 4} min
            </span>
            <h2 className="mt-1 text-lg font-bold text-white">
              {station.name}
            </h2>
            <p className="text-xs text-slate-400">{station.address}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking drawer"
            className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Quick Rate Summary */}
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs">
            <div>
              <span className="text-slate-400">Parking: </span>
              <span className="font-bold text-white">
                {formatINR(station.parkingRatePerHour)}/hr
              </span>
            </div>
            {station.totalChargers > 0 && (
              <div>
                <span className="text-slate-400">Charging: </span>
                <span className="font-bold text-cyan-300">
                  {formatINR(station.evRatePerKwh)}/kWh
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => onNavigate(station)}
              className="flex items-center gap-1 font-semibold text-cyan-300 hover:underline"
            >
              <Navigation className="h-3.5 w-3.5" /> Directions
            </button>
          </div>

          {/* 1. Pick Spot or Charger */}
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              1. Pick Spot or EV Charger
            </h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {station.bays.map((bay) => {
                const avail = bay.status === "available";
                const active = bay.id === selectedBayId;
                return (
                  <button
                    key={bay.id}
                    type="button"
                    disabled={!avail}
                    onClick={() => setSelectedBayId(bay.id)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      !avail
                        ? "cursor-not-allowed border-slate-800/60 bg-slate-950/40 opacity-45"
                        : active
                        ? "border-cyan-400 bg-cyan-950/40 ring-1 ring-cyan-400/50"
                        : "border-slate-800 bg-slate-900/70 hover:border-slate-600"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">
                        {bay.label}
                      </span>
                      {bay.isEV ? (
                        <Zap className="h-3.5 w-3.5 text-cyan-400" />
                      ) : (
                        <ParkingSquare className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-300">
                      {bay.isEV
                        ? `${bay.connectorType} • ${bay.powerKw} kW`
                        : bay.level}
                    </div>
                    <div
                      className={`mt-1 text-[10px] font-semibold ${
                        avail ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {avail ? "Available" : bay.status}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Duration & Vehicle */}
          <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Clock className="h-3.5 w-3.5 text-emerald-400" />
                Duration
              </span>
              <span className="font-bold text-emerald-300">
                {durationHours} {durationHours === 1 ? "hour" : "hours"}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={Math.min(24, station.maxDurationHours)}
              step={1}
              value={durationHours}
              onChange={(e) => setDurationHours(Number(e.target.value))}
              className="w-full accent-emerald-400"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Arrival
                </label>
                <select
                  value={arrivalTime}
                  onChange={(e) => setArrivalTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100 focus:outline-none"
                >
                  <option>Now (Immediate Entry)</option>
                  <option>In 15 mins</option>
                  <option>In 30 mins</option>
                  <option>In 1 hour</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Vehicle Number
                </label>
                <input
                  type="text"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs uppercase text-slate-100 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Vehicle Model
                </label>
                <input
                  type="text"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Promo (EVFREE20 / PARK50)
                </label>
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs uppercase text-slate-100 focus:outline-none"
                />
              </div>
            </div>

            {promoInfo && (
              <div className="flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Applied: {promoInfo.label}
              </div>
            )}
          </div>

          {/* 3. INR Cost Summary */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 text-xs space-y-1.5">
            <div className="flex justify-between text-slate-300">
              <span>Parking ({durationHours}h)</span>
              <span>{formatINR(pricing.parkingFee)}</span>
            </div>
            {selectedBay?.isEV && (
              <div className="flex justify-between text-slate-300">
                <span>EV Charging (~{pricing.estimatedKwh} kWh)</span>
                <span>{formatINR(pricing.chargingFee)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-400">
              <span>Platform Fee</span>
              <span>{formatINR(pricing.serviceFee)}</span>
            </div>
            {pricing.discount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount</span>
                <span>-{formatINR(pricing.discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-800 pt-2 text-sm font-bold text-white">
              <span>Total</span>
              <span className="text-emerald-400">{formatINR(pricing.total)}</span>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="flex items-center gap-2.5 border-t border-slate-800 bg-slate-950/90 p-4">
          <button
            type="button"
            disabled={submitting || !selectedBayId}
            onClick={() => handleReserve(false)}
            className="flex-1 rounded-xl border border-slate-700 bg-slate-900 py-2.5 text-xs font-semibold text-slate-200 hover:border-slate-500 disabled:opacity-50"
          >
            Book & Pay Later
          </button>
          <button
            type="button"
            disabled={submitting || !selectedBayId}
            onClick={() => handleReserve(true)}
            className="flex flex-[1.4] items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting ? "Booking..." : `Book & Pay ${formatINR(pricing.total)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
