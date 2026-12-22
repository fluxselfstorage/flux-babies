"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Eye, Lock } from "lucide-react";

const HOLD_MS = 500;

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
  const [pinned, setPinned] = useState(false);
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
      <div className="rounded-2xl bg-white border border-[#E5E7EB] p-4 space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-xl bg-[#F4F5F6] text-[#4B5563] flex items-center justify-center shrink-0">
            <Lock className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#111827]">
              Secret Mission
            </p>
            <p className="text-xs text-[#6B7280]">Unlocks on Dec 23 at the park</p>
          </div>
        </div>
        <p className="text-xs text-[#6B7280] leading-relaxed">
          Scan the park entrance QR when you arrive at Ndubuisi Kanu Park to
          unlock your private picnic mission and alias.
        </p>
      </div>
    );
  }

  function startHold() {
    if (pinned) return;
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
          navigator.vibrate(20);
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
    if (!pinned) {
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

  const showFront = !(isFlipped || pinned);
  const ringCircumference = 2 * Math.PI * 18;
  const ringOffset = ringCircumference * (1 - holdProgress);

  return (
    <div className="space-y-2">
      <div
        className="perspective-1000 select-none touch-pan-y"
        onPointerDown={startHold}
        onPointerUp={endHold}
        onPointerLeave={endHold}
        onPointerCancel={endHold}
      >
        <motion.div
          animate={{ rotateY: showFront ? 0 : 180 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="relative preserve-3d min-h-[188px] cursor-pointer"
        >
          {/* FRONT */}
          <div
            className={`backface-hidden absolute inset-0 rounded-2xl bg-[#0E2A1F] p-5 text-white flex flex-col justify-between ${
              showFront ? "" : "pointer-events-none"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-emerald-300">
                Secret Mission
              </span>
              <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-medium text-white/90">
                {missionCompleted ? "Completed" : "Active"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 py-2">
              <div className="space-y-1">
                <p className="font-display text-lg font-bold tracking-tight">
                  {nickname || "Your Alias"}
                </p>
                <p className="text-xs text-white/70">
                  {holding ? "Revealing..." : "Press and hold to reveal"}
                </p>
              </div>

              <div className="relative h-12 w-12 shrink-0 flex items-center justify-center">
                <svg className="h-12 w-12 -rotate-90" viewBox="0 0 44 44">
                  <circle
                    cx="22"
                    cy="22"
                    r="18"
                    fill="none"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="3"
                  />
                  <circle
                    cx="22"
                    cy="22"
                    r="18"
                    fill="none"
                    stroke="#34D399"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <Eye className="h-4 w-4 text-emerald-300 absolute" />
              </div>
            </div>

            <p className="text-[11px] text-white/55 border-t border-white/10 pt-2.5">
              Hides automatically when you lift your finger.
            </p>
          </div>

          {/* BACK */}
          <div
            className={`backface-hidden rotate-y-180 absolute inset-0 rounded-2xl bg-white border border-[#0E2A1F]/20 p-5 text-[#111827] flex flex-col justify-between shadow-sm ${
              showFront ? "pointer-events-none" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold">
                Your Mission
              </span>
              {nickname && (
                <span className="text-xs text-[#6B7280] font-medium">
                  {nickname}
                </span>
              )}
            </div>

            <p className="text-sm font-medium leading-relaxed text-[#111827] my-2">
              {secretMission || "No mission assigned yet."}
            </p>

            <button
              type="button"
              disabled={busy}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleComplete}
              className={`h-10 w-full rounded-xl px-3 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                missionCompleted
                  ? "bg-emerald-600 text-white"
                  : "bg-[#F4F5F6] hover:bg-[#E5E7EB] text-[#111827]"
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {missionCompleted ? "Mission Completed" : "Mark as Done"}
            </button>
          </div>
        </motion.div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            const next = !pinned;
            setPinned(next);
            setIsFlipped(next);
          }}
          className="rounded-full bg-[#F7F5F0] border border-[#E7E3DA] px-3 py-1.5 text-xs font-semibold text-[#0E2A1F] hover:bg-[#EDE9DF] cursor-pointer transition"
        >
          {pinned ? "Hide mission" : "Tap to flip & mark done"}
        </button>
      </div>
    </div>
  );
}
