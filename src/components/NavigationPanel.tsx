"use client";

import React from "react";
import { ArrowRight, Navigation, X } from "lucide-react";
import { NavigationRoute } from "@/types";

interface NavigationPanelProps {
  route: NavigationRoute | null;
  onCloseRoute: () => void;
}

export default function NavigationPanel({
  route,
  onCloseRoute,
}: NavigationPanelProps) {
  if (!route) return null;

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${route.originCoords.lat},${route.originCoords.lng}&destination=${route.destinationCoords.lat},${route.destinationCoords.lng}`;

  return (
    <div className="rounded-2xl border border-cyan-500/40 bg-slate-900/90 p-3.5 backdrop-blur-md">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Navigation className="h-4 w-4 text-cyan-400" />
          <div>
            <h3 className="text-sm font-bold text-white">
              Route to {route.stationName}
            </h3>
            <p className="text-xs text-cyan-300">
              {route.totalDistanceKm} km • {route.etaMins} min drive
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
          >
            Open Google Maps ↗
          </a>
          <button
            type="button"
            onClick={onCloseRoute}
            aria-label="Close navigation"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {route.steps.map((step, idx) => (
          <div
            key={idx}
            className="flex items-start gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-xs"
          >
            <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <div>
              <div className="font-medium text-slate-200">
                {step.instruction}
              </div>
              <div className="text-[10px] text-slate-400">
                {step.distanceMeters} m • {step.durationMins} min
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
