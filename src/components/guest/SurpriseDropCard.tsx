"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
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
      initial={{ opacity: 0, y: -8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl bg-[#C8F558] text-[#0B2118] border border-[#0B2118]/20 p-5 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]">
          SURPRISE DROP // LIVE
        </span>
        <span className="rounded bg-[#0B2118] text-[#C8F558] px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
          {surprise.category}
        </span>
      </div>

      <h2 className="font-display text-2xl font-extrabold tracking-tight leading-tight">
        {surprise.title}
      </h2>

      <p className="text-sm font-medium leading-relaxed text-[#0B2118]/90">
        {surprise.prompt}
      </p>

      {surprise.targetGuestNames.length > 0 && (
        <div className="rounded-xl bg-[#0B2118] text-[#C8F558] px-3.5 py-2.5 font-mono text-xs font-bold flex items-center justify-between gap-2">
          <span className="uppercase tracking-wider text-[10px] text-[#F4F0E6]/75">
            {spinning ? "ROULETTE" : "SPOTLIGHT"}
          </span>
          <span className="truncate">
            {spinning
              ? slotLabel
              : `${surprise.targetGuestNames.join(" & ")}${
                  surprise.isForCurrentGuest ? " — THAT'S YOU!" : ""
                }`}
          </span>
        </div>
      )}
    </motion.div>
  );
}
