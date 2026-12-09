"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { TeamWithMembersDTO } from "@/lib/types";

const CONFETTI_PIECES = [
  { x: -75, y: -36, r: -28, color: "#C8F558" },
  { x: -40, y: -56, r: 22, color: "#F4F0E6" },
  { x: 0, y: -62, r: -14, color: "#C8F558" },
  { x: 42, y: -52, r: 30, color: "#143B2B" },
  { x: 76, y: -34, r: -22, color: "#C8F558" },
  { x: -55, y: 28, r: 18, color: "#F4F0E6" },
  { x: 58, y: 26, r: -35, color: "#C8F558" },
];

export function TeamRevealCard({
  myTeam,
  currentGuestId,
  teamRevealKey,
  allTeams,
  onSeeAllTeams,
}: {
  myTeam: TeamWithMembersDTO | undefined;
  currentGuestId: string;
  teamRevealKey: string;
  allTeams: TeamWithMembersDTO[];
  onSeeAllTeams: () => void;
}) {
  const [phase, setPhase] = useState<"idle" | "drumroll" | "burst">("idle");
  const [cycleIndex, setCycleIndex] = useState(0);

  useEffect(() => {
    if (!myTeam || !teamRevealKey) return;
    const storageKey = `fb_seen_team_reveal_${teamRevealKey}`;
    let alreadySeen = false;
    try {
      alreadySeen = localStorage.getItem(storageKey) === "1";
    } catch {
      alreadySeen = true;
    }
    if (alreadySeen) return;

    const startTimer = setTimeout(() => {
      setPhase("drumroll");
    }, 0);

    const ticker = setInterval(() => {
      setCycleIndex((prev) => prev + 1);
    }, 115);

    const revealTimer = setTimeout(() => {
      clearInterval(ticker);
      setPhase("burst");
      try {
        localStorage.setItem(storageKey, "1");
      } catch {
        // Ignore storage errors
      }
    }, 1450);

    const settleTimer = setTimeout(() => {
      setPhase("idle");
    }, 2600);

    return () => {
      clearTimeout(startTimer);
      clearInterval(ticker);
      clearTimeout(revealTimer);
      clearTimeout(settleTimer);
    };
  }, [myTeam, teamRevealKey]);

  if (!myTeam) return null;

  const cyclingTeam =
    allTeams.length > 0 ? allTeams[cycleIndex % allTeams.length] : myTeam;

  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        {phase === "drumroll" ? (
          <motion.div
            key="drumroll"
            initial={{ opacity: 0.7, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl bg-[#0B2118] border-2 border-[#C8F558] p-5 text-[#F4F0E6] space-y-2 text-center"
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C8F558]">
              SORTING THE CHAOS…
            </p>
            <p className="font-display text-2xl font-extrabold tracking-tight">
              {cyclingTeam.name}
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="revealed"
            initial={
              phase === "burst"
                ? { scale: 0.88, opacity: 0 }
                : { scale: 1, opacity: 1 }
            }
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 360, damping: 24 }}
            className="relative rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 p-5 space-y-3 overflow-hidden"
          >
            {phase === "burst" && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                {CONFETTI_PIECES.map((piece, idx) => (
                  <motion.span
                    key={idx}
                    initial={{ x: 0, y: 0, opacity: 1, scale: 0.8, rotate: 0 }}
                    animate={{
                      x: piece.x,
                      y: piece.y,
                      opacity: 0,
                      scale: 1.2,
                      rotate: piece.r,
                    }}
                    transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute h-2.5 w-2.5 rounded-xs"
                    style={{ backgroundColor: piece.color }}
                  />
                ))}
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#4B5563]">
                YOUR SQUAD
              </span>
              <button
                type="button"
                onClick={onSeeAllTeams}
                className="text-xs font-mono font-bold text-[#0B2118] underline cursor-pointer"
              >
                All squads
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className="h-3.5 w-3.5 rounded-xs shrink-0"
                style={{ backgroundColor: myTeam.color }}
              />
              <h3 className="font-display text-2xl font-extrabold tracking-tight">
                {myTeam.name}
              </h3>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {myTeam.members.map((m) => (
                <span
                  key={m.guestId}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold border ${
                    m.guestId === currentGuestId
                      ? "bg-[#0B2118] text-[#C8F558] border-[#0B2118]"
                      : "bg-white text-[#111827] border-[#111827]/10"
                  }`}
                >
                  {m.displayName}
                </span>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
