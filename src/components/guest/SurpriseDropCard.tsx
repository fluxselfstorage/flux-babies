"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Gift } from "lucide-react";
import type { GuestPublicDTO, SurprisePublicDTO } from "@/lib/types";

export function SurpriseDropCard({
  surprise,
  attendees,
}: {
  surprise: SurprisePublicDTO;
  attendees: GuestPublicDTO[];
}) {
  const needsRoulette =
    surprise.targetType !== "all" && surprise.targetGuestNames.length > 0;
  const [spinning, setSpinning] = useState(false);
  const [reelIdx, setReelIdx] = useState(0);

  const poolNames = attendees
    .filter((a) => Boolean(a.checkedInAt))
    .map((a) => a.displayName);
  const candidateNames =
    poolNames.length > 0 ? poolNames : attendees.map((a) => a.displayName);

  useEffect(() => {
    if (!needsRoulette) return;
    const key = `fb_seen_surprise_${surprise.id}`;
    let seen = false;
    try {
      seen = localStorage.getItem(key) === "1";
    } catch {
      seen = true;
    }
    if (seen) return;

    const startTimer = setTimeout(() => {
      setSpinning(true);
    }, 0);

    const ticker = setInterval(() => {
      setReelIdx((i) => i + 1);
    }, 95);

    const stopTimer = setTimeout(() => {
      clearInterval(ticker);
      setSpinning(false);
      try {
        localStorage.setItem(key, "1");
      } catch {
        // Ignore storage error
      }
    }, 1350);

    return () => {
      clearTimeout(startTimer);
      clearInterval(ticker);
      clearTimeout(stopTimer);
    };
  }, [needsRoulette, surprise.id]);

  const slotLabel =
    candidateNames.length > 0
      ? candidateNames[reelIdx % candidateNames.length]
      : "Picking...";

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl bg-emerald-50 text-[#0E2A1F] border border-emerald-200 p-4 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
          <Gift className="h-3.5 w-3.5" />
          Surprise Drop
        </span>
        <span className="rounded-full bg-[#0E2A1F] text-white px-2.5 py-0.5 text-[11px] font-medium capitalize">
          {surprise.category}
        </span>
      </div>

      <h2 className="font-display text-lg font-bold tracking-tight leading-snug">
        {surprise.title}
      </h2>

      <p className="text-xs leading-relaxed text-[#111827]/85">
        {surprise.prompt}
      </p>

      {surprise.targetGuestNames.length > 0 && (
        <div className="rounded-xl bg-[#0E2A1F] text-white px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between gap-2">
          <span className="text-emerald-300">
            {spinning ? "Picking..." : "Spotlight"}
          </span>
          <span className="truncate">
            {spinning
              ? slotLabel
              : `${surprise.targetGuestNames.join(" & ")}${
                  surprise.isForCurrentGuest ? " — That's you!" : ""
                }`}
          </span>
        </div>
      )}
    </motion.div>
  );
}
