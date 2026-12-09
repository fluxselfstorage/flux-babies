"use client";

import { useState } from "react";
import {
  Award,
  BarChart3,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Trophy,
} from "lucide-react";
import type { AdminDashboardDTO } from "@/lib/types";

export function PollsAwardsPanel({
  data,
  onRefresh,
}: {
  data: AdminDashboardDTO;
  onRefresh: () => Promise<void>;
}) {
  // Poll state
  const [question, setQuestion] = useState("");
  const [optionsText, setOptionsText] = useState("");
  const [hideUntilClosed, setHideUntilClosed] = useState(true);

  // Score state
  const [scoreTarget, setScoreTarget] = useState("team:");
  const [points, setPoints] = useState("10");
  const [scoreNote, setScoreNote] = useState("");

  // Custom award state
  const [awardTitle, setAwardTitle] = useState("");
  const [awardDesc, setAwardDesc] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleCreatePoll(e: React.FormEvent) {
    e.preventDefault();
    const opts = optionsText
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!question.trim() || opts.length < 2) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/polls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          options: opts,
          hideResultsUntilClosed: hideUntilClosed,
        }),
      });
      if (res.ok) {
        setQuestion("");
        setOptionsText("");
        await onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleAddScore(e: React.FormEvent) {
    e.preventDefault();
    if (!scoreTarget || !scoreNote.trim()) return;
    const [kind, id] = scoreTarget.split(":");
    if (!id) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(kind === "team" ? { teamId: id } : { guestId: id }),
          points: Number(points) || 10,
          note: scoreNote,
        }),
      });
      if (res.ok) {
        setScoreNote("");
        await onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Live Polls */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#143B2B]" />
            <h2 className="font-display text-xl font-extrabold">
              Polls &amp; Quick Votes
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setQuestion("Vote for the next game:");
                setOptionsText(
                  "Who's Most Likely To\nCharades\nMafia / Werewolf"
                );
              }}
              className="rounded-xl bg-[#EAE5D9] px-3 py-1.5 text-xs font-bold cursor-pointer"
            >
              Preset: Next Game
            </button>
            <button
              type="button"
              onClick={() => {
                setQuestion("Best Team Performance of that round?");
                setOptionsText(
                  data.teams.map((t) => t.name).join("\n") ||
                    "Team Agbado\nTeam Palm Wine"
                );
              }}
              className="rounded-xl bg-[#EAE5D9] px-3 py-1.5 text-xs font-bold cursor-pointer"
            >
              Preset: Best Team
            </button>
          </div>
        </div>

        <form onSubmit={handleCreatePoll} className="space-y-3">
          <input
            required
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Poll question..."
            className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
          />
          <textarea
            required
            rows={3}
            value={optionsText}
            onChange={(e) => setOptionsText(e.target.value)}
            placeholder="Options (one per line or comma-separated)"
            className="w-full rounded-2xl bg-white border border-[#EAE5D9] p-3 text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#4B5563] cursor-pointer">
              <input
                type="checkbox"
                checked={hideUntilClosed}
                onChange={(e) => setHideUntilClosed(e.target.checked)}
                className="h-4 w-4 accent-[#0E2A1F]"
              />
              Hide results until revealed
            </label>
            <button
              type="submit"
              disabled={busy}
              className="min-h-11 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-xs px-5 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Launch Live Poll
            </button>
          </div>
        </form>

        <div className="space-y-3 pt-2">
          {data.polls.map((poll) => (
            <div
              key={poll.id}
              className="rounded-2xl bg-white border border-[#EAE5D9] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] uppercase font-bold bg-[#EAE5D9] px-2 py-0.5 rounded mr-2">
                    {poll.status}
                  </span>
                  <span className="font-mono text-xs text-[#4B5563]">
                    {poll.totalVotes} votes
                  </span>
                  <p className="font-display font-bold text-base mt-1">
                    {poll.question}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {poll.status !== "open" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/polls/${poll.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "open" }),
                        });
                        await onRefresh();
                      }}
                      className="min-h-9 rounded-xl bg-[#BEF264] text-[#091C14] px-3 text-xs font-bold cursor-pointer"
                    >
                      Open
                    </button>
                  )}
                  {poll.status === "open" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/polls/${poll.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "close" }),
                        });
                        await onRefresh();
                      }}
                      className="min-h-9 rounded-xl bg-[#EAE5D9] px-3 text-xs font-bold cursor-pointer"
                    >
                      Close
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/polls/${poll.id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: poll.resultsRevealed
                            ? "hide_results"
                            : "reveal_results",
                        }),
                      });
                      await onRefresh();
                    }}
                    className="min-h-9 rounded-xl bg-[#0E2A1F] text-[#BEF264] px-3 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {poll.resultsRevealed ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Hide Results
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" /> Reveal Results
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/polls/${poll.id}`, {
                        method: "DELETE",
                      });
                      await onRefresh();
                    }}
                    className="h-9 w-9 rounded-xl bg-red-50 text-red-700 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-1.5 text-xs">
                {poll.options.map((o) => (
                  <div
                    key={o.id}
                    className="rounded-xl bg-[#F7F5EE] px-3 py-2 flex items-center justify-between"
                  >
                    <span>{o.label}</span>
                    <span className="font-mono font-bold">{o.voteCount}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Scoreboard & Manual Scoring */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-[#143B2B]" />
          <h2 className="font-display text-xl font-extrabold">
            Leaderboard &amp; Manual Scoring
          </h2>
        </div>

        <form onSubmit={handleAddScore} className="grid sm:grid-cols-4 gap-2.5">
          <select
            required
            value={scoreTarget}
            onChange={(e) => setScoreTarget(e.target.value)}
            className="min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3 text-xs font-semibold"
          >
            <option value="team:">Pick Team or Guest...</option>
            {data.teams.map((t) => (
              <option key={t.id} value={`team:${t.id}`}>
                Team: {t.name}
              </option>
            ))}
            {data.guests.map((g) => (
              <option key={g.id} value={`guest:${g.id}`}>
                Guest: {g.displayName}
              </option>
            ))}
          </select>

          <input
            type="number"
            required
            value={points}
            onChange={(e) => setPoints(e.target.value)}
            placeholder="Points"
            className="min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3 text-xs font-mono font-bold"
          />

          <input
            required
            value={scoreNote}
            onChange={(e) => setScoreNote(e.target.value)}
            placeholder="Reason (e.g. Won Charades)"
            className="min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3 text-xs"
          />

          <button
            type="submit"
            disabled={busy}
            className="min-h-11 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-xs px-4 cursor-pointer"
          >
            Award Points
          </button>
        </form>

        {/* Current Team Totals */}
        {data.leaderboard.teams.length > 0 && (
          <div className="grid sm:grid-cols-2 gap-2.5">
            {data.leaderboard.teams.map((t) => (
              <div
                key={t.teamId}
                className="rounded-2xl bg-white border border-[#EAE5D9] px-4 py-3 flex items-center justify-between text-sm font-bold"
              >
                <span>{t.name}</span>
                <span className="font-mono text-[#0E2A1F]">{t.points} pts</span>
              </div>
            ))}
          </div>
        )}

        {/* Score History */}
        {data.scores.length > 0 && (
          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {data.scores.map((sc) => (
              <div
                key={sc.id}
                className="rounded-xl bg-white border border-[#EAE5D9] px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <span>
                  <strong>{sc.targetName}</strong> ·{" "}
                  <span className="font-mono font-bold">
                    {sc.points > 0 ? `+${sc.points}` : sc.points} pts
                  </span>{" "}
                  — {sc.note}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/scores/${sc.id}`, {
                      method: "DELETE",
                    });
                    await onRefresh();
                  }}
                  className="text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. End-of-Day Awards */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#143B2B]" />
            <h2 className="font-display text-xl font-extrabold">
              Flux Babies Awards ({data.awards.length})
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                await fetch("/api/admin/event", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    awardsVotingOpen: !data.event.awardsVotingOpen,
                  }),
                });
                await onRefresh();
              }}
              className={`min-h-10 rounded-xl px-3.5 text-xs font-bold cursor-pointer ${
                data.event.awardsVotingOpen
                  ? "bg-[#BEF264] text-[#091C14]"
                  : "bg-[#EAE5D9] text-[#111827]"
              }`}
            >
              {data.event.awardsVotingOpen
                ? "Awards Voting: OPEN"
                : "Open Awards Voting"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (!data.awards[0]) return;
                await fetch(`/api/admin/awards/${data.awards[0].id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "reveal_all" }),
                });
                await onRefresh();
              }}
              className="min-h-10 rounded-xl bg-[#0E2A1F] text-[#BEF264] px-4 text-xs font-bold cursor-pointer"
            >
              Reveal All Winners
            </button>
          </div>
        </div>

        {/* Add Custom Award */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!awardTitle.trim()) return;
            await fetch("/api/admin/awards", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                title: awardTitle,
                description: awardDesc,
              }),
            });
            setAwardTitle("");
            setAwardDesc("");
            await onRefresh();
          }}
          className="grid sm:grid-cols-3 gap-2"
        >
          <input
            required
            value={awardTitle}
            onChange={(e) => setAwardTitle(e.target.value)}
            placeholder="Custom award title..."
            className="min-h-10 rounded-xl bg-white border border-[#EAE5D9] px-3 text-xs"
          />
          <input
            value={awardDesc}
            onChange={(e) => setAwardDesc(e.target.value)}
            placeholder="Short description..."
            className="min-h-10 rounded-xl bg-white border border-[#EAE5D9] px-3 text-xs"
          />
          <button
            type="submit"
            className="min-h-10 rounded-xl bg-[#EAE5D9] text-[#111827] font-bold text-xs cursor-pointer"
          >
            + Add Award Category
          </button>
        </form>

        <div className="space-y-2.5">
          {data.awards.map((award) => (
            <div
              key={award.id}
              className="rounded-2xl bg-white border border-[#EAE5D9] p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="font-display font-bold text-sm">
                    {award.title}
                  </h4>
                  <p className="text-xs text-[#4B5563]">
                    {award.description} · {award.totalVotes} vote(s)
                    {award.topNominees[0]
                      ? ` · Leader: ${award.topNominees[0].displayName} (${award.topNominees[0].votes})`
                      : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={award.winnerGuestId ?? ""}
                    onChange={async (e) => {
                      await fetch(`/api/admin/awards/${award.id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "set_winner",
                          guestId: e.target.value || null,
                        }),
                      });
                      await onRefresh();
                    }}
                    className="min-h-9 rounded-xl bg-[#F7F5EE] border border-[#EAE5D9] px-2.5 text-xs"
                  >
                    <option value="">Auto-pick top nominee</option>
                    {data.guests.map((g) => (
                      <option key={g.id} value={g.id}>
                        Winner: {g.displayName}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/awards/${award.id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: award.isRevealed ? "hide" : "reveal",
                        }),
                      });
                      await onRefresh();
                    }}
                    className={`min-h-9 rounded-xl px-3 text-xs font-bold cursor-pointer ${
                      award.isRevealed
                        ? "bg-[#BEF264] text-[#091C14]"
                        : "bg-[#0E2A1F] text-[#BEF264]"
                    }`}
                  >
                    {award.isRevealed ? "Revealed" : "Reveal"}
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/awards/${award.id}`, {
                        method: "DELETE",
                      });
                      await onRefresh();
                    }}
                    className="h-9 w-9 rounded-xl bg-red-50 text-red-700 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
