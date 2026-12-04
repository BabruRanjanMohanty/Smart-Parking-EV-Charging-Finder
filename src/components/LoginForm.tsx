"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Car,
  Lock,
  Mail,
  ShieldCheck,
  User,
  Zap,
} from "lucide-react";
import { UserRole } from "@/types";

interface LoginFormProps {
  initialRole: UserRole;
}

export default function LoginForm({ initialRole }: LoginFormProps) {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState(
    initialRole === "admin" ? "admin@voltpark.in" : "driver@voltpark.in"
  );
  const [password, setPassword] = useState(
    initialRole === "admin" ? "admin123" : "user123"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function switchRole(nextRole: UserRole) {
    setRole(nextRole);
    setError(null);
    if (nextRole === "admin") {
      setEmail("admin@voltpark.in");
      setPassword("admin123");
      setName("");
    } else {
      setEmail("driver@voltpark.in");
      setPassword("user123");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, email, password, name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Login failed");
        return;
      }

      if (data.session?.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/");
      }
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#070b14] px-4 py-10 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl backdrop-blur-md">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950">
              <Zap className="h-5 w-5 fill-slate-950" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white">VoltPark Sign In</h1>
              <p className="text-[11px] text-slate-400">
                Smart Parking & EV Charging
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-300 hover:border-cyan-500/50 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Map
          </Link>
        </div>

        {/* Role Selector */}
        <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => switchRole("user")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              role === "user"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Car className="h-3.5 w-3.5" /> User / Driver
          </button>
          <button
            type="button"
            onClick={() => switchRole("admin")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              role === "admin"
                ? "bg-cyan-500 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Admin Operator
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {role === "user" && (
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Full Name (Optional)
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs text-slate-400">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Demo Credentials Helper */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-[11px] text-slate-400">
            <div className="font-semibold text-slate-300">
              Demo {role === "admin" ? "Admin" : "User"} Credentials:
            </div>
            <div className="mt-0.5 font-mono text-cyan-300">
              {role === "admin"
                ? "admin@voltpark.in / admin123"
                : "driver@voltpark.in / user123 (or any email + 4+ char password)"}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full rounded-xl py-2.5 text-sm font-bold text-slate-950 transition disabled:opacity-50 ${
              role === "admin"
                ? "bg-cyan-500 hover:bg-cyan-400"
                : "bg-emerald-500 hover:bg-emerald-400"
            }`}
          >
            {loading
              ? "Signing in..."
              : role === "admin"
              ? "Sign In to Admin Portal"
              : "Sign In as Driver"}
          </button>
        </form>
      </div>
    </div>
  );
}
