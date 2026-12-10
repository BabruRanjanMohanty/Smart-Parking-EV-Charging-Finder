"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Plus,
  QrCode,
  Receipt,
  Smartphone,
  Trash2,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { formatINR } from "@/lib/pricing";
import { PaymentMethod, PaymentTransaction, Reservation } from "@/types";

interface PaymentsAndPassesModalProps {
  isOpen: boolean;
  initialTab: "passes" | "checkout" | "wallet";
  reservations: Reservation[];
  transactions: PaymentTransaction[];
  walletBalance: number;
  checkoutReservation: Reservation | null;
  onClose: () => void;
  onUpdateReservation: (
    reservationId: string,
    action: "check_in" | "extend" | "cancel" | "complete",
    extraHours?: number
  ) => Promise<void>;
  onPayReservation: (params: {
    reservationId: string;
    method: PaymentMethod;
    promoCode?: string;
    cardLast4?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onTopUpWallet: (amount: number) => Promise<void>;
  onOpenCheckoutFor: (reservation: Reservation) => void;
}

export default function PaymentsAndPassesModal({
  isOpen,
  initialTab,
  reservations,
  transactions,
  walletBalance,
  checkoutReservation,
  onClose,
  onUpdateReservation,
  onPayReservation,
  onTopUpWallet,
  onOpenCheckoutFor,
}: PaymentsAndPassesModalProps) {
  const [tab, setTab] = useState<"passes" | "checkout" | "wallet">(initialTab);
  const [method, setMethod] = useState<PaymentMethod>("upi");
  const [upiId, setUpiId] = useState("driver@okicici");
  const [cardHolder, setCardHolder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [receiptTx, setReceiptTx] = useState<PaymentTransaction | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setPayError(null);
      setReceiptTx(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  function formatCardInput(value: string): string {
    const digits = value.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  }

  function formatExpiryInput(value: string): string {
    const digits = value.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    } 
    return digits;
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!checkoutReservation) return;
    setPayError(null);

    if (method === "upi" && !upiId.includes("@")) {
      setPayError("Please enter a valid UPI ID (e.g. name@okicici).");
      return;
    }

    let cardLast4: string | undefined;
    if (method === "card") {
      const digits = cardNumber.replace(/\D/g, "");
      if (digits.length < 12) {
        setPayError("Please enter a valid 16-digit card number.");
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
        setPayError("Please enter expiry date in MM/YY format.");
        return;
      }
      if (cardCvv.replace(/\D/g, "").length < 3) {
        setPayError("Please enter a valid 3-digit CVV.");
        return;
      }
      cardLast4 = digits.slice(-4);
    }

    setBusyId(checkoutReservation.id);
    const result = await onPayReservation({
      reservationId: checkoutReservation.id,
      method,
      promoCode: promoCode.trim() || undefined,
      cardLast4,
    });
    setBusyId(null);
    if (!result.ok) {
      setPayError(result.error ?? "Payment failed");
    } else {
      setTab("wallet");
    }
  }

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0b1222] shadow-2xl">
        {/* Tabs */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("passes")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === "passes"
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              My Passes ({reservations.length})
            </button>
            {checkoutReservation && (
              <button
                type="button"
                onClick={() => setTab("checkout")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tab === "checkout"
                    ? "bg-cyan-500/20 text-cyan-300"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Pay Now
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab("wallet")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === "wallet"
                  ? "bg-indigo-500/20 text-indigo-300"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Wallet ({formatINR(walletBalance)})
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === "passes" && (
            <div className="space-y-3">
              {reservations.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
                  No reservations yet. Tap any station to book a spot.
                </div>
              ) : (
                reservations.map((res) => (
                  <div
                    key={res.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300">
                            {res.bookingCode}
                          </span>
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                            {res.status.replace("_", " ")}
                          </span>
                          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-200">
                            {res.paymentStatus}
                          </span>
                        </div>
                        <h4 className="mt-1.5 text-sm font-bold text-white">
                          {res.stationName}
                        </h4>
                        <p className="text-xs text-slate-400">
                          Bay {res.bayLabel}{" "}
                          {res.isEV
                            ? `• ${res.connectorType} ${res.powerKw} kW`
                            : "• Standard"}{" "}
                          • {res.licensePlate}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs text-slate-300">
                          <Clock className="h-3.5 w-3.5 text-emerald-400" />
                          {res.arrivalTime} • {res.durationHours}h
                        </p>
                      </div>

                      <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2">
                        <QrCode className="h-9 w-9 text-cyan-300" />
                        <div className="text-right">
                          <div className="text-[10px] text-slate-400">Total</div>
                          <div className="text-base font-bold text-emerald-400">
                            {formatINR(res.pricing.total)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {(res.status === "confirmed" ||
                      res.status === "checked_in") && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
                        {res.paymentStatus === "pending" && (
                          <button
                            type="button"
                            onClick={() => {
                              onOpenCheckoutFor(res);
                              setTab("checkout");
                            }}
                            className="flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                          >
                            <CreditCard className="h-3.5 w-3.5" /> Pay{" "}
                            {formatINR(res.pricing.total)}
                          </button>
                        )}
                        {res.status === "confirmed" && (
                          <button
                            type="button"
                            disabled={busyId === res.id}
                            onClick={async () => {
                              setBusyId(res.id);
                              await onUpdateReservation(res.id, "check_in");
                              setBusyId(null);
                            }}
                            className="flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200"
                          >
                            <Zap className="h-3.5 w-3.5" /> Check-In
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === res.id}
                          onClick={async () => {
                            setBusyId(res.id);
                            await onUpdateReservation(res.id, "extend", 1);
                            setBusyId(null);
                          }}
                          className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200"
                        >
                          <Plus className="h-3.5 w-3.5" /> +1h
                        </button>
                        <button
                          type="button"
                          disabled={busyId === res.id}
                          onClick={async () => {
                            setBusyId(res.id);
                            await onUpdateReservation(res.id, "cancel");
                            setBusyId(null);
                          }}
                          className="ml-auto flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Cancel
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "checkout" && checkoutReservation && (
            <form onSubmit={handleCheckoutSubmit} className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                <div>
                  <div className="text-xs text-cyan-300">
                    Booking {checkoutReservation.bookingCode}
                  </div>
                  <h4 className="text-base font-bold text-white">
                    {checkoutReservation.stationName}
                  </h4>
                  <p className="text-xs text-slate-400">
                    Bay {checkoutReservation.bayLabel} •{" "}
                    {checkoutReservation.durationHours}h
                  </p>
                </div>
                <div className="text-2xl font-bold text-emerald-400">
                  {formatINR(checkoutReservation.pricing.total)}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: "upi", label: "UPI (GPay / PhonePe)", icon: Smartphone },
                    { id: "card", label: "Debit / Credit Card", icon: CreditCard },
                    {
                      id: "wallet",
                      label: `Wallet (${formatINR(walletBalance)})`,
                      icon: Wallet,
                    },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMethod(m.id)}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center text-xs font-semibold transition ${
                        method === m.id
                          ? "border-cyan-400 bg-cyan-950/40 text-cyan-200"
                          : "border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {method === "upi" && (
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    UPI ID
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="driver@okicici"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              )}

              {method === "card" && (
                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-600 focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Card Number
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={cardNumber}
                      onChange={(e) =>
                        setCardNumber(formatCardInput(e.target.value))
                      }
                      placeholder="4532 8910 2345 6789"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder-slate-600 focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-400">
                        Expiry (MM/YY)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cardExpiry}
                        onChange={(e) =>
                          setCardExpiry(formatExpiryInput(e.target.value))
                        }
                        placeholder="08/29"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder-slate-600 focus:border-cyan-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-400">
                        CVV
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) =>
                          setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))
                        }
                        placeholder="•••"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder-slate-600 focus:border-cyan-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Promo Code (EVFREE20 / PARK50)
                </label>
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs uppercase text-white focus:outline-none"
                />
              </div>

              {payError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">
                  {payError}
                </div>
              )}

              <button
                type="submit"
                disabled={busyId === checkoutReservation.id}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {busyId === checkoutReservation.id
                  ? "Processing..."
                  : `Pay ${formatINR(checkoutReservation.pricing.total)}`}
              </button>
            </form>
          )}

          {tab === "wallet" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/70 to-slate-900 p-4">
                <div>
                  <div className="text-xs text-indigo-300">Wallet Balance</div>
                  <div className="mt-1 text-3xl font-bold text-white">
                    {formatINR(walletBalance)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {[250, 500, 1000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => onTopUpWallet(amt)}
                      className="rounded-xl border border-indigo-400/40 bg-indigo-500/20 px-3 py-2 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/35"
                    >
                      +₹{amt}
                    </button>
                  ))}
                </div>
              </div>

              {receiptTx && (
                <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/25 p-4 text-xs">
                  <div className="flex items-center justify-between font-bold text-emerald-300">
                    <span>Receipt • {receiptTx.id}</span>
                    <button
                      type="button"
                      onClick={() => setReceiptTx(null)}
                      className="text-slate-400 hover:text-white"
                    >
                      Close
                    </button>
                  </div>
                  <div className="mt-2 text-slate-300">
                    {receiptTx.stationName} • {receiptTx.bookingCode} •{" "}
                    {formatINR(receiptTx.amount)} ({receiptTx.method.toUpperCase()})
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">
                        {tx.stationName}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {tx.id} • {tx.bookingCode} • {tx.method.toUpperCase()}
                        {tx.cardLast4 ? ` (•••• ${tx.cardLast4})` : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`font-bold ${
                          tx.status === "refunded"
                            ? "text-amber-400 line-through"
                            : "text-emerald-400"
                        }`}
                      >
                        {formatINR(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setReceiptTx(tx)}
                        title="View receipt"
                        className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:border-cyan-500"
                      >
                        <Receipt className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
