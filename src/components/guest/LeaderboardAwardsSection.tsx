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
      <div className="rounded-2xl bg-white text-[#111827] border border-[#E5E7EB] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#F3F4F6] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[#0E2A1F]" />
            <span className="text-xs font-semibold text-[#111827]">
              Leaderboard
            </span>
          </div>
          {data.leaderboard.visible && (
            <div className="flex rounded-lg bg-[#F4F5F6] p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setBoardMode("teams")}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition ${
                  boardMode === "teams"
                    ? "bg-[#0E2A1F] text-white"
                    : "text-[#4B5563]"
                }`}
              >
                Teams
              </button>
              <button
                type="button"
                onClick={() => setBoardMode("individuals")}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition ${
                  boardMode === "individuals"
                    ? "bg-[#0E2A1F] text-white"
                    : "text-[#4B5563]"
                }`}
              >
                Solo
              </button>
            </div>
          )}
        </div>

        {!data.leaderboard.visible ? (
          <p className="p-4 text-xs text-[#6B7280]">
            Scores are hidden right now by the host.
          </p>
        ) : boardMode === "teams" ? (
          data.leaderboard.teams.length === 0 ? (
            <p className="p-4 text-xs text-[#6B7280]">
              Team standings show up once teams are revealed.
            </p>
          ) : (
            <div className="divide-y divide-[#F3F4F6]">
              {data.leaderboard.teams.map((t, idx) => (
                <motion.div
                  key={t.teamId}
                  layout
                  className="px-4 py-3 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs font-semibold text-[#9CA3AF]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: t.color }}
                    />
                    <span className="font-semibold text-sm truncate">
                      {t.name}
                    </span>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#0E2A1F] tabular-nums">
                    {t.points} pts
                  </span>
                </motion.div>
              ))}
            </div>
          )
        ) : data.leaderboard.individuals.length === 0 ? (
          <p className="p-4 text-xs text-[#6B7280]">
            No individual points scored yet.
          </p>
        ) : (
          <div className="divide-y divide-[#F3F4F6]">
            {data.leaderboard.individuals.map((p, idx) => (
              <motion.div
                key={p.guestId}
                layout
                className="px-4 py-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs font-semibold text-[#9CA3AF]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="font-medium text-sm truncate">
                    {p.displayName}
                  </span>
                </div>
                <span className="font-mono text-sm font-bold text-[#0E2A1F] tabular-nums">
                  {p.points} pts
                </span>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Awards */}
      <div className="rounded-2xl bg-white text-[#111827] border border-[#E5E7EB] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#F3F4F6] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[#0E2A1F]" />
            <span className="text-xs font-semibold text-[#111827]">
              Picnic Awards
            </span>
          </div>
          {data.event.awardsVotingOpen && (
            <span className="rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold">
              Voting Open
            </span>
          )}
        </div>

        <div className="divide-y divide-[#F3F4F6]">
          {data.awards.map((award) => (
            <div key={award.id} className="p-4 space-y-2.5">
              <div>
                <h4 className="font-semibold text-sm text-[#111827]">
                  {award.title}
                </h4>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  {award.description}
                </p>
              </div>

              {award.isRevealed && award.winnerName && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-[#0E2A1F] px-3.5 py-2.5 flex items-center justify-between font-semibold text-sm">
                  <span>Winner: {award.winnerName}</span>
                  <Trophy className="h-4 w-4 text-emerald-700" />
                </div>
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
                    className="flex-1 h-10 rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] px-3 text-xs font-medium"
                  >
                    <option value="">Vote for someone...</option>
                    {nominees.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.displayName}
                      </option>
                    ))}
                  </select>
                  {award.myNomineeGuestId && (
                    <span className="h-9 w-9 rounded-xl bg-[#0E2A1F] text-white flex items-center justify-center shrink-0">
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
