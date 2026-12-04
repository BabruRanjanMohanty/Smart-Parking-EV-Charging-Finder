"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LocateFixed,
  LogIn,
  LogOut,
  ShieldCheck,
  Ticket,
  User,
  Wallet,
  Zap,
} from "lucide-react";
import FilterBar, { FilterState } from "./FilterBar";
import NavigationPanel from "./NavigationPanel";
import PaymentsAndPassesModal from "./PaymentsAndPassesModal";
import StationDrawer from "./StationDrawer";
import StationList from "./StationList";
import { DEFAULT_USER_LOCATION } from "@/lib/geo";
import { formatINR } from "@/lib/pricing";
import {
  AuthSession,
  NavigationRoute,
  PaymentMethod,
  PaymentTransaction,
  Reservation,
  Station,
} from "@/types";

const CityMap = dynamic(() => import("./CityMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/60 text-xs text-slate-400">
      Loading live city map...
    </div>
  ),
});

interface SmartParkingDashboardProps {
  initialStations: Station[];
  initialReservations: Reservation[];
  initialTransactions: PaymentTransaction[];
  initialWalletBalance: number;
  initialSession: AuthSession | null;
}

const DEFAULT_FILTERS: FilterState = {
  query: "",
  category: "all",
  chargerType: "",
  maxPrice: 120,
  availableOnly: false,
  durationHours: 2,
};

const STORAGE_KEY = "voltpark_client_state_v1";

function applyClientBookingsToStations(
  list: Station[],
  activeReservations: Reservation[]
): Station[] {
  const activeByStation = new Map<string, Reservation[]>();
  for (const r of activeReservations) {
    if (r.status === "confirmed" || r.status === "checked_in") {
      const arr = activeByStation.get(r.stationId) ?? [];
      arr.push(r);
      activeByStation.set(r.stationId, arr);
    }
  }
  if (activeByStation.size === 0) return list;

  return list.map((st) => {
    const resList = activeByStation.get(st.id);
    if (!resList) return st;
    let parkDelta = 0;
    let evDelta = 0;
    const bays = st.bays.map((b) => {
      const match = resList.find((r) => r.bayId === b.id);
      if (!match) return b;
      const targetStatus =
        match.status === "checked_in" ? "occupied" : "reserved";
      if (b.status === "available") {
        parkDelta += 1;
        if (b.isEV) evDelta += 1;
      }
      return { ...b, status: targetStatus as typeof b.status };
    });
    return {
      ...st,
      bays,
      availableParkingSpots: Math.max(0, st.availableParkingSpots - parkDelta),
      availableChargers: Math.max(0, st.availableChargers - evDelta),
    };
  });
}

export default function SmartParkingDashboard({
  initialStations,
  initialReservations,
  initialTransactions,
  initialWalletBalance,
  initialSession,
}: SmartParkingDashboardProps) {
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(initialSession);
  const [stations, setStations] = useState<Station[]>(initialStations);
  const [reservations, setReservations] =
    useState<Reservation[]>(initialReservations);
  const [transactions, setTransactions] =
    useState<PaymentTransaction[]>(initialTransactions);
  const [walletBalance, setWalletBalance] =
    useState<number>(initialWalletBalance);
  const [hydrated, setHydrated] = useState(false);

  const [userLocation, setUserLocation] = useState(DEFAULT_USER_LOCATION);
  const [isLocating, setIsLocating] = useState(false);

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [selectedStation, setSelectedStation] = useState<Station | null>(
    initialStations[0] ?? null
  );
  const [drawerStation, setDrawerStation] = useState<Station | null>(null);
  const [activeRoute, setActiveRoute] = useState<NavigationRoute | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"passes" | "checkout" | "wallet">(
    "passes"
  );
  const [checkoutReservation, setCheckoutReservation] =
    useState<Reservation | null>(null);

  // Restore saved bookings, receipts, and wallet balance across reloads/serverless lambdas
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as {
          reservations?: Reservation[];
          transactions?: PaymentTransaction[];
          walletBalance?: number;
        };
        if (Array.isArray(saved.reservations)) {
          setReservations(saved.reservations);
        }
        if (Array.isArray(saved.transactions)) {
          setTransactions(saved.transactions);
        }
        if (typeof saved.walletBalance === "number") {
          setWalletBalance(saved.walletBalance);
        }
      }
    } catch {
      // Ignore storage read errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ reservations, transactions, walletBalance })
      );
    } catch {
      // Ignore storage write errors
    }
  }, [hydrated, reservations, transactions, walletBalance]);

  const fetchStations = useCallback(
    async (
      activeFilters: FilterState,
      loc: { lat: number; lng: number },
      activeRes: Reservation[] = reservations
    ) => {
      const params = new URLSearchParams();
      params.set("lat", String(loc.lat));
      params.set("lng", String(loc.lng));
      if (activeFilters.query) params.set("q", activeFilters.query);
      if (activeFilters.category !== "all")
        params.set("category", activeFilters.category);
      if (activeFilters.chargerType)
        params.set("chargerType", activeFilters.chargerType);
      params.set("maxPrice", String(activeFilters.maxPrice));
      if (activeFilters.availableOnly) params.set("availableOnly", "true");

      const res = await fetch(`/api/stations?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setStations(applyClientBookingsToStations(data.stations, activeRes));
      }
    },
    [reservations]
  );

  // Detect browser GPS location cleanly
  const requestBrowserLocation = useCallback(() => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = +pos.coords.latitude.toFixed(5);
        const lng = +pos.coords.longitude.toFixed(5);
        setUserLocation({
          lat,
          lng,
          label: `${lat.toFixed(3)}, ${lng.toFixed(3)}`,
        });
        setIsLocating(false);
      },
      () => {
        // Keep fallback Indian city center if permission denied/unavailable
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }, []);

  useEffect(() => {
    requestBrowserLocation();
  }, [requestBrowserLocation]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchStations(filters, userLocation);
    }, 120);
    return () => clearTimeout(t);
  }, [filters, userLocation, fetchStations]);

  const loadRouteForStation = useCallback(
    async (station: Station) => {
      setSelectedStation(station);
      const res = await fetch(
        `/api/navigation?stationId=${encodeURIComponent(station.id)}&lat=${
          userLocation.lat
        }&lng=${userLocation.lng}`
      );
      if (res.ok) {
        const data = await res.json();
        setActiveRoute(data.route);
      }
    },
    [userLocation]
  );

  const activePassesCount = useMemo(
    () =>
      reservations.filter(
        (r) => r.status === "confirmed" || r.status === "checked_in"
      ).length,
    [reservations]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#070b14] text-slate-100">
      {/* Simple Clean Header */}
      <header className="sticky top-0 z-[500] border-b border-slate-800/80 bg-[#070b14]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950">
              <Zap className="h-5 w-5 fill-slate-950" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white">VoltPark</h1>
              <p className="text-[11px] text-slate-400">
                Smart Parking & EV Charging
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={requestBrowserLocation}
              className="flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs font-medium text-sky-200 hover:bg-sky-500/20"
            >
              <LocateFixed
                className={`h-3.5 w-3.5 text-sky-400 ${
                  isLocating ? "animate-spin" : ""
                }`}
              />
              {isLocating ? "Locating..." : userLocation.label}
            </button>

            <button
              type="button"
              onClick={() => {
                setModalTab("passes");
                setModalOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
            >
              <Ticket className="h-3.5 w-3.5" />
              Passes ({activePassesCount})
            </button>

            <button
              type="button"
              onClick={() => {
                setModalTab("wallet");
                setModalOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3 py-2 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
            >
              <Wallet className="h-3.5 w-3.5" />
              {formatINR(walletBalance)}
            </button>

            {session ? (
              <div className="flex items-center gap-1.5">
                {session.role === "admin" ? (
                  <Link
                    href="/admin"
                    className="flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Admin Panel
                  </Link>
                ) : (
                  <span className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200">
                    <User className="h-3.5 w-3.5 text-emerald-400" />
                    {session.name}
                  </span>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/auth/logout", { method: "POST" });
                    setSession(null);
                    router.refresh();
                  }}
                  title="Sign out"
                  className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-300 hover:border-rose-500/50 hover:text-rose-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                <LogIn className="h-3.5 w-3.5" />
                Login
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-4 p-4 sm:p-6">
        <FilterBar
          filters={filters}
          onChange={(next) => setFilters((prev) => ({ ...prev, ...next }))}
        />

        <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Interactive Map + Route */}
          <div className="flex flex-col gap-3 lg:col-span-7 xl:col-span-8">
            <div className="h-[420px] lg:h-[540px]">
              <CityMap
                stations={stations}
                selectedStationId={selectedStation?.id ?? null}
                onSelectStation={(st) => setSelectedStation(st)}
                activeRoute={activeRoute}
                userLocation={userLocation}
                isLocating={isLocating}
                onRequestLocation={requestBrowserLocation}
                durationHours={filters.durationHours}
              />
            </div>

            {activeRoute && (
              <NavigationPanel
                route={activeRoute}
                onCloseRoute={() => setActiveRoute(null)}
              />
            )}
          </div>

          {/* Nearby Stations Sorted by Distance */}
          <div className="flex flex-col gap-2.5 lg:col-span-5 xl:col-span-4">
            <div className="flex items-center justify-between px-1 text-xs">
              <span className="font-semibold text-slate-200">
                Nearby Stations ({stations.length})
              </span>
              <span className="text-slate-400">Sorted by distance</span>
            </div>
            <div className="max-h-[600px] flex-1 overflow-y-auto pr-0.5">
              <StationList
                stations={stations}
                selectedStationId={selectedStation?.id ?? null}
                durationHours={filters.durationHours}
                onSelectStation={(st) => setSelectedStation(st)}
                onNavigateStation={loadRouteForStation}
                onReserveStation={(st) => {
                  setSelectedStation(st);
                  setDrawerStation(st);
                }}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Booking Drawer */}
      <StationDrawer
        station={drawerStation}
        defaultDurationHours={filters.durationHours}
        onClose={() => setDrawerStation(null)}
        onNavigate={(st) => {
          setDrawerStation(null);
          loadRouteForStation(st);
        }}
        onReservationCreated={async (
          reservation,
          updatedStation,
          openPaymentImmediately
        ) => {
          setDrawerStation(null);
          const nextReservations = [
            reservation,
            ...reservations.filter((r) => r.id !== reservation.id),
          ];
          setReservations(nextReservations);
          setSelectedStation(updatedStation);
          await fetchStations(filters, userLocation, nextReservations);

          if (openPaymentImmediately) {
            setCheckoutReservation(reservation);
            setModalTab("checkout");
          } else {
            setModalTab("passes");
          }
          setModalOpen(true);
        }}
      />

      {/* Passes, Checkout & Wallet Modal */}
      <PaymentsAndPassesModal
        isOpen={modalOpen}
        initialTab={modalTab}
        reservations={reservations}
        transactions={transactions}
        walletBalance={walletBalance}
        checkoutReservation={checkoutReservation}
        onClose={() => setModalOpen(false)}
        onOpenCheckoutFor={(res) => setCheckoutReservation(res)}
        onUpdateReservation={async (id, action, extraHours) => {
          const targetRes = reservations.find((r) => r.id === id);
          const res = await fetch(`/api/reservations/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action,
              extraHours,
              reservation: targetRes,
              walletBalance,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            const nextReservations = reservations.map((r) =>
              r.id === id ? data.reservation : r
            );
            setReservations(nextReservations);
            if (typeof data.walletBalance === "number") {
              setWalletBalance(data.walletBalance);
            }
            if (action === "cancel") {
              setTransactions((prev) =>
                prev.map((t) =>
                  t.reservationId === id ? { ...t, status: "refunded" } : t
                )
              );
            }
            await fetchStations(filters, userLocation, nextReservations);
          }
        }}
        onPayReservation={async ({
          reservationId,
          method,
          promoCode,
          cardLast4,
        }: {
          reservationId: string;
          method: PaymentMethod;
          promoCode?: string;
          cardLast4?: string;
        }) => {
          const targetRes =
            reservations.find((r) => r.id === reservationId) ??
            checkoutReservation ??
            undefined;
          const res = await fetch("/api/payments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              reservationId,
              method,
              promoCode,
              cardLast4,
              reservation: targetRes,
              walletBalance,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            return { ok: false, error: data.error ?? "Payment failed" };
          }
          setCheckoutReservation(null);
          if (data.reservation) {
            setReservations((prev) =>
              prev.some((r) => r.id === data.reservation.id)
                ? prev.map((r) =>
                    r.id === data.reservation.id ? data.reservation : r
                  )
                : [data.reservation, ...prev]
            );
          }
          if (data.transaction) {
            setTransactions((prev) => [
              data.transaction,
              ...prev.filter((t) => t.id !== data.transaction.id),
            ]);
          }
          if (typeof data.walletBalance === "number") {
            setWalletBalance(data.walletBalance);
          }
          return { ok: true };
        }}
        onTopUpWallet={async (amount) => {
          const res = await fetch("/api/payments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ topUpAmount: amount, walletBalance }),
          });
          if (res.ok) {
            const data = await res.json();
            setWalletBalance(data.walletBalance);
          }
        }}
      />
    </div>
  );
}
