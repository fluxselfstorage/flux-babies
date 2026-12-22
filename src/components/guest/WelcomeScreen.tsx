"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { KeyRound, MapPin, Search, Users, X } from "lucide-react";
import type { InvitePreviewDTO, PublicEventOverviewDTO } from "@/lib/types";
import { CountdownCard } from "@/components/guest/CountdownCard";
import { CrackOpenInvite } from "@/components/guest/CrackOpenInvite";

export function WelcomeScreen({
  initialOverview,
}: {
  initialOverview: PublicEventOverviewDTO;
}) {
  const router = useRouter();
  const insideSteps = [
    "RSVP & drop 1 secret fun fact",
    `Add up to ${initialOverview.event.maxSongsPerGuest} secret Spotify songs`,
    "Unlock your mission, teams & games on Dec 23",
  ];
  const [sheetOpen, setSheetOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedGuestId, setSelectedGuestId] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [invitePreview, setInvitePreview] = useState<InvitePreviewDTO | null>(
    null
  );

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
      if (json.invitePreview) {
        setSheetOpen(false);
        setInvitePreview(json.invitePreview);
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("Network error — check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (invitePreview) {
    return (
      <CrackOpenInvite
        preview={invitePreview}
        alreadyAuthenticated
      />
    );
  }

  return (
    <div className="min-h-[100dvh] h-[100dvh] bg-[#F4F5F6] text-[#111827] flex flex-col overflow-y-auto">
      <main className="mx-auto w-full max-w-[430px] flex-1 flex flex-col justify-between px-5 pt-7 pb-6 gap-4">
        {/* Top Brand + Title */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-1"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#0E2A1F]">
              Dec 23 · Ikeja, Lagos
            </span>
            <span className="inline-flex items-center rounded-full bg-white border border-[#E5E7EB] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
              {initialOverview.totalGuestsCount} guests
            </span>
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0E2A1F]">
            {initialOverview.event.name}
          </h1>
          <p className="text-sm text-[#6B7280] leading-snug">
            {initialOverview.event.tagline}
          </p>
        </motion.div>

        {/* Middle Stack: 1 Deep-Green Hero Card + 3-Line Card */}
        <div className="space-y-3.5 my-auto">
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl bg-[#0E2A1F] text-white p-4 space-y-3.5 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-medium text-white/65">
                  Wednesday, Dec 23 · 12:00 PM
                </p>
                <p className="font-display text-base font-bold leading-snug mt-0.5 flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-emerald-400 shrink-0" />
                  {initialOverview.event.venueName}
                </p>
              </div>
              {initialOverview.event.venueMapsUrl && (
                <a
                  href={initialOverview.event.venueMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 rounded-xl bg-white/12 hover:bg-white/20 px-3 py-1.5 text-xs font-semibold text-white transition"
                >
                  Map
                </a>
              )}
            </div>

            <CountdownCard targetDate={initialOverview.event.eventDate} />

            {initialOverview.event.dressCode && (
              <div className="border-t border-white/12 pt-2.5 text-xs text-white/85 leading-snug">
                <span className="font-semibold text-emerald-300">
                  Dress Code:
                </span>{" "}
                {initialOverview.event.dressCode}
              </div>
            )}
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl bg-white border border-[#E5E7EB] p-4 space-y-2.5"
          >
            <p className="text-xs font-semibold text-[#6B7280]">
              What&apos;s inside
            </p>
            <ol className="space-y-2">
              {insideSteps.map((line, idx) => (
                <li
                  key={line}
                  className="flex items-center gap-3 text-sm text-[#111827]"
                >
                  <span className="h-6 w-6 rounded-full bg-[#0E2A1F]/8 text-[#0E2A1F] text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="font-medium leading-snug">{line}</span>
                </li>
              ))}
            </ol>
          </motion.section>
        </div>

        {/* Bottom Primary CTA */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-2.5"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => setSheetOpen(true)}
            className="w-full h-13 rounded-2xl bg-[#0E2A1F] hover:bg-[#163C2D] text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition shadow-sm"
          >
            <KeyRound className="h-4 w-4 text-emerald-300" />
            Enter with Name &amp; PIN
          </motion.button>
          <p className="text-center text-xs text-[#6B7280]">
            Got a personal WhatsApp link? Tap it to jump straight in.
          </p>
        </motion.div>
      </main>

      {/* Native Sign-In Bottom Sheet */}
      <AnimatePresence>
        {sheetOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSheetOpen(false)}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] rounded-t-3xl sm:rounded-2xl bg-white text-[#111827] p-5 pb-8 max-h-[86dvh] flex flex-col gap-4 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#6B7280]">
                    Guest Sign-In
                  </p>
                  <h2 className="font-display text-lg font-bold">
                    {selectedGuest ? "Enter your 4-digit PIN" : "Pick your name"}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  aria-label="Close sign in"
                  className="h-9 w-9 rounded-full bg-[#F4F5F6] hover:bg-[#E5E7EB] flex items-center justify-center text-[#111827] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {!selectedGuest ? (
                <>
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search your name..."
                      className="w-full h-11 rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] pl-10 pr-4 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E2A1F]"
                    />
                  </div>
                  <div className="overflow-y-auto border border-[#E5E7EB] rounded-xl bg-white divide-y divide-[#F3F4F6] max-h-[50dvh]">
                    {filteredGuests.map((guest) => (
                      <button
                        key={guest.id}
                        type="button"
                        onClick={() => {
                          setSelectedGuestId(guest.id);
                          setError("");
                        }}
                        className="w-full min-h-12 px-4 py-3 flex items-center justify-between text-left hover:bg-[#F9FAFB] transition cursor-pointer"
                      >
                        <span className="font-medium text-sm flex items-center gap-2.5 text-[#111827]">
                          <Users className="h-4 w-4 text-[#0E2A1F]/70" />
                          {guest.displayName}
                        </span>
                        {guest.checkedIn && (
                          <span className="rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold">
                            At Park
                          </span>
                        )}
                      </button>
                    ))}
                    {filteredGuests.length === 0 && (
                      <p className="text-center text-sm text-[#6B7280] py-6">
                        Name not on the list yet? Message Ayomide to add you.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <form onSubmit={handlePinSubmit} className="space-y-4">
                  <div className="rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] px-4 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-[#6B7280]">Signing in as</p>
                      <p className="font-display text-base font-bold text-[#111827]">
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
                      className="text-xs font-semibold text-[#0E2A1F] hover:underline cursor-pointer"
                    >
                      Change
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="guest-pin"
                      className="block text-xs font-medium text-[#4B5563]"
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
                      className="w-full h-13 rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] px-4 text-center font-mono text-2xl tracking-[0.5em] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E2A1F]"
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
                    className="w-full h-12 rounded-xl bg-[#0E2A1F] hover:bg-[#163C2D] text-white font-semibold text-sm disabled:opacity-50 cursor-pointer transition"
                  >
                    {submitting ? "Verifying..." : "Continue"}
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
