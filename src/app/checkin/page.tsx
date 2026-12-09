"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2, KeyRound, Loader2, MapPin, QrCode } from "lucide-react";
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
      : "Missing venue gate token. Scan the physical Park QR code at Ndubuisi Kanu Park."
  );
  const [nickname, setNickname] = useState("");
  const [overview, setOverview] = useState<PublicEventOverviewDTO | null>(null);
  const [selectedGuestId, setSelectedGuestId] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const runCheckinRequest = useCallback(async (code: string) => {
    const res = await fetch("/api/guest/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gateCode: code }),
    });

    if (res.status === 401) {
      const pubRes = await fetch("/api/public/event", { cache: "no-store" });
      if (pubRes.ok) {
        setOverview((await pubRes.json()) as PublicEventOverviewDTO);
      }
      setStatus("needs_auth");
      return;
    }

    const json = await res.json();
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
      if (res.status === 401) {
        const pubRes = await fetch("/api/public/event", { cache: "no-store" });
        if (pubRes.ok && active) {
          setOverview((await pubRes.json()) as PublicEventOverviewDTO);
        }
        if (active) setStatus("needs_auth");
        return;
      }
      const json = await res.json();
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
    <div className="min-h-screen bg-[#0E2A1F] text-[#F7F5EE] flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-[420px] rounded-3xl bg-[#F7F5EE] text-[#111827] p-6 space-y-5 shadow-2xl">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#143B2B] font-bold">
          <MapPin className="h-4 w-4" />
          Ndubuisi Kanu Park · Venue Check-In
        </div>

        {status === "checking" && (
          <div className="py-8 text-center space-y-3">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-[#0E2A1F]" />
            <p className="font-display font-bold text-lg">
              Verifying Park QR...
            </p>
          </div>
        )}

        {status === "success" && (
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="space-y-4 text-center py-2"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#BEF264] text-[#091C14]">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-extrabold">
                You&apos;re Officially at the Park!
              </h1>
              {nickname && (
                <p className="text-sm font-semibold text-[#143B2B]">
                  Your picnic alias: {nickname}
                </p>
              )}
              <p className="text-xs text-[#4B5563]">
                Your secret mission is unlocked and you&apos;re eligible for
                team &amp; pair drops.
              </p>
            </div>
            <Link
              href="/"
              className="w-full min-h-13 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-extrabold text-sm flex items-center justify-center"
            >
              Open My Dashboard
            </Link>
          </motion.div>
        )}

        {status === "needs_auth" && (
          <form onSubmit={handleSignInAndCheckin} className="space-y-4">
            <div className="space-y-1">
              <h1 className="font-display text-xl font-extrabold">
                Sign in to complete Park Check-In
              </h1>
              <p className="text-xs text-[#4B5563]">
                Venue QR verified. Pick your name &amp; 4-digit PIN once.
              </p>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="checkin-guest"
                className="text-xs font-semibold text-[#4B5563]"
              >
                Your Name
              </label>
              <select
                id="checkin-guest"
                value={selectedGuestId}
                onChange={(e) => setSelectedGuestId(e.target.value)}
                className="w-full min-h-12 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
              >
                <option value="">Select your name...</option>
                {(overview?.guests ?? []).map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.displayName}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="checkin-pin"
                className="text-xs font-semibold text-[#4B5563]"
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
                className="w-full min-h-12 rounded-2xl bg-white border border-[#EAE5D9] px-4 text-center font-mono text-xl tracking-[0.4em]"
              />
            </div>

            {message && (
              <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-12 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <KeyRound className="h-4 w-4" />
              {submitting ? "Checking In..." : "Verify & Check In"}
            </button>
          </form>
        )}

        {status === "error" && (
          <div className="space-y-4 text-center py-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
              <QrCode className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-xl font-extrabold">
                Park Check-In Blocked
              </h1>
              <p className="text-sm text-[#4B5563]">{message}</p>
            </div>
            <Link
              href="/"
              className="w-full min-h-12 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-sm flex items-center justify-center"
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
        <div className="min-h-screen bg-[#0E2A1F] text-[#F7F5EE] flex items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#BEF264]" />
        </div>
      }
    >
      <VenueCheckinInner />
    </Suspense>
  );
}
