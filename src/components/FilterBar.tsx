"use client";

import React from "react";
import { Clock, Search, Zap } from "lucide-react";
import { ConnectorType, StationCategory } from "@/types";

export interface FilterState {
  query: string;
  category: StationCategory | "all";
  chargerType: ConnectorType | "";
  maxPrice: number;
  availableOnly: boolean;
  durationHours: number;
}

interface FilterBarProps {
  filters: FilterState;
  onChange: (next: Partial<FilterState>) => void;
}

const DURATION_PRESETS = [1, 2, 4, 8];

export default function FilterBar({ filters, onChange }: FilterBarProps) {
  return (
    <div className="rounded-2xl border border-slate-800/80 bg-slate-900/75 p-3 backdrop-blur-md">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.query}
            onChange={(e) => onChange({ query: e.target.value })}
            placeholder="Search area, parking garage, or charger (CCS2, Type 2)..."
            className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/90 p-1">
          {(
            [
              { id: "all", label: "All" },
              { id: "parking", label: "Parking" },
              { id: "ev", label: "EV Charging" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange({ category: tab.id })}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                filters.category === tab.id
                  ? "bg-cyan-500/20 text-cyan-300"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Duration Selector */}
        <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/90 px-2.5 py-1.5">
          <Clock className="h-3.5 w-3.5 text-emerald-400" />
          <span className="text-xs text-slate-400">Stay:</span>
          {DURATION_PRESETS.map((hr) => (
            <button
              key={hr}
              type="button"
              onClick={() => onChange({ durationHours: hr })}
              className={`rounded-md px-2 py-0.5 text-xs font-semibold transition ${
                filters.durationHours === hr
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              {hr}h
            </button>
          ))}
        </div>

        {/* Charger Type */}
        <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/90 px-2.5 py-1.5">
          <Zap className="h-3.5 w-3.5 text-amber-400" />
          <select
            aria-label="Charger connector type"
            value={filters.chargerType}
            onChange={(e) =>
              onChange({ chargerType: e.target.value as ConnectorType | "" })
            }
            className="bg-transparent text-xs text-slate-200 focus:outline-none"
          >
            <option value="" className="bg-slate-900">
              Any Charger
            </option>
            <option value="CCS2" className="bg-slate-900">
              CCS2 Fast
            </option>
            <option value="Type 2" className="bg-slate-900">
              Type 2 AC
            </option>
            <option value="CHAdeMO" className="bg-slate-900">
              CHAdeMO
            </option>
            <option value="NACS" className="bg-slate-900">
              NACS
            </option>
          </select>
        </div>

        {/* Max INR Price */}
        <label className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/90 px-2.5 py-1.5 text-xs text-slate-300">
          <span>Max ₹{filters.maxPrice}/hr</span>
          <input
            type="range"
            min={30}
            max={120}
            step={10}
            value={filters.maxPrice}
            onChange={(e) => onChange({ maxPrice: Number(e.target.value) })}
            className="h-1.5 w-16 accent-emerald-400"
          />
        </label>

        {/* Available Toggle */}
        <button
          type="button"
          onClick={() => onChange({ availableOnly: !filters.availableOnly })}
          className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
            filters.availableOnly
              ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
              : "border-slate-800 bg-slate-950/90 text-slate-400 hover:text-slate-200"
          }`}
        >
          Available Only
        </button>
      </div>
    </div>
  );
}
