"use client";

import { useState } from "react";
import { Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import type { AdminDashboardDTO } from "@/lib/types";
import {
  BTN_ICON_DESTRUCTIVE,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLS,
  INPUT_CLS,
  LABEL_CLS,
  TEXTAREA_CLS,
  ToggleSwitch,
} from "@/components/admin/AdminUi";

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
  const [scoreTarget, setScoreTarget] = useState("");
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
    const parsedPoints = Number(points);
    if (!Number.isFinite(parsedPoints) || parsedPoints === 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(kind === "team" ? { teamId: id } : { guestId: id }),
          points: parsedPoints,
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
    <div className="flex flex-col gap-5">
      {/* 1. Live Polls (Collapsed by default at the bottom so Scores & Awards stay front-and-center) */}
      <details className="order-last rounded-xl bg-white border border-[#E7E3DA] p-4">
        <summary className="text-xs font-semibold text-neutral-600 cursor-pointer select-none">
          Optional · Custom Live Polls ({data.polls.length})
        </summary>
        <div className="pt-4">
      <section className={`${CARD_CLS} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-neutral-900">
              Live Polls
            </h2>
            <p className="text-xs text-neutral-500">
              Run quick group votes and reveal results when ready.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setQuestion("Vote for the next game:");
                setOptionsText(
                  "Impostor (Undercover)\nWho's Most Likely To\nCharades"
                );
              }}
              className={`${BTN_SECONDARY} h-8 px-3 text-xs`}
            >
              Template: Next Game
            </button>
            <button
              type="button"
              onClick={() => {
                setQuestion("Best team performance this round?");
                setOptionsText(
                  data.teams.map((t) => t.name).join("\n") ||
                    "Team Agbado\nTeam Palm Wine"
                );
              }}
              className={`${BTN_SECONDARY} h-8 px-3 text-xs`}
            >
              Template: Best Team
            </button>
          </div>
        </div>

        <form onSubmit={handleCreatePoll} className="space-y-3">
          <div>
            <label htmlFor="poll-question" className={LABEL_CLS}>
              Question
            </label>
            <input
              id="poll-question"
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. What should we play next?"
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label htmlFor="poll-options" className={LABEL_CLS}>
              Options (one per line or comma-separated)
            </label>
            <textarea
              id="poll-options"
              required
              rows={3}
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              placeholder={"Option 1\nOption 2\nOption 3"}
              className={TEXTAREA_CLS}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label
              htmlFor="poll-hide-results"
              className="flex items-center gap-2 text-xs font-medium text-neutral-700 cursor-pointer"
            >
              <input
                id="poll-hide-results"
                type="checkbox"
                checked={hideUntilClosed}
                onChange={(e) => setHideUntilClosed(e.target.checked)}
                className="h-4 w-4 accent-[#0E2A1F] rounded"
              />
              Keep results hidden until revealed
            </label>
            <button type="submit" disabled={busy} className={BTN_PRIMARY}>
              <Plus className="h-4 w-4" />
              Create Poll
            </button>
          </div>
        </form>

        {data.polls.length > 0 && (
          <div className="space-y-3 border-t border-neutral-100 pt-4">
            {data.polls.map((poll) => (
              <div
                key={poll.id}
                className="rounded-xl bg-[#F4F5F6] border border-neutral-200 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-white border border-neutral-200 px-2 py-0.5 text-[11px] font-medium capitalize text-neutral-700">
                        {poll.status}
                      </span>
                      <span className="text-xs text-neutral-500">
                        {poll.totalVotes} votes
                      </span>
                    </div>
                    <p className="font-semibold text-sm text-neutral-900 mt-1">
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
                        className={`${BTN_PRIMARY} h-9 px-3 text-xs`}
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
                        className={`${BTN_SECONDARY} h-9 px-3 text-xs`}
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
                      className={`${
                        poll.resultsRevealed ? BTN_SECONDARY : BTN_PRIMARY
                      } h-9 px-3 text-xs`}
                    >
                      {poll.resultsRevealed ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Hide
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Reveal
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label="Delete poll"
                      onClick={async () => {
                        await fetch(`/api/admin/polls/${poll.id}`, {
                          method: "DELETE",
                        });
                        await onRefresh();
                      }}
                      className={BTN_ICON_DESTRUCTIVE}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-1.5 text-xs">
                  {poll.options.map((o) => (
                    <div
                      key={o.id}
                      className="rounded-lg bg-white border border-neutral-200 px-3 py-2 flex items-center justify-between"
                    >
                      <span className="text-neutral-800">{o.label}</span>
                      <span className="font-mono font-semibold text-neutral-900">
                        {o.voteCount}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
        </div>
      </details>

      {/* 2. Leaderboard & Manual Scoring */}
      <section className={`${CARD_CLS} space-y-4`}>
        <div>
          <h2 className="font-display text-base font-bold text-neutral-900">
            Leaderboard &amp; Points
          </h2>
          <p className="text-xs text-neutral-500">
            Award bonus points to any team or guest.
          </p>
        </div>

        <form onSubmit={handleAddScore} className="grid sm:grid-cols-4 gap-3 items-end">
          <div>
            <label htmlFor="score-target-select" className={LABEL_CLS}>
              Team or Guest
            </label>
            <select
              id="score-target-select"
              required
              value={scoreTarget}
              onChange={(e) => setScoreTarget(e.target.value)}
              className={INPUT_CLS}
            >
              <option value="">Pick Team or Guest...</option>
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
          </div>

          <div>
            <label htmlFor="score-points-input" className={LABEL_CLS}>
              Points
            </label>
            <input
              id="score-points-input"
              type="number"
              required
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="score-reason-input" className={LABEL_CLS}>
              Reason
            </label>
            <input
              id="score-reason-input"
              required
              value={scoreNote}
              onChange={(e) => setScoreNote(e.target.value)}
              placeholder="e.g. Won Charades"
              className={INPUT_CLS}
            />
          </div>

          <button type="submit" disabled={busy} className={BTN_PRIMARY}>
            Award Points
          </button>
        </form>

        {data.leaderboard.teams.length > 0 && (
          <div className="grid sm:grid-cols-2 gap-2.5">
            {data.leaderboard.teams.map((t) => (
              <div
                key={t.teamId}
                className="rounded-xl bg-[#F4F5F6] border border-neutral-200 px-4 py-3 flex items-center justify-between text-sm font-semibold"
              >
                <span>{t.name}</span>
                <span className="font-mono text-[#0E2A1F]">{t.points} pts</span>
              </div>
            ))}
          </div>
        )}

        {data.leaderboard.individuals.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
              Individual Standings
            </p>
            <div className="grid sm:grid-cols-2 gap-2">
              {data.leaderboard.individuals.slice(0, 6).map((p, idx) => (
                <div
                  key={p.guestId}
                  className="rounded-lg bg-white border border-neutral-200 px-3 py-2 flex items-center justify-between text-xs"
                >
                  <span className="font-medium text-neutral-900 truncate">
                    #{idx + 1} {p.displayName}
                  </span>
                  <span className="font-mono font-semibold text-[#0E2A1F]">
                    {p.points} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {data.scores.length > 0 && (
          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {data.scores.map((sc) => (
              <div
                key={sc.id}
                className="rounded-lg bg-[#F4F5F6] px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <span>
                  <strong className="text-neutral-900">{sc.targetName}</strong>{" "}
                  ·{" "}
                  <span className="font-mono font-semibold text-[#0E2A1F]">
                    {sc.points > 0 ? `+${sc.points}` : sc.points} pts
                  </span>{" "}
                  — {sc.note}
                </span>
                <button
                  type="button"
                  aria-label="Delete score"
                  onClick={async () => {
                    if (
                      !window.confirm(
                        `Delete ${sc.points} pts for ${sc.targetName}?`
                      )
                    ) {
                      return;
                    }
                    await fetch(`/api/admin/scores/${sc.id}`, {
                      method: "DELETE",
                    });
                    await onRefresh();
                  }}
                  className="text-neutral-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Picnic Awards */}
      <section className={`${CARD_CLS} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-neutral-900">
              Awards ({data.awards.length})
            </h2>
            <p className="text-xs text-neutral-500">
              Open guest voting and reveal winners at the end of the picnic.
            </p>
          </div>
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
            className={BTN_PRIMARY}
          >
            Reveal All Winners
          </button>
        </div>

        <div className="border-y border-neutral-100">
          <ToggleSwitch
            label="Awards Voting Open"
            description="Let guests vote for each award category in the More tab."
            checked={data.event.awardsVotingOpen}
            disabled={busy}
            onChange={async (next) => {
              await fetch("/api/admin/event", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ awardsVotingOpen: next }),
              });
              await onRefresh();
            }}
          />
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
          className="grid sm:grid-cols-3 gap-3 items-end"
        >
          <div>
            <label htmlFor="award-new-title" className={LABEL_CLS}>
              New Award Title
            </label>
            <input
              id="award-new-title"
              required
              value={awardTitle}
              onChange={(e) => setAwardTitle(e.target.value)}
              placeholder="e.g. Best Dressed"
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label htmlFor="award-new-desc" className={LABEL_CLS}>
              Short Description
            </label>
            <input
              id="award-new-desc"
              value={awardDesc}
              onChange={(e) => setAwardDesc(e.target.value)}
              placeholder="e.g. Showed up ready for a shoot"
              className={INPUT_CLS}
            />
          </div>
          <button type="submit" className={BTN_SECONDARY}>
            <Plus className="h-4 w-4" />
            Add Award
          </button>
        </form>

        <div className="divide-y divide-neutral-100 border-t border-neutral-100">
          {data.awards.map((award) => (
            <div
              key={award.id}
              className="py-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <h4 className="font-semibold text-sm text-neutral-900">
                  {award.title}
                </h4>
                <p className="text-xs text-neutral-500">
                  {award.description} · {award.totalVotes} vote(s)
                  {award.topNominees[0]
                    ? ` · Leader: ${award.topNominees[0].displayName} (${award.topNominees[0].votes})`
                    : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <label
                    htmlFor={`award-winner-${award.id}`}
                    className="block text-[11px] font-medium text-neutral-500 mb-1"
                  >
                    Winner Override
                  </label>
                  <select
                    id={`award-winner-${award.id}`}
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
                    className="h-9 rounded-xl bg-[#F4F5F6] border border-neutral-300 px-2.5 text-xs text-neutral-900"
                  >
                    <option value="">Auto-pick top nominee</option>
                    {data.guests.map((g) => (
                      <option key={g.id} value={g.id}>
                        Winner: {g.displayName}
                      </option>
                    ))}
                  </select>
                </div>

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
                  className={`${
                    award.isRevealed ? BTN_SECONDARY : BTN_PRIMARY
                  } h-9 px-3 text-xs`}
                >
                  {award.isRevealed ? "Revealed" : "Reveal"}
                </button>

                <button
                  type="button"
                  aria-label={`Delete ${award.title}`}
                  onClick={async () => {
                    await fetch(`/api/admin/awards/${award.id}`, {
                      method: "DELETE",
                    });
                    await onRefresh();
                  }}
                  className={BTN_ICON_DESTRUCTIVE}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
