"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, Navigation } from "lucide-react";
import { NavigationRoute, Station } from "@/types";
import { formatINR } from "@/lib/pricing";

interface CityMapProps {
  stations: Station[];
  selectedStationId: string | null;
  onSelectStation: (station: Station) => void;
  activeRoute: NavigationRoute | null;
  userLocation: { lat: number; lng: number; label: string };
  isLocating: boolean;
  onRequestLocation: () => void;
  durationHours: number;
}

export default function CityMap({
  stations,
  selectedStationId,
  onSelectStation,
  activeRoute,
  userLocation,
  isLocating,
  onRequestLocation,
  durationHours,
}: CityMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [userLocation.lat, userLocation.lng],
      zoom: 13,
      zoomControl: false,
    });

    L.control.zoom({ position: "topright" }).addTo(map);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recenter smoothly when userLocation changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || activeRoute) return;
    map.setView([userLocation.lat, userLocation.lng], 13, { animate: true });
  }, [userLocation.lat, userLocation.lng, activeRoute]);

  // Render user location + station markers
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // User GPS Marker
    const userIcon = L.divIcon({
      className: "custom-user-pin",
      html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:24px;height:24px;">
        <span style="position:absolute;width:24px;height:24px;border-radius:9999px;background:rgba(56,189,248,0.35);"></span>
        <span style="width:12px;height:12px;border-radius:9999px;background:#0ea5e9;border:2.5px solid #e0f2fe;box-shadow:0 0 8px #38bdf8;"></span>
      </div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
      .bindTooltip(`Your Location: ${userLocation.label}`, {
        direction: "top",
        offset: [0, -10],
      })
      .addTo(group);

    // Station Markers
    stations.forEach((station) => {
      const isSelected = station.id === selectedStationId;
      const hasAvail =
        station.category === "ev"
          ? station.availableChargers > 0
          : station.availableParkingSpots > 0;

      const badgeColor = !hasAvail
        ? "#e11d48"
        : station.category === "ev"
        ? "#0891b2"
        : "#059669";

      const estPrice = formatINR(station.parkingRatePerHour * durationHours);
      const countText =
        station.totalChargers > 0
          ? `${station.availableChargers}⚡`
          : `${station.availableParkingSpots}P`;

      const icon = L.divIcon({
        className: "custom-station-pin",
        html: `<div style="display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:9999px;background:${
          isSelected ? "#0f172a" : "#090f1d"
        };border:2px solid ${
          isSelected ? "#22d3ee" : badgeColor
        };color:#f8fafc;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.45);cursor:pointer;">
          <span style="width:7px;height:7px;border-radius:9999px;background:${badgeColor};display:inline-block;"></span>
          <span>${estPrice}</span>
          <span style="color:#94a3b8;">•</span>
          <span style="color:#67e8f9;">${countText}</span>
        </div>`,
        iconSize: [90, 28],
        iconAnchor: [45, 14],
      });

      const marker = L.marker(
        [station.coordinates.lat, station.coordinates.lng],
        { icon }
      );
      marker.on("click", () => onSelectStation(station));
      marker.addTo(group);
    });
  }, [
    stations,
    selectedStationId,
    userLocation,
    durationHours,
    onSelectStation,
  ]);

  // Draw active route polyline
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (routeLayerRef.current) {
      routeLayerRef.current.remove();
      routeLayerRef.current = null;
    }

    if (activeRoute && activeRoute.waypoints.length >= 2) {
      const latLngs = activeRoute.waypoints.map(
        (w) => [w.lat, w.lng] as [number, number]
      );
      const line = L.polyline(latLngs, {
        color: "#22d3ee",
        weight: 4.5,
        opacity: 0.9,
        dashArray: "8 6",
      }).addTo(map);
      routeLayerRef.current = line;
      map.fitBounds(line.getBounds(), { padding: [45, 45] });
    }
  }, [activeRoute]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#080f1d] shadow-xl">
      {/* Map Overlay Header */}
      <div className="pointer-events-none absolute left-3 top-3 z-[400] flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onRequestLocation}
          className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-slate-950/90 px-3 py-1.5 text-xs font-semibold text-sky-200 shadow-lg backdrop-blur-md transition hover:border-sky-400 hover:text-white"
        >
          <LocateFixed
            className={`h-3.5 w-3.5 text-sky-400 ${
              isLocating ? "animate-spin" : ""
            }`}
          />
          {isLocating ? "Detecting GPS..." : "Use My Location"}
        </button>

        {activeRoute && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-950/90 px-3 py-1.5 text-xs text-cyan-100 backdrop-blur-md">
            <Navigation className="h-3.5 w-3.5 text-cyan-400" />
            <span className="font-bold">{activeRoute.totalDistanceKm} km</span>
            <span>• {activeRoute.etaMins} min</span>
          </div>
        )}
      </div>

      {/* Actual Leaflet Map Container */}
      <div ref={containerRef} className="h-full w-full z-10" />

      {/* Simple Legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-xl border border-slate-800/90 bg-slate-950/85 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur-md">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-sky-400" /> You
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Parking + EV
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-cyan-500" /> EV Fast
        </span>
      </div>
    </div>
  );
}
