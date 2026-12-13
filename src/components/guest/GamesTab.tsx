"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Camera,
  Check,
  Disc3,
  ExternalLink,
  Eye,
  Gamepad2,
  Lock,
  ShieldAlert,
  Zap,
} from "lucide-react";
import type {
  ActiveGamePublicDTO,
  GuestDashboardDTO,
  MafiaRole,
} from "@/lib/types";
import {
  AUTO_PILOT_REVEAL_PAUSE_SECONDS,
  AUTO_PILOT_VOTE_SECONDS,
  isAutoPilotVotingGame,
} from "@/lib/game-autopilot";
import { SecretMissionCard } from "@/components/guest/SecretMissionCard";
import { LivePollCard } from "@/components/guest/LivePollCard";

const MAFIA_POWER: Record<MafiaRole, string> = {
  Mafia:
    "Blend in by day. Quietly pick one villager each night with fellow Mafia.",
  Doctor: "Each night, choose one player to protect from elimination.",
  Detective: "Each night, inspect one player to learn if they are Mafia.",
  Villager:
    "Read the room, spot the lies, and vote out the Mafia during the day.",
};

function CountdownRing({
  remainingMs,
  totalSeconds,
}: {
  remainingMs: number;
  totalSeconds: number;
}) {
  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const secsLeft = Math.max(0, Math.ceil(remainingMs / 1000));
  const progress = Math.max(
    0,
    Math.min(1, remainingMs / (totalSeconds * 1000))
  );
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F5F6] border border-[#E5E7EB] px-2 py-0.5 text-[11px] font-mono font-semibold text-[#0E2A1F] tabular-nums">
      <svg className="h-4 w-4 -rotate-90" viewBox="0 0 24 24" aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r={radius}
          fill="none"
          stroke="#E5E7EB"
          strokeWidth="2.5"
        />
        <circle
          cx="12"
          cy="12"
          r={radius}
          fill="none"
          stroke="#0E2A1F"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
        />
      </svg>
      <span>{secsLeft}s</span>
    </span>
  );
}

function ActiveGameCard({
  activeGame,
  data,
  onRefresh,
}: {
  activeGame: ActiveGamePublicDTO;
  data: GuestDashboardDTO;
  onRefresh: () => Promise<void>;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [holding, setHolding] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const firedKeyRef = useRef<string | null>(null);
  const [optimisticVote, setOptimisticVote] = useState<{
    roundKey: string;
    serverChoice: string | null;
    choice: string;
  } | null>(null);
  const [voteError, setVoteError] = useState("");

  const showPrivateCard = holding || pinned;
  const { game } = activeGame;
  const isVotingGame = isAutoPilotVotingGame(game.slug);
  const roundKey = `${activeGame.sessionId}:${activeGame.roundNumber}`;
  const selectedChoice =
    optimisticVote?.roundKey === roundKey &&
    optimisticVote.serverChoice === activeGame.myChoice
      ? optimisticVote.choice
      : activeGame.myChoice;
  const checkedInCrew = data.attendees.filter((a) => Boolean(a.checkedInAt));
  const voteCrew = checkedInCrew.length > 0 ? checkedInCrew : data.attendees;
  const canAdvanceManually =
    checkedInCrew.length === 0 || Boolean(data.self.checkedInAt);

  const activeDeadline = isVotingGame
    ? !activeGame.isRevealed
      ? activeGame.roundEndsAt
      : activeGame.autoAdvanceAt
    : null;
  const deadlineMs =
    activeGame.autoPilot && activeDeadline ? Date.parse(activeDeadline) : NaN;
  const hasValidDeadline =
    activeGame.autoPilot &&
    Boolean(activeDeadline) &&
    !Number.isNaN(deadlineMs);
  const remainingMs =
    hasValidDeadline && nowMs !== null
      ? Math.max(0, deadlineMs - nowMs)
      : null;

  const advancePhase: "voting" | "revealed" = !activeGame.isRevealed
    ? "voting"
    : "revealed";
  const targetFireKey = `${activeGame.sessionId}:${activeGame.roundNumber}:${advancePhase}`;

  useEffect(() => {
    if (!hasValidDeadline) return;
    const initTimer = window.setTimeout(() => setNowMs(Date.now()), 0);
    const interval = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, [hasValidDeadline, activeDeadline]);

  useEffect(() => {
    if (!hasValidDeadline || remainingMs === null || remainingMs > 0) {
      return;
    }
    if (firedKeyRef.current === targetFireKey) {
      return;
    }
    const jitterMs = 150 + Math.floor(Math.random() * 500);
    const timer = window.setTimeout(async () => {
      if (firedKeyRef.current === targetFireKey) return;
      firedKeyRef.current = targetFireKey;
      try {
        await fetch("/api/games/advance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: activeGame.sessionId,
            roundNumber: activeGame.roundNumber,
            phase: advancePhase,
            manual: false,
          }),
        });
        await onRefresh();
      } catch {
        firedKeyRef.current = null;
      }
    }, jitterMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    activeGame.roundNumber,
    activeGame.sessionId,
    advancePhase,
    hasValidDeadline,
    onRefresh,
    remainingMs,
    targetFireKey,
  ]);

  async function handleManualAdvance() {
    if (!activeGame.isRevealed || !canAdvanceManually || advancing) return;
    setVoteError("");
    setAdvancing(true);
    try {
      const res = await fetch("/api/games/advance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeGame.sessionId,
          roundNumber: activeGame.roundNumber,
          phase: "revealed",
          manual: true,
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setVoteError(json.error ?? "Could not advance to the next round.");
        return;
      }
      await onRefresh();
    } catch {
      setVoteError("Network error while advancing round.");
    } finally {
      setAdvancing(false);
    }
  }

  async function submitChoice(choice: string, withHaptic = false) {
    if (activeGame.isRevealed) return;
    setOptimisticVote({
      roundKey,
      serverChoice: activeGame.myChoice,
      choice,
    });
    setVoteError("");
    if (withHaptic) navigator.vibrate?.(15);
    setSubmitting(true);
    try {
      const res = await fetch("/api/games/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ choice }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setOptimisticVote(null);
        setVoteError(json.error ?? "Could not save your vote. Try again.");
        return;
      }
      await onRefresh();
    } catch {
      setOptimisticVote(null);
      setVoteError("Network error while saving your vote.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      key={`${activeGame.sessionId}-${activeGame.roundNumber}-${activeGame.isRevealed}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl bg-white text-[#111827] border border-[#0E2A1F]/20 p-5 space-y-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-[#0E2A1F] px-3 py-1 text-xs font-semibold">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Live Game
        </span>
        <div className="flex items-center gap-2">
          {isVotingGame &&
            activeGame.autoPilot &&
            !activeGame.isRevealed &&
            remainingMs !== null && (
              <CountdownRing
                remainingMs={remainingMs}
                totalSeconds={AUTO_PILOT_VOTE_SECONDS}
              />
            )}
          <span className="text-xs font-medium text-[#6B7280] tabular-nums">
            {isVotingGame
              ? `${activeGame.totalResponses} / ${activeGame.eligibleVoters} locked in`
              : `${activeGame.totalResponses} ${
                  activeGame.totalResponses === 1 ? "vote" : "votes"
                }`}
          </span>
        </div>
      </div>

      <div>
        <h2 className="font-display text-xl font-bold tracking-tight text-[#111827]">
          {game.name}
        </h2>
        <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
          {game.instructions}
        </p>
        {voteError && (
          <p className="mt-2 text-xs font-medium text-red-600" role="alert">
            {voteError}
          </p>
        )}
      </div>

      {/* 0. Impostor (Undercover) — Private Hold-to-Peek Card + Offline Clues + Vote */}
      {game.slug === "impostor" && (
        <div className="space-y-4">
          <div
            className="rounded-2xl bg-[#0E2A1F] text-white p-4 space-y-3 select-none touch-none"
            onPointerDown={() => setHolding(true)}
            onPointerUp={() => setHolding(false)}
            onPointerLeave={() => setHolding(false)}
            onPointerCancel={() => setHolding(false)}
          >
            <div className="flex items-center justify-between text-xs text-white/75">
              <span className="flex items-center gap-1.5 font-medium text-emerald-300">
                <Lock className="h-3.5 w-3.5" />
                Private Card
                {activeGame.totalPrompts > 0 && (
                  <span className="text-white/60 font-normal">
                    · Round {activeGame.promptIndex + 1} of{" "}
                    {activeGame.totalPrompts}
                  </span>
                )}
              </span>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setPinned((v) => !v);
                  setHolding(false);
                }}
                className="text-xs font-semibold text-white underline cursor-pointer"
              >
                {showPrivateCard ? "Hide" : "Peek"}
              </button>
            </div>

            {activeGame.impostorCard ? (
              showPrivateCard ? (
                activeGame.impostorCard.isImpostor ? (
                  <div className="rounded-xl bg-red-600 text-white p-4 space-y-1.5 text-center">
                    <ShieldAlert className="h-5 w-5 mx-auto" />
                    <p className="font-display text-base font-extrabold tracking-tight">
                      YOU ARE THE IMPOSTOR — BLEND IN
                    </p>
                    <p className="text-xs text-white/90">
                      You don&apos;t know the word. Listen to everyone&apos;s
                      1-word clues and bluff smoothly.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-white text-[#0E2A1F] p-4 space-y-1 text-center">
                    <p className="text-[11px] font-semibold text-[#6B7280]">
                      Secret Lagos Word
                    </p>
                    <p className="font-display text-2xl font-extrabold tracking-tight">
                      {activeGame.impostorCard.word ?? "Ready"}
                    </p>
                    <p className="text-xs text-[#4B5563]">
                      Give a 1-word clue offline without making it too obvious.
                    </p>
                  </div>
                )
              ) : (
                <div className="rounded-xl border border-dashed border-white/25 p-5 text-center space-y-1.5">
                  <Eye className="h-5 w-5 mx-auto text-emerald-300" />
                  <p className="text-sm font-semibold">
                    Press &amp; hold to peek your card
                  </p>
                  <p className="text-xs text-white/60">
                    Make sure nobody is looking over your shoulder.
                  </p>
                </div>
              )
            ) : (
              <p className="text-xs text-white/75">
                Waiting for the host to deal this round&apos;s cards.
              </p>
            )}
          </div>

          {!activeGame.isRevealed ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#4B5563]">
                Who do you think the Impostor is?
              </p>
              <div className="grid grid-cols-2 gap-2">
                {voteCrew.map((person) => {
                  const selected = selectedChoice === person.id;
                  return (
                    <button
                      key={person.id}
                      type="button"
                      disabled={submitting}
                      onClick={() => void submitChoice(person.id, true)}
                      className={`min-h-11 rounded-xl px-3 py-2 text-xs font-semibold border text-left flex items-center justify-between gap-1.5 cursor-pointer transition ${
                        selected
                          ? "bg-[#0E2A1F] text-white border-[#0E2A1F]"
                          : "bg-[#F4F5F6] text-[#111827] border-[#E5E7EB] hover:border-[#0E2A1F]/40"
                      }`}
                    >
                      <span className="truncate">{person.displayName}</span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="rounded-xl bg-[#0E2A1F] text-white p-4 space-y-1">
                <p className="text-xs text-emerald-300 font-medium">
                  Round Revealed
                </p>
                <p className="font-display text-base font-bold">
                  Impostor:{" "}
                  {activeGame.revealedImpostorNames?.length
                    ? activeGame.revealedImpostorNames.join(" & ")
                    : "None"}
                </p>
                {activeGame.revealedImpostorTopic && (
                  <p className="text-xs text-white/80">
                    Secret word:{" "}
                    <strong className="text-white">
                      {activeGame.revealedImpostorTopic}
                    </strong>
                  </p>
                )}
              </div>
              {(activeGame.tally ?? []).map((row) => {
                const pct =
                  activeGame.totalResponses > 0
                    ? Math.round((row.count / activeGame.totalResponses) * 100)
                    : 0;
                return (
                  <div
                    key={row.key}
                    className="relative rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] overflow-hidden px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold"
                  >
                    <div
                      className="absolute inset-y-0 left-0 bg-emerald-500/15"
                      style={{ width: `${pct}%` }}
                    />
                    <span className="relative z-10">{row.label}</span>
                    <span className="relative z-10 font-mono text-[#4B5563]">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 1. Who's Most Likely To & Who Said It? */}
      {(game.slug === "most_likely_to" || game.slug === "who_said_it") && (
        <div className="space-y-3">
          <div className="rounded-xl bg-[#0E2A1F] text-white p-4 space-y-1.5">
            <p className="text-xs font-medium text-emerald-300">
              {game.slug === "who_said_it"
                ? "Anonymous Fun Fact"
                : `Prompt ${activeGame.promptIndex + 1} of ${Math.max(
                    1,
                    activeGame.totalPrompts
                  )}`}
            </p>
            <p className="font-display text-lg font-bold leading-snug">
              {game.slug === "who_said_it"
                ? `“${activeGame.currentPrompt?.text ?? "Waiting for prompt..."}”`
                : activeGame.currentPrompt?.text ?? "Ready!"}
            </p>
          </div>

          {!activeGame.isRevealed ? (
            <div className="grid grid-cols-2 gap-2">
              {voteCrew.map((person) => {
                const selected = selectedChoice === person.id;
                return (
                  <button
                    key={person.id}
                    type="button"
                    disabled={submitting}
                    onClick={() => void submitChoice(person.id, true)}
                    className={`min-h-11 rounded-xl px-3 py-2 text-xs font-semibold border text-left flex items-center justify-between gap-1.5 cursor-pointer transition ${
                      selected
                        ? "bg-[#0E2A1F] text-white border-[#0E2A1F]"
                        : "bg-[#F4F5F6] text-[#111827] border-[#E5E7EB] hover:border-[#0E2A1F]/40"
                    }`}
                  >
                    <span className="truncate">{person.displayName}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5">
              {game.slug === "who_said_it" && activeGame.revealedAuthorName && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-[#0E2A1F] p-3.5 font-display text-base font-bold">
                  Written by: {activeGame.revealedAuthorName}
                </div>
              )}
              {(activeGame.tally ?? []).map((row) => {
                const pct =
                  activeGame.totalResponses > 0
                    ? Math.round((row.count / activeGame.totalResponses) * 100)
                    : 0;
                return (
                  <div
                    key={row.key}
                    className="relative rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] overflow-hidden px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold"
                  >
                    <div
                      className="absolute inset-y-0 left-0 bg-emerald-500/15"
                      style={{ width: `${pct}%` }}
                    />
                    <span className="relative z-10">{row.label}</span>
                    <span className="relative z-10 font-mono text-[#4B5563]">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 1b. Who Dropped This Track? */}
      {game.slug === "who_dropped_track" && (
        <div className="space-y-3">
          <div className="rounded-xl bg-[#0E2A1F] text-white p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {activeGame.currentTrack?.artworkUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeGame.currentTrack.artworkUrl}
                  alt={activeGame.currentTrack.title}
                  className="h-12 w-12 rounded-lg object-cover shrink-0"
                />
              ) : (
                <div className="h-12 w-12 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                  <Disc3 className="h-5 w-5 text-emerald-300" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs text-emerald-300 font-medium">
                  Mystery Song
                </p>
                <p className="font-display text-base font-bold truncate">
                  {activeGame.currentTrack?.title ??
                    "Waiting for approved songs..."}
                </p>
                {activeGame.currentTrack?.artist && (
                  <p className="text-xs text-white/75 truncate">
                    {activeGame.currentTrack.artist}
                  </p>
                )}
              </div>
            </div>
            {activeGame.currentTrack?.spotifyUrl && (
              <a
                href={activeGame.currentTrack.spotifyUrl}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 rounded-xl bg-white text-[#0E2A1F] px-3 py-2 text-xs font-semibold inline-flex items-center gap-1"
              >
                Listen
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {!activeGame.isRevealed ? (
            <div className="grid grid-cols-2 gap-2">
              {voteCrew.map((person) => {
                const selected = selectedChoice === person.id;
                return (
                  <button
                    key={person.id}
                    type="button"
                    disabled={submitting}
                    onClick={() => void submitChoice(person.id, true)}
                    className={`min-h-11 rounded-xl px-3 py-2 text-xs font-semibold border text-left flex items-center justify-between gap-1.5 cursor-pointer transition ${
                      selected
                        ? "bg-[#0E2A1F] text-white border-[#0E2A1F]"
                        : "bg-[#F4F5F6] text-[#111827] border-[#E5E7EB] hover:border-[#0E2A1F]/40"
                    }`}
                  >
                    <span className="truncate">{person.displayName}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeGame.revealedAuthorName && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-[#0E2A1F] p-3.5 font-display text-base font-bold">
                  Picked by: {activeGame.revealedAuthorName}
                </div>
              )}
              {(activeGame.tally ?? []).map((row) => {
                const pct =
                  activeGame.totalResponses > 0
                    ? Math.round((row.count / activeGame.totalResponses) * 100)
                    : 0;
                return (
                  <div
                    key={row.key}
                    className="relative rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] overflow-hidden px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold"
                  >
                    <div
                      className="absolute inset-y-0 left-0 bg-emerald-500/15"
                      style={{ width: `${pct}%` }}
                    />
                    <span className="relative z-10">{row.label}</span>
                    <span className="relative z-10 font-mono text-[#4B5563]">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. Unpopular Opinions / Would You Rather */}
      {game.slug === "would_you_rather" && activeGame.currentPrompt && (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-[#111827]">
            {activeGame.currentPrompt.text}
          </p>

          {(["A", "B"] as const).map((letter) => {
            const label =
              letter === "A"
                ? activeGame.currentPrompt?.optionA ?? "Option A"
                : activeGame.currentPrompt?.optionB ?? "Option B";
            const selected = activeGame.myChoice === letter;
            const row = activeGame.tally?.find((t) => t.key === letter);
            const pct =
              activeGame.isRevealed && activeGame.totalResponses > 0 && row
                ? Math.round((row.count / activeGame.totalResponses) * 100)
                : 0;

            return (
              <button
                key={letter}
                type="button"
                disabled={submitting || activeGame.isRevealed}
                onClick={() => void submitChoice(letter)}
                className={`relative w-full min-h-13 rounded-xl border text-left overflow-hidden transition ${
                  selected
                    ? "border-[#0E2A1F] bg-white ring-2 ring-[#0E2A1F]"
                    : "border-[#E5E7EB] bg-[#F4F5F6]"
                } ${!activeGame.isRevealed ? "cursor-pointer" : ""}`}
              >
                {activeGame.isRevealed && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-y-0 left-0 bg-emerald-500/15"
                  />
                )}
                <div className="relative z-10 p-3.5 flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#111827]">
                    <span className="font-mono text-xs mr-2 font-bold text-[#0E2A1F]">
                      {letter}.
                    </span>
                    {label}
                  </span>
                  {activeGame.isRevealed && row && (
                    <span className="font-mono text-xs font-bold shrink-0 text-[#0E2A1F]">
                      {pct}% ({row.count})
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* 3. Two Truths & a Lie */}
      {game.slug === "two_truths" && (
        <div className="space-y-3">
          <div className="rounded-xl bg-[#0E2A1F] text-white p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-emerald-300">
                On the Hot Seat
              </p>
              <p className="font-display text-lg font-bold">
                {activeGame.spotlightGuestName ?? "Host picking..."}
              </p>
            </div>
            <Zap className="h-5 w-5 text-emerald-300" />
          </div>

          {!activeGame.isRevealed ? (
            <div className="grid grid-cols-3 gap-2">
              {["1", "2", "3"].map((num) => {
                const selected = activeGame.myChoice === num;
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={submitting}
                    onClick={() => void submitChoice(num)}
                    className={`h-12 rounded-xl border font-semibold text-sm cursor-pointer transition ${
                      selected
                        ? "bg-[#0E2A1F] text-white border-[#0E2A1F]"
                        : "bg-[#F4F5F6] text-[#111827] border-[#E5E7EB]"
                    }`}
                  >
                    Lie #{num}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              {activeGame.revealedCorrectChoice && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-[#0E2A1F] p-3 font-semibold text-sm">
                  The lie was Statement #{activeGame.revealedCorrectChoice}.
                  {activeGame.myChoice === activeGame.revealedCorrectChoice
                    ? " You got it (+10 pts)."
                    : ""}
                </div>
              )}
              {(activeGame.tally ?? []).map((row) => (
                <div
                  key={row.key}
                  className="rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold"
                >
                  <span>{row.label}</span>
                  <span className="font-mono text-[#4B5563]">
                    {row.count} votes
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Mafia Private Role Card */}
      {game.slug === "mafia" && (
        <div
          className="rounded-xl bg-[#0E2A1F] text-white p-4 space-y-3 select-none touch-none"
          onPointerDown={() => setHolding(true)}
          onPointerUp={() => setHolding(false)}
          onPointerLeave={() => setHolding(false)}
          onPointerCancel={() => setHolding(false)}
        >
          <div className="flex items-center justify-between text-xs text-white/75">
            <span className="flex items-center gap-1.5 font-medium text-emerald-300">
              <Lock className="h-3.5 w-3.5" />
              Private Role
            </span>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setPinned((v) => !v);
                setHolding(false);
              }}
              className="underline font-semibold text-white cursor-pointer"
            >
              {showPrivateCard ? "Hide" : "Peek"}
            </button>
          </div>
          {activeGame.mySecretRole ? (
            showPrivateCard ? (
              <div className="rounded-xl bg-white text-[#0E2A1F] p-3.5 space-y-1">
                <p className="font-display text-xl font-bold">
                  {activeGame.mySecretRole}
                </p>
                <p className="text-xs text-[#4B5563]">
                  {MAFIA_POWER[activeGame.mySecretRole]}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/25 p-4 text-center space-y-1">
                <Eye className="h-5 w-5 mx-auto text-emerald-300" />
                <p className="text-xs font-semibold">
                  Press &amp; hold to peek your role
                </p>
              </div>
            )
          ) : (
            <p className="text-xs text-white/75">
              Check in at the park so the host can deal you a role.
            </p>
          )}
        </div>
      )}

      {/* 5. Offline Games */}
      {game.engineType === "offline" && (
        <div className="space-y-3">
          {game.slug === "photo_scavenger" ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#4B5563]">
                Team Photo List
              </p>
              <div className="rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] divide-y divide-[#E5E7EB]">
                {game.prompts.map((p, idx) => (
                  <div
                    key={p.id}
                    className="px-3.5 py-2.5 text-xs font-medium text-[#111827] flex items-start gap-2.5"
                  >
                    <span className="font-mono text-[#6B7280] shrink-0">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span>{p.text}</span>
                  </div>
                ))}
              </div>
              {data.event.sharedAlbumUrl && (
                <a
                  href={data.event.sharedAlbumUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full h-11 rounded-xl bg-[#0E2A1F] text-white font-semibold text-xs px-4 inline-flex items-center justify-center gap-2"
                >
                  <Camera className="h-4 w-4" />
                  Upload to Shared Album
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          ) : (
            activeGame.currentPrompt && (
              <div className="rounded-xl bg-[#0E2A1F] text-white p-4 space-y-1">
                <p className="text-xs font-medium text-emerald-300">
                  Current Prompt
                </p>
                <p className="font-display text-lg font-bold leading-snug">
                  {activeGame.currentPrompt.text}
                </p>
              </div>
            )
          )}
        </div>
      )}
      {/* Auto-Pilot & Guest Self-Advance Next Round Control */}
      {isVotingGame && activeGame.isRevealed && (
        <div className="pt-1 space-y-2">
          <button
            type="button"
            disabled={!canAdvanceManually || advancing}
            onClick={() => void handleManualAdvance()}
            className="relative w-full h-12 rounded-xl bg-[#0E2A1F] text-white font-semibold text-sm px-4 overflow-hidden inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition active:scale-[0.98]"
          >
            {activeGame.autoPilot &&
              activeGame.autoAdvanceAt &&
              remainingMs !== null && (
                <span
                  className="absolute inset-y-0 left-0 bg-white/15 transition-[width] duration-200"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(
                        100,
                        100 -
                          (remainingMs /
                            (AUTO_PILOT_REVEAL_PAUSE_SECONDS * 1000)) *
                            100
                      )
                    )}%`,
                  }}
                />
              )}
            <span className="relative z-10 inline-flex items-center gap-2">
              <span>{advancing ? "Loading Next..." : "Next Round"}</span>
              <ArrowRight className="h-4 w-4" />
              {activeGame.autoPilot &&
                activeGame.autoAdvanceAt &&
                remainingMs !== null && (
                  <span className="font-mono text-xs text-emerald-300 tabular-nums">
                    · {Math.max(0, Math.ceil(remainingMs / 1000))}s
                  </span>
                )}
            </span>
          </button>
          {!canAdvanceManually && (
            <p className="text-[11px] text-center text-[#6B7280]">
              Check in at the park to advance rounds.
            </p>
          )}
        </div>
      )}
    </motion.div>
  );
}

export function GamesTab({
  data,
  onToggleMission,
  onRefresh,
}: {
  data: GuestDashboardDTO;
  onToggleMission: () => Promise<void>;
  onRefresh: () => Promise<void>;
}) {
  return (
    <div className="space-y-4">
      {!data.activeGame && data.event.activeStageKey === "before_arrival" && (
        <p className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-3 text-xs font-medium leading-relaxed text-[#0E2A1F]">
          Games unlock live on Dec 23 when the host starts each round — here’s a
          sneak peek.
        </p>
      )}

      {data.activeGame && (
        <ActiveGameCard
          activeGame={data.activeGame}
          data={data}
          onRefresh={onRefresh}
        />
      )}

      {data.polls.map((poll) => (
        <LivePollCard key={poll.id} poll={poll} onRefresh={onRefresh} />
      ))}

      <SecretMissionCard
        nickname={data.self.nickname}
        secretMission={data.self.secretMission}
        missionCompleted={data.self.missionCompleted}
        missionsUnlocked={data.self.missionsUnlocked}
        onToggleComplete={onToggleMission}
      />

      {/* Games Lineup */}
      <div className="rounded-2xl bg-white border border-[#E5E7EB] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#F3F4F6] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gamepad2 className="h-4 w-4 text-[#0E2A1F]" />
            <span className="text-xs font-semibold text-[#111827]">
              Picnic Games ({data.gamesLibrary.length})
            </span>
          </div>
        </div>
        <div className="divide-y divide-[#F3F4F6]">
          {data.gamesLibrary.map((g, idx) => (
            <div key={g.id} className="px-4 py-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-sm text-[#111827]">
                  <span className="font-mono text-xs text-[#9CA3AF] mr-2">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  {g.name}
                </p>
                <span className="shrink-0 rounded-full bg-[#F4F5F6] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563] capitalize">
                  {g.format}
                </span>
              </div>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                {g.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
