"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Eye, Lock } from "lucide-react";

const HOLD_MS = 550;

export function SecretMissionCard({
  nickname,
  secretMission,
  missionCompleted,
  missionsUnlocked,
  onToggleComplete,
}: {
  nickname: string;
  secretMission: string;
  missionCompleted: boolean;
  missionsUnlocked: boolean;
  onToggleComplete: () => Promise<void>;
}) {
  const [holding, setHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [desktopPinned, setDesktopPinned] = useState(false);
  const [busy, setBusy] = useState(false);

  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (!missionsUnlocked) {
    return (
      <div className="rounded-2xl bg-[#143B2B] border border-white/15 p-5 text-[#F4F0E6] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8F558] flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" />
            CLASSIFIED FIELD NOTE // SEALED
          </span>
        </div>
        <p className="font-display text-lg font-extrabold tracking-tight">
          Unlocks at Ndubuisi Kanu Park
        </p>
        <p className="text-sm text-[#F4F0E6]/75 leading-relaxed">
          Your undercover mission and picnic alias stay locked until you scan
          the physical Park Gate QR on December 23.
        </p>
      </div>
    );
  }

  function startHold() {
    if (desktopPinned) return;
    setHolding(true);
    startRef.current = performance.now();
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);

    const step = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / HOLD_MS);
      setHoldProgress(pct);
      if (pct >= 1) {
        setIsFlipped(true);
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate(25);
        }
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }

  function endHold() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    setHoldProgress(0);
    if (!desktopPinned) {
      setIsFlipped(false);
    }
  }

  async function handleComplete(e: React.MouseEvent | React.PointerEvent) {
    e.stopPropagation();
    setBusy(true);
    try {
      await onToggleComplete();
    } finally {
      setBusy(false);
    }
  }

  const showFront = !(isFlipped || desktopPinned);
  const ringCircumference = 2 * Math.PI * 18;
  const ringOffset = ringCircumference * (1 - holdProgress);

  return (
    <div className="space-y-2">
      <div
        className="perspective-1000 select-none touch-none"
        onPointerDown={startHold}
        onPointerUp={endHold}
        onPointerLeave={endHold}
        onPointerCancel={endHold}
      >
        <motion.div
          animate={{ rotateY: showFront ? 0 : 180 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="relative preserve-3d min-h-[196px] cursor-pointer"
        >
          {/* FRONT: Sealed Heavy Cardstock */}
          <div className="backface-hidden absolute inset-0 rounded-2xl bg-[#143B2B] border border-[#C8F558]/40 p-5 text-[#F4F0E6] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8F558]">
                CLASSIFIED FIELD NOTE // EYES ONLY
              </span>
              <span className="rounded bg-[#0B2118] px-2 py-0.5 font-mono text-[10px] text-[#F4F0E6]/80">
                {missionCompleted ? "DONE" : "ACTIVE"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 py-2">
              <div className="space-y-1">
                <p className="font-display text-xl font-extrabold tracking-tight">
                  {nickname || "Flux Baby VIP"}
                </p>
                <p className="text-xs font-mono uppercase tracking-wider text-[#F4F0E6]/75">
                  {holding
                    ? "DECLASSIFYING..."
                    : "PRESS & HOLD TO DECLASSIFY"}
                </p>
              </div>

              {/* Radial progress ring */}
              <div className="relative h-12 w-12 shrink-0 flex items-center justify-center">
                <svg className="h-12 w-12 -rotate-90" viewBox="0 0 44 44">
                  <circle
                    cx="22"
                    cy="22"
                    r="18"
                    fill="none"
                    stroke="rgba(244,240,230,0.2)"
                    strokeWidth="3"
                  />
                  <circle
                    cx="22"
                    cy="22"
                    r="18"
                    fill="none"
                    stroke="#C8F558"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <Eye className="h-4 w-4 text-[#C8F558] absolute" />
              </div>
            </div>

            <p className="text-[11px] text-[#F4F0E6]/65 border-t border-white/10 pt-2.5">
              Snaps shut automatically when you lift your finger.
            </p>
          </div>

          {/* BACK: Declassified Mission */}
          <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-2xl bg-[#F4F0E6] border-2 border-[#C8F558] p-5 text-[#111827] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#0B2118] bg-[#C8F558] px-2 py-0.5 rounded">
                DECLASSIFIED // MISSION
              </span>
              <span className="font-mono text-[10px] text-[#4B5563]">
                {nickname}
              </span>
            </div>

            <p className="text-sm font-semibold leading-relaxed text-[#111827] my-2">
              {secretMission}
            </p>

            <button
              type="button"
              disabled={busy}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleComplete}
              className={`min-h-10 w-full rounded-xl px-3 text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer ${
                missionCompleted
                  ? "bg-[#0B2118] text-[#C8F558]"
                  : "bg-[#E5DFD0] text-[#111827]"
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {missionCompleted ? "MISSION ACCOMPLISHED" : "MARK COMPLETE"}
            </button>
          </div>
        </motion.div>
      </div>

      {/* Accessible Desktop / Keyboard Fallback Toggle */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            const next = !desktopPinned;
            setDesktopPinned(next);
            setIsFlipped(next);
          }}
          className="text-[11px] font-mono underline text-[#F4F0E6]/70 hover:text-[#C8F558] cursor-pointer"
        >
          {desktopPinned ? "Lock Field Note" : "Tap to Peek (Keyboard / Desktop)"}
        </button>
      </div>
    </div>
  );
}
