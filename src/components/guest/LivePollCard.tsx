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
    <div className="rounded-2xl bg-white text-[#111827] border border-[#E5E7EB] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-[#0E2A1F] px-2.5 py-0.5 text-xs font-semibold">
          <BarChart3 className="h-3 w-3" />
          {poll.status === "open" ? "Live Poll" : "Poll Closed"}
        </span>
        <span className="text-xs text-[#6B7280] tabular-nums">
          {poll.totalVotes} {poll.totalVotes === 1 ? "vote" : "votes"}
        </span>
      </div>

      <h3 className="font-display text-base font-bold tracking-tight leading-snug">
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
              className={`relative w-full min-h-11 rounded-xl border text-left overflow-hidden transition ${
                isMine
                  ? "border-[#0E2A1F] bg-white ring-1 ring-[#0E2A1F]"
                  : "border-[#E5E7EB] bg-[#F4F5F6]"
              } ${
                canVote
                  ? "cursor-pointer hover:border-[#0E2A1F]/40"
                  : "cursor-default"
              }`}
            >
              {poll.resultsVisible && (
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className={`absolute inset-y-0 left-0 ${
                    isMine ? "bg-emerald-500/20" : "bg-neutral-200/70"
                  }`}
                />
              )}
              <div className="relative z-10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-sm font-medium">
                <span className="flex items-center gap-2 min-w-0">
                  {isMine && (
                    <span className="h-5 w-5 rounded-full bg-[#0E2A1F] text-white flex items-center justify-center shrink-0">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                  <span className="truncate">{opt.label}</span>
                </span>
                {poll.resultsVisible && (
                  <span className="font-mono text-xs font-semibold shrink-0 tabular-nums text-[#0E2A1F]">
                    {pct}% ({opt.voteCount ?? 0})
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {!poll.resultsVisible && (
        <p className="text-xs text-[#6B7280] flex items-center gap-1.5">
          <Lock className="h-3 w-3 shrink-0" />
          {poll.myOptionId
            ? "Vote saved. Results show once the host reveals them."
            : "One vote per person. Results stay hidden until reveal."}
        </p>
      )}

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
