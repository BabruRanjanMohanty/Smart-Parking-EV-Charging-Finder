"use client";

import React from "react";
import { MapPin, Navigation, ParkingSquare, Star, Zap } from "lucide-react";
import { formatINR } from "@/lib/pricing";
import { Station } from "@/types";

interface StationListProps {
  stations: Station[];
  selectedStationId: string | null;
  durationHours: number;
  onSelectStation: (station: Station) => void;
  onNavigateStation: (station: Station) => void;
  onReserveStation: (station: Station) => void;
}

export default function StationList({
  stations,
  selectedStationId,
  durationHours,
  onSelectStation,
  onNavigateStation,
  onReserveStation,
}: StationListProps) {
  if (stations.length === 0) {
    return (
      <div className="flex h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center">
        <p className="text-sm font-medium text-slate-300">
          No parking or EV stations match your filters.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {stations.map((station) => {
        const isSelected = station.id === selectedStationId;
        const estParking = formatINR(
          station.parkingRatePerHour * durationHours
        );

        return (
          <div
            key={station.id}
            onClick={() => onSelectStation(station)}
            className={`cursor-pointer rounded-2xl border p-3.5 transition ${
              isSelected
                ? "border-cyan-500/70 bg-slate-900/95"
                : "border-slate-800/80 bg-slate-900/60 hover:border-slate-700"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="font-semibold text-cyan-300">
                    {station.distanceKm ?? 1.2} km • {station.etaMins ?? 4} min
                  </span>
                  <span className="flex items-center gap-0.5 text-amber-300">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {station.rating}
                  </span>
                </div>
                <h3 className="mt-0.5 truncate text-sm font-semibold text-white">
                  {station.name}
                </h3>
                <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-400">
                  <MapPin className="h-3 w-3 shrink-0 text-slate-500" />
                  {station.address}
                </p>
              </div>

              <div className="shrink-0 text-right">
                <div className="text-base font-bold text-emerald-400">
                  {estParking}
                </div>
                <div className="text-[10px] text-slate-400">
                  for {durationHours}h
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                <span className="flex items-center gap-1">
                  <ParkingSquare className="h-3.5 w-3.5 text-emerald-400" />
                  {station.availableParkingSpots} spots
                </span>
                {station.totalChargers > 0 && (
                  <span className="flex items-center gap-1 text-cyan-300">
                    <Zap className="h-3.5 w-3.5" />
                    {station.availableChargers} free (₹{station.evRatePerKwh}
                    /kWh)
                  </span>
                )}
                {station.chargerTypes.slice(0, 2).map((ct) => (
                  <span
                    key={ct}
                    className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300"
                  >
                    {ct}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigateStation(station);
                  }}
                  className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300"
                >
                  <Navigation className="h-3 w-3" /> Route
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onReserveStation(station);
                  }}
                  className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  Book
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
