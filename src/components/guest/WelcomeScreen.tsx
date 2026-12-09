"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { KeyRound, Search, Shirt, Users, X } from "lucide-react";
import type { PublicEventOverviewDTO } from "@/lib/types";
import { CountdownCard } from "@/components/guest/CountdownCard";

const MARQUEE_TEXT =
  "DEC 23 · NDUBUISI KANU PARK · IKEJA · NO COMMITTEES · JUST VIBES · ";

export function WelcomeScreen({
  initialOverview,
}: {
  initialOverview: PublicEventOverviewDTO;
}) {
  const router = useRouter();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedGuestId, setSelectedGuestId] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return initialOverview.guests;
    return initialOverview.guests.filter((g) =>
      g.displayName.toLowerCase().includes(q)
    );
  }, [initialOverview.guests, search]);

  const selectedGuest = useMemo(
    () =>
      initialOverview.guests.find((g) => g.id === selectedGuestId) ?? null,
    [initialOverview.guests, selectedGuestId]
  );

  async function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGuestId) {
      setError("Pick your name from the guest list first.");
      return;
    }
    if (!/^\d{4}$/.test(pinCode.trim())) {
      setError("Enter your 4-digit personal PIN.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/guest/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestId: selectedGuestId,
          pinCode: pinCode.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not sign you in.");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("Network glitch — check your signal and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen forest-grain text-[#F4F0E6] flex flex-col">
      {/* Continuous Kinetic Editorial Marquee Strip */}
      <div className="border-b border-[#C8F558]/25 bg-[#071610] py-2 overflow-hidden">
        <div className="animate-editorial-marquee font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#C8F558]">
          <span className="whitespace-nowrap pr-4">{MARQUEE_TEXT.repeat(3)}</span>
          <span className="whitespace-nowrap pr-4" aria-hidden="true">
            {MARQUEE_TEXT.repeat(3)}
          </span>
        </div>
      </div>

      <main className="mx-auto w-full max-w-[440px] flex-1 flex flex-col justify-between px-5 pt-6 pb-9 gap-6">
        <div className="space-y-4">
          {/* Editorial Zine Header Bar */}
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center justify-between border-b border-white/15 pb-3 font-mono text-[10px] uppercase tracking-[0.2em]"
          >
            <span className="text-[#C8F558] font-bold">
              ISSUE 01 // IKEJA PICNIC
            </span>
            <span className="text-[#F4F0E6]/75 tabular-nums">
              {initialOverview.checkedInCount}/{initialOverview.totalGuestsCount}{" "}
              AT PARK
            </span>
          </motion.div>

          {/* Masked Editorial Display Masthead */}
          <div className="space-y-2.5 pt-1">
            <div className="overflow-hidden">
              <motion.h1
                initial={{ y: "105%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-[3.1rem] leading-[0.95] font-extrabold tracking-[-0.03em] text-[#F4F0E6]"
              >
                {initialOverview.event.name}
                <span className="text-[#C8F558]">.</span>
              </motion.h1>
            </div>
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="text-sm text-[#F4F0E6]/80 leading-relaxed max-w-sm"
            >
              {initialOverview.event.tagline}
            </motion.p>
          </div>

          {/* Staggered Countdown */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <CountdownCard targetDate={initialOverview.event.eventDate} />
          </motion.div>

          {/* Dress Code Strip */}
          {initialOverview.event.dressCode && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-xl bg-[#143B2B] border border-[#C8F558]/30 px-4 py-3 flex items-center gap-3"
            >
              <Shirt className="h-4 w-4 text-[#C8F558] shrink-0" />
              <div className="min-w-0">
                <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#C8F558]">
                  FIT VIBE // DRESS CODE
                </p>
                <p className="text-xs font-semibold text-[#F4F0E6] leading-snug mt-0.5">
                  {initialOverview.event.dressCode}
                </p>
              </div>
            </motion.div>
          )}

          {/* Archival Warm Paper Details Pass Card with subtle interactive lift */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.36, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.99 }}
            className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 divide-y divide-[#111827]/12 overflow-hidden"
          >
            <div className="p-4 space-y-1">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#4B5563]">
                DATE &amp; CALL TIME
              </p>
              <p className="font-display text-lg font-extrabold tracking-tight">
                Wednesday, Dec 23, 2026 · 12:00 PM
              </p>
            </div>

            <div className="p-4 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#4B5563]">
                  GROUNDS
                </p>
                <p className="font-display text-base font-extrabold tracking-tight">
                  {initialOverview.event.venueName}
                </p>
                <p className="text-xs text-[#4B5563]">
                  {initialOverview.event.venueAddress}
                </p>
              </div>
              <a
                href={initialOverview.event.venueMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 rounded-xl bg-[#0B2118] text-[#C8F558] px-3.5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider"
              >
                MAP
              </a>
            </div>

            <div className="px-4 py-3 bg-[#E5DFD0]/70 flex items-center justify-between text-xs font-mono">
              <span className="text-[#4B5563] uppercase">NOW</span>
              <span className="font-bold text-[#0B2118] uppercase">
                {initialOverview.activeStage?.title ?? "Before Arrival"}
              </span>
            </div>
          </motion.div>
        </div>

        {/* Primary CTA with weighted spring press */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.44, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-3 pt-1"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setSheetOpen(true)}
            className="w-full min-h-14 rounded-xl bg-[#C8F558] text-[#0B2118] font-display text-lg font-extrabold tracking-tight hover:bg-[#bef264] flex items-center justify-center gap-2 cursor-pointer"
          >
            <KeyRound className="h-5 w-5" />
            Enter with Name &amp; PIN
          </motion.button>
          <p className="text-center text-xs text-[#F4F0E6]/65 leading-relaxed">
            Got a personal WhatsApp link from Ayomide? Tap it directly to skip
            the PIN.
          </p>
        </motion.div>
      </main>

      {/* Weighted Spring Sign-In Bottom Sheet */}
      <AnimatePresence>
        {sheetOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="w-full max-w-[440px] rounded-t-3xl sm:rounded-2xl bg-[#F4F0E6] text-[#111827] p-5 pb-8 max-h-[88vh] flex flex-col gap-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-[#4B5563]">
                    GUEST PASS CHECK
                  </p>
                  <h2 className="font-display text-xl font-extrabold">
                    Who&apos;s checking in?
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  aria-label="Close sign in"
                  className="h-10 w-10 rounded-xl bg-[#E5DFD0] flex items-center justify-center text-[#111827] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {!selectedGuest ? (
                <>
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4B5563]" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search your name..."
                      className="w-full min-h-12 rounded-xl bg-white border border-[#111827]/15 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2118]"
                    />
                  </div>
                  <div className="overflow-y-auto border border-[#111827]/15 rounded-xl bg-white divide-y divide-[#111827]/10 max-h-[54vh]">
                    {filteredGuests.map((guest) => (
                      <button
                        key={guest.id}
                        type="button"
                        onClick={() => {
                          setSelectedGuestId(guest.id);
                          setError("");
                        }}
                        className="w-full min-h-12 px-4 py-3 flex items-center justify-between text-left hover:bg-[#F4F0E6] transition cursor-pointer"
                      >
                        <span className="font-semibold text-sm flex items-center gap-2.5">
                          <Users className="h-4 w-4 text-[#143B2B]" />
                          {guest.displayName}
                        </span>
                        {guest.checkedIn && (
                          <span className="rounded bg-[#C8F558] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0B2118]">
                            AT PARK
                          </span>
                        )}
                      </button>
                    ))}
                    {filteredGuests.length === 0 && (
                      <p className="text-center text-sm text-[#4B5563] py-6">
                        Name not on the list yet? Ping Ayomide to add you.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <form onSubmit={handlePinSubmit} className="space-y-4">
                  <div className="rounded-xl bg-[#0B2118] text-[#F4F0E6] p-4 flex items-center justify-between">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#C8F558]">
                        SELECTED PASS
                      </p>
                      <p className="font-display text-lg font-bold">
                        {selectedGuest.displayName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGuestId("");
                        setPinCode("");
                        setError("");
                      }}
                      className="text-xs font-mono font-bold underline text-[#C8F558] cursor-pointer"
                    >
                      CHANGE
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="guest-pin"
                      className="text-xs font-semibold text-[#4B5563]"
                    >
                      4-Digit Personal PIN
                    </label>
                    <input
                      id="guest-pin"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      autoFocus
                      value={pinCode}
                      onChange={(e) =>
                        setPinCode(e.target.value.replace(/\D/g, "").slice(0, 4))
                      }
                      placeholder="••••"
                      className="w-full min-h-14 rounded-xl bg-white border border-[#111827]/15 px-4 text-center font-mono text-2xl tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-[#0B2118]"
                    />
                  </div>

                  {error && (
                    <p className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || pinCode.length !== 4}
                    className="w-full min-h-13 rounded-xl bg-[#0B2118] text-[#C8F558] font-display text-base font-bold disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? "Verifying..." : "Unlock My Dashboard"}
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
