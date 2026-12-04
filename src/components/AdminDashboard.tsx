"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  IndianRupee,
  LogOut,
  ParkingSquare,
  PlusCircle,
  ShieldCheck,
  Ticket,
  Zap,
} from "lucide-react";
import { formatINR } from "@/lib/pricing";
import {
  AuthSession,
  BayStatus,
  Reservation,
  Station,
  StationCategory,
} from "@/types";

interface AdminDashboardProps {
  session: AuthSession;
  initialStations: Station[];
  initialReservations: Reservation[];
}

export default function AdminDashboard({
  session,
  initialStations,
  initialReservations,
}: AdminDashboardProps) {
  const router = useRouter();
  const [stations, setStations] = useState<Station[]>(initialStations);
  const [reservations, setReservations] =
    useState<Reservation[]>(initialReservations);
  const [activeTab, setActiveTab] = useState<"stations" | "bookings" | "add">(
    "stations"
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // New station form
  const [newName, setNewName] = useState("");
  const [newArea, setNewArea] = useState("Central District");
  const [newAddress, setNewAddress] = useState("");
  const [newCategory, setNewCategory] = useState<StationCategory>("both");
  const [newParkingRate, setNewParkingRate] = useState(50);
  const [newEvRate, setNewEvRate] = useState(18);
  const [newSpots, setNewSpots] = useState(80);
  const [newChargers, setNewChargers] = useState(4);
  const [submitting, setSubmitting] = useState(false);

  const metrics = useMemo(() => {
    const totalSpots = stations.reduce((s, x) => s + x.totalParkingSpots, 0);
    const openSpots = stations.reduce((s, x) => s + x.availableParkingSpots, 0);
    const freeChargers = stations.reduce((s, x) => s + x.availableChargers, 0);
    const revenue = reservations
      .filter((r) => r.paymentStatus === "paid")
      .reduce((s, r) => s + r.pricing.total, 0);
    return { totalSpots, openSpots, freeChargers, revenue };
  }, [stations, reservations]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function updateStationRate(
    stationId: string,
    parkingRatePerHour: number,
    evRatePerKwh: number
  ) {
    const res = await fetch(`/api/admin/stations/${stationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parkingRatePerHour, evRatePerKwh }),
    });
    if (res.ok) {
      const data = await res.json();
      setStations((prev) =>
        prev.map((s) => (s.id === stationId ? data.station : s))
      );
      setStatusMsg(`Updated INR rates for ${data.station.name}`);
    }
  }

  async function toggleBayStatus(
    stationId: string,
    bayId: string,
    currentStatus: BayStatus
  ) {
    const nextStatus: BayStatus =
      currentStatus === "available" ? "occupied" : "available";
    const res = await fetch(`/api/admin/stations/${stationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bayId, bayStatus: nextStatus }),
    });
    if (res.ok) {
      const data = await res.json();
      setStations((prev) =>
        prev.map((s) => (s.id === stationId ? data.station : s))
      );
      setStatusMsg(`Updated bay status to ${nextStatus}`);
    }
  }

  async function handleAddStation(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/admin/stations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          area: newArea,
          address: newAddress,
          category: newCategory,
          parkingRatePerHour: newParkingRate,
          evRatePerKwh: newEvRate,
          totalParkingSpots: newSpots,
          totalChargers: newChargers,
        }),
      });
      const data = await res.json();
      if (res.ok && data.station) {
        setStations((prev) => [data.station, ...prev]);
        setNewName("");
        setNewAddress("");
        setActiveTab("stations");
        setStatusMsg(`Added new hub: ${data.station.name}`);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function updateBooking(
    id: string,
    action: "check_in" | "complete" | "cancel"
  ) {
    const target = reservations.find((r) => r.id === id);
    const res = await fetch(`/api/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reservation: target }),
    });
    if (res.ok) {
      const data = await res.json();
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? data.reservation : r))
      );
      setStatusMsg(`Booking ${data.reservation.bookingCode} updated (${action})`);
    }
  }

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100">
      {/* Admin Header */}
      <header className="border-b border-slate-800 bg-[#0b1222]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500 text-slate-950">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white">
                VoltPark Admin Control Center
              </h1>
              <p className="text-[11px] text-slate-400">
                Signed in as {session.name} ({session.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/50"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Live Map View
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] space-y-5 p-4 sm:p-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ParkingSquare className="h-4 w-4 text-emerald-400" />
              Available Parking Spots
            </div>
            <div className="mt-1 text-2xl font-bold text-white">
              {metrics.openSpots}{" "}
              <span className="text-xs font-normal text-slate-400">
                / {metrics.totalSpots}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Zap className="h-4 w-4 text-cyan-400" />
              Free EV Chargers
            </div>
            <div className="mt-1 text-2xl font-bold text-cyan-300">
              {metrics.freeChargers}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Ticket className="h-4 w-4 text-indigo-400" />
              Total Reservations
            </div>
            <div className="mt-1 text-2xl font-bold text-white">
              {reservations.length}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <IndianRupee className="h-4 w-4 text-emerald-400" />
              Collected Revenue
            </div>
            <div className="mt-1 text-2xl font-bold text-emerald-400">
              {formatINR(metrics.revenue)}
            </div>
          </div>
        </div>

        {statusMsg && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-200">
            <span>{statusMsg}</span>
            <button
              type="button"
              onClick={() => setStatusMsg(null)}
              className="text-slate-400 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("stations")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === "stations"
                ? "bg-cyan-500 text-slate-950"
                : "border border-slate-800 bg-slate-900 text-slate-300"
            }`}
          >
            Manage Stations & Bays ({stations.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("bookings")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === "bookings"
                ? "bg-emerald-500 text-slate-950"
                : "border border-slate-800 bg-slate-900 text-slate-300"
            }`}
          >
            Reservations Log ({reservations.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("add")}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === "add"
                ? "bg-indigo-500 text-white"
                : "border border-slate-800 bg-slate-900 text-slate-300"
            }`}
          >
            <PlusCircle className="h-3.5 w-3.5" /> Add Station
          </button>
        </div>

        {/* Tab 1: Stations & Rates */}
        {activeTab === "stations" && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {stations.map((st) => (
              <div
                key={st.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">{st.name}</h3>
                    <p className="text-xs text-slate-400">
                      {st.address} • {st.availableParkingSpots}/
                      {st.totalParkingSpots} spots • {st.availableChargers}/
                      {st.totalChargers} chargers
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateStationRate(
                          st.id,
                          st.parkingRatePerHour + 10,
                          st.evRatePerKwh
                        )
                      }
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] font-semibold text-emerald-300 hover:border-emerald-500"
                    >
                      ₹{st.parkingRatePerHour}/hr (+10)
                    </button>
                    {st.totalChargers > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateStationRate(
                            st.id,
                            st.parkingRatePerHour,
                            st.evRatePerKwh + 2
                          )
                        }
                        className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] font-semibold text-cyan-300 hover:border-cyan-500"
                      >
                        ₹{st.evRatePerKwh}/kWh (+2)
                      </button>
                    )}
                  </div>
                </div>

                {/* Bay Toggles */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {st.bays.slice(0, 8).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => toggleBayStatus(st.id, b.id, b.status)}
                      title="Click to toggle available/occupied"
                      className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                        b.status === "available"
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : b.status === "reserved"
                          ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                          : "border-rose-500/40 bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {b.label} ({b.status})
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: Reservations Log */}
        {activeTab === "bookings" && (
          <div className="space-y-2.5">
            {reservations.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono font-bold text-cyan-300">
                      {r.bookingCode}
                    </span>
                    <span className="font-semibold text-white">
                      {r.stationName}
                    </span>
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                      {r.status}
                    </span>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] uppercase text-emerald-300">
                      {r.paymentStatus}
                    </span>
                  </div>
                  <div className="mt-1 text-slate-400">
                    Bay {r.bayLabel} • {r.vehicleModel} ({r.licensePlate}) •{" "}
                    {r.durationHours}h • Total{" "}
                    <strong className="text-emerald-400">
                      {formatINR(r.pricing.total)}
                    </strong>
                  </div>
                </div>

                {(r.status === "confirmed" || r.status === "checked_in") && (
                  <div className="flex items-center gap-2">
                    {r.status === "confirmed" && (
                      <button
                        type="button"
                        onClick={() => updateBooking(r.id, "check_in")}
                        className="rounded-lg bg-cyan-500 px-3 py-1.5 font-semibold text-slate-950"
                      >
                        Check In
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => updateBooking(r.id, "complete")}
                      className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 font-semibold text-emerald-300"
                    >
                      Complete
                    </button>
                    <button
                      type="button"
                      onClick={() => updateBooking(r.id, "cancel")}
                      className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 font-semibold text-rose-300"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Add Station */}
        {activeTab === "add" && (
          <form
            onSubmit={handleAddStation}
            className="max-w-xl space-y-3.5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-xs"
          >
            <h3 className="text-sm font-bold text-white">
              Add New Smart Parking / EV Hub
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-slate-400">Station Name</label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Indiranagar Metro Park & Charge"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-400">Area / Zone</label>
                <input
                  required
                  value={newArea}
                  onChange={(e) => setNewArea(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-slate-400">Street Address</label>
              <input
                required
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder="CMH Road, Near Metro Exit"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-slate-400">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(e.target.value as StationCategory)
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-white focus:outline-none"
                >
                  <option value="both">Park + EV</option>
                  <option value="parking">Parking Only</option>
                  <option value="ev">EV Fast</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-slate-400">₹ / Hour</label>
                <input
                  type="number"
                  min={10}
                  value={newParkingRate}
                  onChange={(e) => setNewParkingRate(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-400">₹ / kWh</label>
                <input
                  type="number"
                  min={0}
                  value={newEvRate}
                  onChange={(e) => setNewEvRate(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-400">
                  Spots / Chargers
                </label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    min={10}
                    value={newSpots}
                    onChange={(e) => setNewSpots(Number(e.target.value))}
                    className="w-1/2 rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-white focus:outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    value={newChargers}
                    onChange={(e) => setNewChargers(Number(e.target.value))}
                    className="w-1/2 rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Create Station"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
