"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BarChart3, Check, Lock } from "lucide-react";
import type { PollPublicDTO } from "@/lib/types";

export function LivePollCard({
  poll,
  onRefresh,
}: {
  poll: PollPublicDTO;
  onRefresh: () => Promise<void>;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function handleVote(optionId: string) {
    if (poll.status !== "open" || poll.myOptionId) return;
    setBusyId(optionId);
    setError("");
    try {
      const res = await fetch("/api/polls/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pollId: poll.id, optionId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not record vote.");
        return;
      }
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 p-5 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded bg-[#0B2118] text-[#C8F558] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider">
          <BarChart3 className="h-3 w-3" />
          {poll.status === "open" ? "LIVE POLL // VOTE ONCE" : "POLL CLOSED"}
        </span>
        <span className="font-mono text-[11px] text-[#4B5563]">
          {poll.totalVotes} vote{poll.totalVotes === 1 ? "" : "s"}
        </span>
      </div>

      <h3 className="font-display text-lg font-extrabold tracking-tight leading-snug">
        {poll.question}
      </h3>

      <div className="space-y-2">
        {poll.options.map((opt) => {
          const isMine = poll.myOptionId === opt.id;
          const pct =
            poll.resultsVisible && poll.totalVotes > 0
              ? Math.round(((opt.voteCount ?? 0) / poll.totalVotes) * 100)
              : 0;
          const canVote = poll.status === "open" && !poll.myOptionId;

          return (
            <button
              key={opt.id}
              type="button"
              disabled={!canVote || busyId !== null}
              onClick={() => void handleVote(opt.id)}
              className={`relative w-full min-h-12 rounded-xl border text-left overflow-hidden transition ${
                isMine
                  ? "border-[#0B2118] bg-white ring-1 ring-[#0B2118]"
                  : "border-[#111827]/15 bg-white"
              } ${canVote ? "cursor-pointer hover:border-[#0B2118]" : "cursor-default"}`}
            >
              {poll.resultsVisible && (
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className={`absolute inset-y-0 left-0 ${
                    isMine ? "bg-[#C8F558]/55" : "bg-[#E5DFD0]/75"
                  }`}
                />
              )}
              <div className="relative z-10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-sm font-semibold">
                <span className="flex items-center gap-2 min-w-0">
                  {isMine && (
                    <span className="h-5 w-5 rounded bg-[#0B2118] text-[#C8F558] flex items-center justify-center shrink-0">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                  <span className="truncate">{opt.label}</span>
                </span>
                {poll.resultsVisible && (
                  <span className="font-mono text-xs font-bold shrink-0 tabular-nums">
                    {pct}% ({opt.voteCount ?? 0})
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {!poll.resultsVisible && (
        <p className="text-[11px] font-mono text-[#4B5563] flex items-center gap-1.5">
          <Lock className="h-3 w-3" />
          {poll.myOptionId
            ? "Vote locked in. Results stay sealed until the organiser reveals them."
            : "One vote per guest. Results hidden until reveal."}
        </p>
      )}

      {error && (
        <p className="text-xs font-semibold text-red-700">{error}</p>
      )}
    </div>
  );
}
