"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Award, Check, Trophy } from "lucide-react";
import type { GuestDashboardDTO } from "@/lib/types";

export function LeaderboardAwardsSection({
  data,
  onRefresh,
}: {
  data: GuestDashboardDTO;
  onRefresh: () => Promise<void>;
}) {
  const [boardMode, setBoardMode] = useState<"teams" | "individuals">("teams");
  const [votingAwardId, setVotingAwardId] = useState<string | null>(null);

  const nominees = data.attendees;

  async function handleAwardVote(awardId: string, nomineeGuestId: string) {
    setVotingAwardId(awardId);
    try {
      const res = await fetch("/api/awards/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ awardId, nomineeGuestId }),
      });
      if (res.ok) await onRefresh();
    } finally {
      setVotingAwardId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Live Leaderboard */}
      <div className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#111827]/12 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[#0B2118]" />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#0B2118]">
              LIVE LEADERBOARD
            </span>
          </div>
          {data.leaderboard.visible && (
            <div className="flex rounded-lg bg-[#E5DFD0] p-0.5 text-[10px] font-mono font-bold">
              <button
                type="button"
                onClick={() => setBoardMode("teams")}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  boardMode === "teams" ? "bg-[#0B2118] text-[#C8F558]" : ""
                }`}
              >
                TEAMS
              </button>
              <button
                type="button"
                onClick={() => setBoardMode("individuals")}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  boardMode === "individuals"
                    ? "bg-[#0B2118] text-[#C8F558]"
                    : ""
                }`}
              >
                SOLO
              </button>
            </div>
          )}
        </div>

        {!data.leaderboard.visible ? (
          <p className="p-4 text-xs text-[#4B5563]">
            Leaderboard is paused for suspense by the organiser!
          </p>
        ) : boardMode === "teams" ? (
          data.leaderboard.teams.length === 0 ? (
            <p className="p-4 text-xs text-[#4B5563]">
              Team rankings appear once teams are revealed.
            </p>
          ) : (
            <div className="divide-y divide-[#111827]/10">
              {data.leaderboard.teams.map((t, idx) => (
                <motion.div
                  key={t.teamId}
                  layout
                  className="px-4 py-3 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs font-bold text-[#4B5563]">
                      0{idx + 1}
                    </span>
                    <span
                      className="h-3 w-3 rounded-xs shrink-0"
                      style={{ backgroundColor: t.color }}
                    />
                    <span className="font-display font-bold text-sm truncate">
                      {t.name}
                    </span>
                  </div>
                  <span className="font-mono text-sm font-extrabold text-[#0B2118] tabular-nums">
                    {t.points} pts
                  </span>
                </motion.div>
              ))}
            </div>
          )
        ) : data.leaderboard.individuals.length === 0 ? (
          <p className="p-4 text-xs text-[#4B5563]">
            No individual points scored yet.
          </p>
        ) : (
          <div className="divide-y divide-[#111827]/10">
            {data.leaderboard.individuals.map((p, idx) => (
              <motion.div
                key={p.guestId}
                layout
                className="px-4 py-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs font-bold text-[#4B5563]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="font-semibold text-sm truncate">
                    {p.displayName}
                  </span>
                </div>
                <span className="font-mono text-sm font-extrabold text-[#0B2118] tabular-nums">
                  {p.points} pts
                </span>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Flux Babies Awards */}
      <div className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#111827]/12 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[#0B2118]" />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#0B2118]">
              FLUX BABIES AWARDS
            </span>
          </div>
          {data.event.awardsVotingOpen && (
            <span className="rounded bg-[#C8F558] text-[#0B2118] px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
              VOTING OPEN
            </span>
          )}
        </div>

        <div className="divide-y divide-[#111827]/12">
          {data.awards.map((award) => (
            <div key={award.id} className="p-4 space-y-2.5">
              <div>
                <h4 className="font-display font-extrabold text-base tracking-tight">
                  {award.title}
                </h4>
                <p className="text-xs text-[#4B5563]">{award.description}</p>
              </div>

              {award.isRevealed && award.winnerName && (
                <motion.div
                  initial={{ scale: 0.94, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="rounded-xl bg-[#C8F558] text-[#0B2118] px-3.5 py-2.5 flex items-center justify-between font-display font-extrabold text-sm"
                >
                  <span>Winner: {award.winnerName}</span>
                  <Trophy className="h-4 w-4" />
                </motion.div>
              )}

              {data.event.awardsVotingOpen && !award.isRevealed && (
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Vote for ${award.title}`}
                    disabled={votingAwardId === award.id}
                    value={award.myNomineeGuestId ?? ""}
                    onChange={(e) => {
                      if (e.target.value) {
                        void handleAwardVote(award.id, e.target.value);
                      }
                    }}
                    className="flex-1 min-h-10 rounded-xl bg-white border border-[#111827]/15 px-3 text-xs font-semibold"
                  >
                    <option value="">Vote for a crew member...</option>
                    {nominees.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.displayName}
                      </option>
                    ))}
                  </select>
                  {award.myNomineeGuestId && (
                    <span className="h-9 w-9 rounded-xl bg-[#0B2118] text-[#C8F558] flex items-center justify-center shrink-0">
                      <Check className="h-4 w-4" />
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
