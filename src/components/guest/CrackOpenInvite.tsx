"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "framer-motion";
import { ArrowRight, Calendar, Loader2, Shirt } from "lucide-react";
import type { InvitePreviewDTO } from "@/lib/types";

type InvitePhase = "sealed" | "cracking" | "revealed";

const SPARK_PARTICLES: ReadonlyArray<{
  id: number;
  dx: number;
  dy: number;
  size: number;
  color: string;
  delay: number;
}> = [
  { id: 1, dx: -138, dy: -62, size: 7, color: "#D6C292", delay: 0.01 },
  { id: 2, dx: -102, dy: -94, size: 5, color: "#7FB392", delay: 0.04 },
  { id: 3, dx: -58, dy: -74, size: 6, color: "#E7D8B1", delay: 0.02 },
  { id: 4, dx: -18, dy: -98, size: 5, color: "#0E2A1F", delay: 0.05 },
  { id: 5, dx: 24, dy: -88, size: 7, color: "#D6C292", delay: 0.01 },
  { id: 6, dx: 76, dy: -76, size: 6, color: "#7FB392", delay: 0.03 },
  { id: 7, dx: 132, dy: -54, size: 5, color: "#E7D8B1", delay: 0.04 },
  { id: 8, dx: -144, dy: 52, size: 6, color: "#7FB392", delay: 0.02 },
  { id: 9, dx: -92, dy: 86, size: 7, color: "#D6C292", delay: 0.05 },
  { id: 10, dx: -40, dy: 72, size: 5, color: "#0E2A1F", delay: 0.01 },
  { id: 11, dx: 18, dy: 96, size: 6, color: "#E7D8B1", delay: 0.03 },
  { id: 12, dx: 64, dy: 78, size: 7, color: "#D6C292", delay: 0.02 },
  { id: 13, dx: 116, dy: 84, size: 5, color: "#7FB392", delay: 0.04 },
  { id: 14, dx: 148, dy: 44, size: 6, color: "#D6C292", delay: 0.03 },
];

const CARDSTOCK_GRAIN_BG =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.045'/%3E%3C/svg%3E\")";

export function CrackOpenInvite({
  preview,
  alreadyAuthenticated = false,
}: {
  preview: InvitePreviewDTO;
  alreadyAuthenticated?: boolean;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<InvitePhase>("sealed");
  const [confirmedRead, setConfirmedRead] = useState(false);
  const [entering, setEntering] = useState(false);
  const [authError, setAuthError] = useState("");

  const trackRef = useRef<HTMLDivElement | null>(null);
  const [maxDrag, setMaxDrag] = useState(212);
  const crackingRef = useRef(false);
  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dragX = useMotionValue(0);
  const progress = useTransform(dragX, [0, Math.max(1, maxDrag)], [0, 1], {
    clamp: true,
  });
  const topPullY = useTransform(progress, [0, 1], [0, -7]);
  const topPullRotate = useTransform(progress, [0, 1], [0, -1.6]);
  const bottomPullY = useTransform(progress, [0, 1], [0, 7]);
  const bottomPullRotate = useTransform(progress, [0, 1], [0, 1.6]);
  const hintOpacity = useTransform(progress, [0, 0.45], [0.95, 0.15]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const updateBounds = () => {
      const width = el.getBoundingClientRect().width;
      if (width > 80) {
        setMaxDrag(Math.max(120, Math.round(width - 52)));
      }
    };

    updateBounds();
    const ro = new ResizeObserver(updateBounds);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
    };
  }, []);

  function triggerCrackOpen() {
    if (crackingRef.current) return;
    crackingRef.current = true;
    try {
      navigator.vibrate?.([18, 28, 42]);
    } catch {
      // Ignore vibration API restrictions
    }
    animate(dragX, maxDrag, { duration: 0.14, ease: [0.22, 1, 0.36, 1] });
    setPhase("cracking");
    revealTimerRef.current = setTimeout(() => {
      setPhase("revealed");
    }, 190);
  }

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (crackingRef.current) return;
    const ratio = dragX.get() / Math.max(1, maxDrag);
    if (ratio >= 0.58 || (info.velocity.x > 450 && ratio >= 0.25)) {
      triggerCrackOpen();
      return;
    }
    animate(dragX, 0, { type: "spring", stiffness: 420, damping: 32 });
  }

  async function handleEnterPass() {
    if (entering) return;
    setAuthError("");
    setEntering(true);
    if (alreadyAuthenticated) {
      router.replace("/");
      router.refresh();
      return;
    }
    try {
      const res = await fetch("/api/guest/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: preview.inviteCode }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setAuthError(
          json.error ?? "Could not open your pass right now. Please try again."
        );
        setEntering(false);
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setAuthError("Network hiccup — check your signal and tap retry.");
      setEntering(false);
    }
  }

  const passNumStr = String(preview.passNumber).padStart(2, "0");
  const totalGuestsStr = String(
    Math.max(preview.totalGuests, preview.passNumber)
  ).padStart(2, "0");
  const passLabel = `PASS ${passNumStr} / ${totalGuestsStr}`;
  const isEventDay = preview.activeStageKey !== "before_arrival";

  return (
    <div
      className="relative h-[100dvh] w-full overflow-hidden bg-[#F8F6F1] text-[#0E2A1F] flex flex-col items-center justify-center px-4 select-none"
      style={{ backgroundImage: CARDSTOCK_GRAIN_BG }}
    >
      {/* Revealed Inside Personal Card (emerges cleanly behind parting ticket halves) */}
      {phase === "revealed" && (
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          className="relative z-10 w-full max-w-[376px] rounded-[24px] bg-white border border-[#E8E4DA] shadow-[0_20px_44px_-22px_rgba(14,42,31,0.22)] overflow-hidden"
        >
          {/* Slim deep-forest top accent bar */}
          <div className="h-1.5 w-full bg-[#0E2A1F]" />

          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-medium tracking-[0.16em] uppercase text-[#6B7280]">
                {preview.eventName} · Dec 23
              </span>
              <span className="font-mono text-[10px] font-semibold tracking-wider text-[#0E2A1F] bg-[#F8F6F1] border border-[#E8E4DA] rounded-full px-2.5 py-0.5">
                {passLabel}
              </span>
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-[1.85rem] leading-[1.08] font-extrabold tracking-tight text-[#0E2A1F]">
                You&apos;re in, {preview.firstName}.
              </h1>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F5F6] border border-[#E5E7EB] px-3 py-1 text-xs font-medium text-[#0E2A1F]">
                <Calendar className="h-3.5 w-3.5 text-[#0E2A1F]/70 shrink-0" />
                <span>Wed, Dec 23 · 12:00 PM · {preview.venueName}</span>
              </div>
            </div>

            {isEventDay ? (
              <div className="rounded-2xl bg-[#F8F6F1] border border-[#E8E4DA] p-3.5 space-y-1.5">
                <p className="text-xs font-bold text-[#0E2A1F]">
                  Event-Day Pass
                </p>
                <p className="text-[13px] leading-snug text-[#111827]">
                  Today&apos;s the day — head to Ndubuisi Kanu Park and scan the
                  Gate QR to unlock your secret mission, squad &amp; live games.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#F8F6F1] border border-[#E8E4DA] p-3.5 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <span className="h-5 w-5 rounded-full bg-[#0E2A1F] text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <p className="text-[13px] leading-snug text-[#111827]">
                    <span className="font-bold text-[#0E2A1F]">
                      RSVP &amp; Secret Fact:
                    </span>{" "}
                    Confirm you&apos;re in and drop 1 secret fact for{" "}
                    <em>Who Said It?</em>.
                  </p>
                </div>
                <div className="h-px bg-[#E8E4DA]" />
                <div className="flex items-start gap-2.5">
                  <span className="h-5 w-5 rounded-full bg-[#0E2A1F] text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <p className="text-[13px] leading-snug text-[#111827]">
                    <span className="font-bold text-[#0E2A1F]">
                      Pay Token:
                    </span>{" "}
                    Copy Ayomide&apos;s OPay account and send your receipt on
                    WhatsApp.
                  </p>
                </div>
                <div className="h-px bg-[#E8E4DA]" />
                <div className="flex items-start gap-2.5">
                  <span className="h-5 w-5 rounded-full bg-[#D6C292] text-[#0E2A1F] font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <p className="text-[13px] leading-snug text-[#111827]">
                    <span className="font-bold text-[#0E2A1F]">
                      Playlist:
                    </span>{" "}
                    Add up to {preview.maxSongsPerGuest} songs (nobody knows
                    who picked what).
                  </p>
                </div>
              </div>
            )}

            {preview.dressCode && (
              <div className="flex items-start gap-2 text-xs text-[#4B5563] px-1">
                <Shirt className="h-3.5 w-3.5 text-[#0E2A1F] shrink-0 mt-0.5" />
                <p className="leading-snug">
                  <span className="font-semibold text-[#0E2A1F]">
                    Dress Code:
                  </span>{" "}
                  {preview.dressCode}
                </p>
              </div>
            )}

            {authError && (
              <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                {authError}
              </p>
            )}

            <button
              type="button"
              disabled={entering}
              onClick={() => {
                if (!isEventDay && !confirmedRead) {
                  try {
                    navigator.vibrate?.(15);
                  } catch {
                    // Ignore vibration errors
                  }
                  setConfirmedRead(true);
                  return;
                }
                void handleEnterPass();
              }}
              className={`w-full h-12 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition disabled:opacity-65 cursor-pointer ${
                confirmedRead
                  ? "bg-emerald-700 text-white hover:bg-emerald-800"
                  : "bg-[#0E2A1F] text-white hover:bg-[#163C2D]"
              }`}
            >
              {entering ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Opening your pass...
                </>
              ) : confirmedRead && !isEventDay ? (
                <>
                  <span>Are you sure you read it?</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              ) : (
                <>
                  <span>Enter My Pass</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </motion.div>
      )}

      {/* Lightweight 14-Dot Warm-Gold & Sage Spark Burst from the Tear Seam */}
      {phase !== "sealed" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
        >
          {SPARK_PARTICLES.map((p) => (
            <motion.span
              key={p.id}
              initial={{ x: 0, y: 0, scale: 0.4, opacity: 0 }}
              animate={{
                x: p.dx,
                y: p.dy,
                scale: [0.4, 1.1, 0],
                opacity: [0, 1, 1, 0],
              }}
              transition={{
                duration: 0.62,
                delay: p.delay,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
              }}
              className="absolute rounded-full"
            />
          ))}
        </div>
      )}

      {/* Sealed Two-Piece VIP Pass (cleaves apart cleanly on tear/tap) */}
      {phase !== "revealed" && (
        <div className="relative z-20 w-full max-w-[376px] drop-shadow-[0_24px_48px_-20px_rgba(14,42,31,0.45)]">
          {/* TOP HALF */}
          <motion.div
            animate={
              phase === "cracking"
                ? { y: -155, rotate: -5, opacity: 0 }
                : { y: 0, rotate: 0, opacity: 1 }
            }
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              style={
                phase === "sealed"
                  ? { y: topPullY, rotate: topPullRotate, backgroundImage: CARDSTOCK_GRAIN_BG }
                  : { backgroundImage: CARDSTOCK_GRAIN_BG }
              }
              className="relative bg-[#0E2A1F] text-white rounded-t-[24px] border-t border-x border-[#D6C292]/25 px-5 pt-5 pb-6 overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2 pb-5 border-b border-[#D6C292]/15 font-mono text-[10px] tracking-[0.18em] uppercase text-[#D6C292]">
                <span>WED DEC 23 · IKEJA</span>
                <span>{passLabel}</span>
              </div>

              <div className="pt-6 pb-2 space-y-2">
                <p className="font-mono text-[10px] font-medium tracking-[0.22em] uppercase text-[#D6C292]">
                  PERSONAL INVITE FOR
                </p>
                <h1 className="font-display text-[2.2rem] leading-[1.04] font-extrabold tracking-tight text-white break-words">
                  {preview.displayName}
                </h1>
                <p className="text-xs font-medium text-white/70 pt-0.5">
                  {preview.eventName} Picnic · {preview.venueName}
                </p>
              </div>
            </motion.div>
          </motion.div>

          {/* CENTER PERFORATED TEAR SEAM + DRAGGABLE PULL TAB */}
          <motion.div
            animate={
              phase === "cracking"
                ? { opacity: 0, scaleY: 0.85 }
                : { opacity: 1, scaleY: 1 }
            }
            transition={{ duration: 0.2 }}
            className="relative bg-[#0E2A1F] border-x border-[#D6C292]/25 px-5 py-3"
          >
            {/* Ticket Left & Right Notches */}
            <span
              aria-hidden="true"
              className="absolute -left-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-[#F8F6F1] border-r border-[#D6C292]/25 z-20"
            />
            <span
              aria-hidden="true"
              className="absolute -right-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-[#F8F6F1] border-l border-[#D6C292]/25 z-20"
            />

            {/* Dashed Perforation Hairline + Live Slice Progress */}
            <div className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-[#D6C292]/30" />
            <motion.div
              style={{ scaleX: progress, originX: 0 }}
              className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 h-[2px] bg-gradient-to-r from-[#D6C292] via-[#E7D8B1] to-[#7FB392]"
            />

            {/* Draggable Pull-Tab Track */}
            <div
              ref={trackRef}
              aria-label="Slide to tear open invite"
              className="relative z-10 h-11 rounded-full bg-[#091D15] border border-[#D6C292]/30 flex items-center px-1.5"
            >
              <motion.span
                style={{ opacity: hintOpacity }}
                className="pointer-events-none absolute inset-0 flex items-center justify-center pl-8 font-mono text-[11px] font-medium tracking-wider text-[#D6C292]"
              >
                Slide to tear open →
              </motion.span>

              <motion.div
                drag="x"
                dragConstraints={{ left: 0, right: maxDrag }}
                dragElastic={0.04}
                dragMomentum={false}
                onDragEnd={handleDragEnd}
                style={{ x: dragX }}
                whileTap={{ scale: 0.96 }}
                className="h-8 w-11 rounded-full bg-[#D6C292] text-[#0E2A1F] flex items-center justify-center shadow-sm touch-none cursor-grab active:cursor-grabbing"
              >
                <ArrowRight className="h-4 w-4 stroke-[2.5]" />
              </motion.div>
            </div>
          </motion.div>

          {/* BOTTOM HALF */}
          <motion.div
            animate={
              phase === "cracking"
                ? { y: 155, rotate: 5, opacity: 0 }
                : { y: 0, rotate: 0, opacity: 1 }
            }
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              style={
                phase === "sealed"
                  ? {
                      y: bottomPullY,
                      rotate: bottomPullRotate,
                      backgroundImage: CARDSTOCK_GRAIN_BG,
                    }
                  : { backgroundImage: CARDSTOCK_GRAIN_BG }
              }
              className="relative bg-[#0E2A1F] text-white rounded-b-[24px] border-b border-x border-[#D6C292]/25 px-5 pt-4 pb-5 flex items-center justify-between gap-3 overflow-hidden"
            >
              <div className="space-y-1 min-w-0">
                <p className="font-mono text-[11px] font-medium tracking-[0.14em] uppercase text-[#D6C292]">
                  12:00 PM
                </p>
                <p className="text-xs text-white/75 truncate">
                  Casual Outdoor Fit
                </p>
              </div>

              <div className="shrink-0 h-11 w-11 rounded-full border border-[#D6C292]/40 bg-[#091D15]/70 flex items-center justify-center font-mono text-[10px] font-semibold tracking-wider text-[#D6C292]">
                FB·26
              </div>
            </motion.div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
