"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  MapPin,
  QrCode,
  Search,
} from "lucide-react";
import type { PublicEventOverviewDTO } from "@/lib/types";

function VenueCheckinInner() {
  const searchParams = useSearchParams();
  const gateCode = searchParams.get("gate")?.trim() ?? "";

  const [status, setStatus] = useState<
    "checking" | "needs_auth" | "success" | "error"
  >(() => (gateCode ? "checking" : "error"));
  const [message, setMessage] = useState(() =>
    gateCode
      ? ""
      : "Missing venue code. Scan the Park QR at Ndubuisi Kanu Park."
  );
  const [nickname, setNickname] = useState("");
  const [overview, setOverview] = useState<PublicEventOverviewDTO | null>(null);
  const [uncheckedGuests, setUncheckedGuests] = useState<
    Array<{ id: string; displayName: string }>
  >([]);
  const [pinFreeAllowed, setPinFreeAllowed] = useState(false);
  const [showPinForm, setShowPinForm] = useState(false);
  const [guestSearch, setGuestSearch] = useState("");
  const [selectedGuestId, setSelectedGuestId] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const filteredUncheckedGuests = useMemo(() => {
    const query = guestSearch.trim().toLowerCase();
    if (!query) return uncheckedGuests;
    return uncheckedGuests.filter((guest) =>
      guest.displayName.toLowerCase().includes(query)
    );
  }, [guestSearch, uncheckedGuests]);

  const runCheckinRequest = useCallback(async (code: string) => {
    const res = await fetch("/api/guest/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gateCode: code }),
    });

    const json = await res.json().catch(() => ({}));
    if (res.status === 401) {
      if (json.pinFreeAllowed) {
        setPinFreeAllowed(true);
        setShowPinForm(false);
        setUncheckedGuests(
          Array.isArray(json.uncheckedGuests) ? json.uncheckedGuests : []
        );
      }
      const pubRes = await fetch("/api/public/event", { cache: "no-store" });
      if (pubRes.ok) {
        setOverview((await pubRes.json()) as PublicEventOverviewDTO);
      }
      setStatus("needs_auth");
      return;
    }

    if (!res.ok) {
      setStatus("error");
      setMessage(json.error ?? "Park check-in failed.");
      return;
    }

    setNickname(json.nickname ?? "");
    setStatus("success");
  }, []);

  useEffect(() => {
    if (!gateCode) return;
    let active = true;
    (async () => {
      const res = await fetch("/api/guest/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gateCode }),
      });
      if (!active) return;
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        if (json.pinFreeAllowed) {
          setPinFreeAllowed(true);
          setShowPinForm(false);
          setUncheckedGuests(
            Array.isArray(json.uncheckedGuests) ? json.uncheckedGuests : []
          );
        }
        const pubRes = await fetch("/api/public/event", { cache: "no-store" });
        if (pubRes.ok && active) {
          setOverview((await pubRes.json()) as PublicEventOverviewDTO);
        }
        if (active) setStatus("needs_auth");
        return;
      }
      if (!active) return;
      if (!res.ok) {
        setStatus("error");
        setMessage(json.error ?? "Park check-in failed.");
        return;
      }
      setNickname(json.nickname ?? "");
      setStatus("success");
    })();
    return () => {
      active = false;
    };
  }, [gateCode]);

  async function handlePinFreeCheckin(guestId: string) {
    setSubmitting(true);
    setMessage("");
    try {
      const res = await fetch("/api/guest/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gateCode, guestId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error ?? "Park check-in failed.");
        return;
      }
      setNickname(json.nickname ?? "");
      setStatus("success");
    } catch {
      setMessage("Network error while checking in.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignInAndCheckin(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGuestId || pinCode.length !== 4) {
      setMessage("Select your name and enter your 4-digit PIN.");
      return;
    }
    setSubmitting(true);
    setMessage("");
    try {
      const authRes = await fetch("/api/guest/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guestId: selectedGuestId, pinCode }),
      });
      const authJson = await authRes.json();
      if (!authRes.ok) {
        setMessage(authJson.error ?? "Invalid PIN.");
        return;
      }
      await runCheckinRequest(gateCode);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-[100dvh] bg-[#F4F5F6] text-[#111827] flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-[400px] rounded-2xl bg-white border border-[#E5E7EB] p-6 space-y-5 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0E2A1F]">
          <MapPin className="h-4 w-4 text-emerald-600" />
          Ndubuisi Kanu Park · Check-In
        </div>

        {status === "checking" && (
          <div className="py-8 text-center space-y-3">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-[#0E2A1F]" />
            <p className="font-display font-bold text-base">
              Checking you in...
            </p>
          </div>
        )}

        {status === "success" && (
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="space-y-4 text-center py-2"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-xl font-bold">
                You&apos;re checked in!
              </h1>
              {nickname && (
                <p className="text-sm font-semibold text-[#0E2A1F]">
                  Your alias: {nickname}
                </p>
              )}
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Your secret mission is unlocked and you&apos;re in the pool for
                teams and games.
              </p>
            </div>
            <Link
              href="/"
              className="w-full h-12 rounded-xl bg-[#0E2A1F] hover:bg-[#163C2D] text-white font-semibold text-sm flex items-center justify-center transition"
            >
              Open Dashboard
            </Link>
          </motion.div>
        )}

        {status === "needs_auth" && pinFreeAllowed && !showPinForm && (
          <div className="space-y-4">
            <div className="space-y-1">
              <h1 className="font-display text-lg font-bold">
                Tap your name to check in
              </h1>
              <p className="text-xs text-[#6B7280]">
                Park QR verified. Choose your name from the guests not yet
                checked in.
              </p>
            </div>

            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" />
              <input
                type="search"
                value={guestSearch}
                onChange={(e) => setGuestSearch(e.target.value)}
                placeholder="Search your name..."
                aria-label="Search unchecked guests"
                className="w-full h-11 rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] pl-10 pr-4 text-sm"
              />
            </div>

            <div className="max-h-[45dvh] overflow-y-auto rounded-xl border border-[#E5E7EB] bg-white divide-y divide-[#F3F4F6]">
              {filteredUncheckedGuests.map((guest) => (
                <button
                  key={guest.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => void handlePinFreeCheckin(guest.id)}
                  className="w-full min-h-12 px-4 py-3 text-left text-sm font-medium hover:bg-[#F9FAFB] disabled:opacity-50"
                >
                  {guest.displayName}
                </button>
              ))}
              {filteredUncheckedGuests.length === 0 && (
                <p className="px-4 py-5 text-center text-xs text-[#6B7280]">
                  {uncheckedGuests.length === 0
                    ? "Everyone is checked in."
                    : "No unchecked guests match that name."}
                </p>
              )}
            </div>

            {message && (
              <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                {message}
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                setShowPinForm(true);
                setMessage("");
              }}
              className="w-full text-xs font-medium text-[#6B7280] hover:text-[#0E2A1F] transition"
            >
              Already checked in? Sign in with PIN
            </button>
          </div>
        )}

        {status === "needs_auth" && (!pinFreeAllowed || showPinForm) && (
          <form onSubmit={handleSignInAndCheckin} className="space-y-4">
            <div className="space-y-1">
              <h1 className="font-display text-lg font-bold">
                Sign in to check in
              </h1>
              <p className="text-xs text-[#6B7280]">
                Park QR verified. Pick your name and enter your 4-digit PIN.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="checkin-guest"
                className="block text-xs font-medium text-[#4B5563]"
              >
                Your Name
              </label>
              <select
                id="checkin-guest"
                value={selectedGuestId}
                onChange={(e) => setSelectedGuestId(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] px-3.5 text-sm"
              >
                <option value="">Select your name...</option>
                {(overview?.guests ?? []).map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.displayName}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="checkin-pin"
                className="block text-xs font-medium text-[#4B5563]"
              >
                4-Digit PIN
              </label>
              <input
                id="checkin-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pinCode}
                onChange={(e) =>
                  setPinCode(e.target.value.replace(/\D/g, "").slice(0, 4))
                }
                placeholder="••••"
                className="w-full h-12 rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] px-4 text-center font-mono text-2xl tracking-[0.5em]"
              />
            </div>

            {message && (
              <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !selectedGuestId || pinCode.length !== 4}
              className="w-full h-12 rounded-xl bg-[#0E2A1F] hover:bg-[#163C2D] text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer transition"
            >
              <KeyRound className="h-4 w-4 text-emerald-300" />
              {submitting ? "Checking in..." : "Sign In & Check In"}
            </button>

            {pinFreeAllowed && (
              <button
                type="button"
                onClick={() => {
                  setShowPinForm(false);
                  setMessage("");
                }}
                className="w-full text-xs font-medium text-[#6B7280] hover:text-[#0E2A1F] transition"
              >
                Back to PIN-free check-in
              </button>
            )}
          </form>
        )}

        {status === "error" && (
          <div className="space-y-4 text-center py-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <QrCode className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-lg font-bold">
                Check-In Unavailable
              </h1>
              <p className="text-xs text-[#6B7280] leading-relaxed">{message}</p>
            </div>
            <Link
              href="/"
              className="w-full h-11 rounded-xl bg-[#0E2A1F] text-white font-semibold text-sm flex items-center justify-center"
            >
              Back to Home
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CheckinPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] bg-[#F4F5F6] text-[#0E2A1F] flex items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
      }
    >
      <VenueCheckinInner />
    </Suspense>
  );
}
