"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { TeamWithMembersDTO } from "@/lib/types";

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
  const [phase, setPhase] = useState<"idle" | "drumroll">("idle");
  const [cycleIndex, setCycleIndex] = useState(0);
  const myTeamId = myTeam?.id;

  useEffect(() => {
    if (!myTeamId || !teamRevealKey) return;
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
      setPhase("idle");
      try {
        localStorage.setItem(storageKey, "1");
      } catch {
        // Ignore storage errors
      }
    }, 1500);

    return () => {
      clearTimeout(startTimer);
      clearInterval(ticker);
      clearTimeout(revealTimer);
    };
  }, [myTeamId, teamRevealKey]);

  if (!myTeam) return null;

  const cyclingTeam =
    allTeams.length > 0 ? allTeams[cycleIndex % allTeams.length] : myTeam;

  return (
    <AnimatePresence mode="wait">
      {phase === "drumroll" ? (
        <motion.div
          key="drumroll"
          initial={{ opacity: 0.7, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          className="rounded-2xl bg-[#0E2A1F] p-5 text-white space-y-1.5 text-center"
        >
          <p className="text-xs font-medium text-emerald-300">
            Assigning teams...
          </p>
          <p className="font-display text-xl font-bold tracking-tight">
            {cyclingTeam.name}
          </p>
        </motion.div>
      ) : (
        <motion.div
          key="revealed"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-white text-[#111827] border border-[#E5E7EB] p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#6B7280]">
              Your Team
            </span>
            <button
              type="button"
              onClick={onSeeAllTeams}
              className="text-xs font-semibold text-[#0E2A1F] hover:underline cursor-pointer"
            >
              See all teams
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className="h-3 w-3 rounded-full shrink-0"
              style={{ backgroundColor: myTeam.color }}
            />
            <h3 className="font-display text-lg font-bold tracking-tight">
              {myTeam.name}
            </h3>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {myTeam.members.map((m) => (
              <span
                key={m.guestId}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium border ${
                  m.guestId === currentGuestId
                    ? "bg-[#0E2A1F] text-white border-[#0E2A1F]"
                    : "bg-[#F4F5F6] text-[#111827] border-[#E5E7EB]"
                }`}
              >
                {m.displayName}
              </span>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
