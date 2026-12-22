"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  Disc3,
  ExternalLink,
  Eye,
  Gamepad2,
  Lock,
  Moon,
  Play,
  ShieldAlert,
  Shuffle,
  Skull,
  Sparkles,
  Sun,
  Trophy,
  Zap,
} from "lucide-react";
import type {
  ActiveGamePublicDTO,
  GuestDashboardDTO,
  MafiaRole,
} from "@/lib/types";
import {
  CHARADES_TURN_SECONDS,
  getVoteDurationSeconds,
  IMPOSTOR_LAST_SHOT_SECONDS,
  isAutoPilotVotingGame,
  MAFIA_DAY_VOTE_SECONDS,
  MAFIA_NIGHT_SECONDS,
  MAFIA_PEEK_SECONDS,
  TRIVIA_RACE_SECONDS,
} from "@/lib/game-autopilot";
import { SecretMissionCard } from "@/components/guest/SecretMissionCard";
import { LivePollCard } from "@/components/guest/LivePollCard";
import { MiniConfettiBurst } from "@/components/guest/MiniConfettiBurst";
import { AnimatedScore } from "@/components/guest/AnimatedScore";
import { RevealReactionsBar } from "@/components/guest/RevealReactionsBar";

const MAFIA_POWER: Record<MafiaRole, string> = {
  Mafia:
    "Blend in by day. Quietly eliminate one villager each night with your partner.",
  Doctor: "Each night, protect one player from elimination (+10 pts per save!).",
  Detective:
    "Each night, inspect one player to learn if they are Mafia (+5 pts per catch!).",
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
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F5F0] border border-[#E7E3DA] px-2 py-0.5 text-[11px] font-mono font-semibold text-[#0E2A1F] tabular-nums">
      <svg className="h-4 w-4 -rotate-90" viewBox="0 0 24 24" aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r={radius}
          fill="none"
          stroke="#E7E3DA"
          strokeWidth="2.5"
        />
        <circle
          cx="12"
          cy="12"
          r={radius}
          fill="none"
          stroke={secsLeft <= 5 ? "#DC2626" : "#0E2A1F"}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
        />
      </svg>
      <span className={secsLeft <= 5 ? "text-red-600" : ""}>
        {secsLeft >= 60
          ? `${Math.floor(secsLeft / 60)}:${String(secsLeft % 60).padStart(2, "0")}`
          : `${secsLeft}s`}
      </span>
    </span>
  );
}

function shuffleIndices(len: number): number[] {
  const arr = Array.from({ length: len }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function CruiseDeckCard({
  prompts,
}: {
  prompts: ActiveGamePublicDTO["game"]["prompts"];
}) {
  const [deck, setDeck] = useState<{ order: number[]; cursor: number }>(() => ({
    order: shuffleIndices(prompts.length),
    cursor: 0,
  }));

  const safeLen = prompts.length;
  if (safeLen === 0) return null;

  const activeOrder =
    deck.order.length === safeLen ? deck.order : shuffleIndices(safeLen);
  const currentIdx = activeOrder[deck.cursor % safeLen] ?? 0;
  const card = prompts[currentIdx];
  const displayPos = (deck.cursor % safeLen) + 1;

  if (!card) return null;

  function nextCard() {
    setDeck((prev) => {
      const order =
        prev.order.length === safeLen ? prev.order : shuffleIndices(safeLen);
      const nextCursor = prev.cursor + 1;
      if (nextCursor >= safeLen) {
        const reshuffled = shuffleIndices(safeLen);
        if (reshuffled.length > 1 && reshuffled[0] === order[order.length - 1]) {
          [reshuffled[0], reshuffled[1]] = [reshuffled[1], reshuffled[0]];
        }
        return { order: reshuffled, cursor: 0 };
      }
      return { order, cursor: nextCursor };
    });
  }

  function reshuffleDeck() {
    setDeck((prev) => {
      const lastShown = prev.order[prev.cursor % Math.max(1, prev.order.length)];
      const fresh = shuffleIndices(safeLen);
      if (fresh.length > 1 && fresh[0] === lastShown) {
        [fresh[0], fresh[1]] = [fresh[1], fresh[0]];
      }
      return { order: fresh, cursor: 0 };
    });
  }

  return (
    <div className="space-y-3">
      <AnimatePresence mode="wait">
        <motion.div
          key={card.id}
          initial={{ opacity: 0, x: 24, rotate: 1.5 }}
          animate={{ opacity: 1, x: 0, rotate: 0 }}
          exit={{ opacity: 0, x: -24, rotate: -1.5 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-2xl bg-[#0E2A1F] text-white p-5 min-h-[150px] flex flex-col justify-between shadow-sm"
        >
          <div className="flex items-center justify-between text-xs text-emerald-300 font-medium">
            <span className="inline-flex items-center gap-1">
              <Zap className="h-3.5 w-3.5" />
              Circle Card {displayPos} / {safeLen}
            </span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] capitalize text-white/80">
              {card.tag}
            </span>
          </div>
          <p className="font-display text-lg font-bold leading-snug py-3">
            “{card.text}”
          </p>
          <p className="text-[11px] text-white/60">
            Zero repeats until you finish the deck.
          </p>
        </motion.div>
      </AnimatePresence>

      <div className="flex gap-2">
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={nextCard}
          className="flex-1 h-11 rounded-xl bg-[#0E2A1F] text-white text-xs font-semibold cursor-pointer"
        >
          Next Card →
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={reshuffleDeck}
          className="h-11 px-4 rounded-xl bg-[#F7F5F0] border border-[#E7E3DA] text-[#0E2A1F] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Shuffle className="h-3.5 w-3.5" />
          Reshuffle
        </motion.button>
      </div>
    </div>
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
  const [holding, setHolding] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const firedKeyRef = useRef<string | null>(null);
  const advanceRetriesRef = useRef(0);
  const [optimisticVote, setOptimisticVote] = useState<{
    roundKey: string;
    serverChoice: string | null;
    choice: string;
  } | null>(null);
  const [optimisticReadyKey, setOptimisticReadyKey] = useState<string | null>(
    null
  );
  const [voteError, setVoteError] = useState("");
  const [suspenseActive, setSuspenseActive] = useState(false);
  const prevRevealedRef = useRef(activeGame.isRevealed);
  const prevSrKeyRef = useRef(`${activeGame.sessionId}:${activeGame.roundNumber}`);

  const showPrivateCard = holding || pinned;
  const { game } = activeGame;
  const isVotingGame = isAutoPilotVotingGame(game.slug);
  const roundKey = `${activeGame.sessionId}:${activeGame.roundNumber}:${
    activeGame.impostorPhase ?? ""
  }:${activeGame.mafiaState?.phase ?? ""}:${
    activeGame.charadesState?.status ?? ""
  }:${activeGame.triviaState?.status ?? ""}:${
    activeGame.triviaState?.myCurrentQuestionIndex ?? 0
  }`;
  const selectedChoice =
    optimisticVote?.roundKey === roundKey &&
    optimisticVote.serverChoice === activeGame.myChoice
      ? optimisticVote.choice
      : activeGame.myChoice;
  const checkedInCrew = data.attendees.filter((a) => Boolean(a.checkedInAt));
  const voteCrew = checkedInCrew.length > 0 ? checkedInCrew : data.attendees;

  const isImpostorLastShot =
    game.slug === "impostor" && activeGame.impostorPhase === "last_shot";
  const isMafiaZeroHost = game.slug === "mafia" && Boolean(activeGame.mafiaState);
  const isCharadesZeroHost =
    game.slug === "charades" && Boolean(activeGame.charadesState);
  const isTriviaRace =
    game.slug === "lagos_trivia" && Boolean(activeGame.triviaState);

  const activeDeadline = isMafiaZeroHost
    ? activeGame.mafiaState?.phaseEndsAt ?? null
    : isCharadesZeroHost && activeGame.charadesState?.status === "acting"
    ? activeGame.charadesState?.turnEndsAt ?? null
    : isTriviaRace && activeGame.triviaState?.status === "racing"
    ? activeGame.triviaState?.raceEndsAt ?? null
    : isVotingGame
    ? !activeGame.isRevealed
      ? activeGame.roundEndsAt
      : activeGame.autoAdvanceAt
    : null;

  const deadlineMs = activeDeadline ? Date.parse(activeDeadline) : NaN;
  const shouldTick =
    Boolean(activeDeadline) &&
    !Number.isNaN(deadlineMs) &&
    (isMafiaZeroHost || isCharadesZeroHost || isTriviaRace || activeGame.autoPilot);
  const remainingMs =
    shouldTick && nowMs !== null ? Math.max(0, deadlineMs - nowMs) : null;

  const advancePhase:
    | "voting"
    | "revealed"
    | "last_shot"
    | "mafia"
    | "charades"
    | "trivia" = isMafiaZeroHost
    ? "mafia"
    : isCharadesZeroHost
    ? "charades"
    : isTriviaRace
    ? "trivia"
    : isImpostorLastShot
    ? "last_shot"
    : !activeGame.isRevealed
    ? "voting"
    : "revealed";
  const targetFireKey = `${activeGame.sessionId}:${activeGame.roundNumber}:${advancePhase}:${activeDeadline ?? ""}`;

  useEffect(() => {
    if (!shouldTick) return;
    const initTimer = window.setTimeout(() => setNowMs(Date.now()), 0);
    const interval = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, [shouldTick, activeDeadline]);

  useEffect(() => {
    if (!shouldTick || remainingMs === null || remainingMs > 0) return;
    if (firedKeyRef.current === targetFireKey) return;
    const jitterMs = 40 + Math.floor(Math.random() * 160);
    let retryTimer: number | undefined;
    const timer = window.setTimeout(async () => {
      if (firedKeyRef.current === targetFireKey) return;
      firedKeyRef.current = targetFireKey;
      try {
        const res = await fetch("/api/games/advance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: activeGame.sessionId,
            roundNumber: activeGame.roundNumber,
            phase: advancePhase,
          }),
        });
        if (res.status === 409 && advanceRetriesRef.current < 4) {
          advanceRetriesRef.current += 1;
          retryTimer = window.setTimeout(() => {
            firedKeyRef.current = null;
            setNowMs(Date.now());
          }, 650);
          return;
        }
        advanceRetriesRef.current = 0;
        await onRefresh();
      } catch {
        firedKeyRef.current = null;
      }
    }, jitterMs);
    return () => {
      window.clearTimeout(timer);
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
    };
  }, [
    activeGame.roundNumber,
    activeGame.sessionId,
    advancePhase,
    onRefresh,
    remainingMs,
    shouldTick,
    targetFireKey,
  ]);

  async function submitChoice(choice: string, withHaptic = false) {
    const isReadyNext = choice === "round:ready_next";
    const isForceAction =
      choice === "round:force_reveal" || choice === "mafia:force_advance";
    if (
      activeGame.isRevealed &&
      !isReadyNext &&
      !isCharadesZeroHost &&
      !isMafiaZeroHost &&
      !isTriviaRace
    ) {
      return;
    }
    if (isReadyNext) {
      setOptimisticReadyKey(roundKey);
    } else if (!isForceAction) {
      setOptimisticVote({
        roundKey,
        serverChoice: activeGame.myChoice,
        choice,
      });
    }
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
        if (isReadyNext) {
          setOptimisticReadyKey(null);
        } else if (!isForceAction) {
          setOptimisticVote(null);
        }
        setVoteError(json.error ?? "Could not save your move. Try again.");
        return;
      }
      await onRefresh();
    } catch {
      if (isReadyNext) {
        setOptimisticReadyKey(null);
      } else if (!isForceAction) {
        setOptimisticVote(null);
      }
      setVoteError("Network error while saving your move.");
    } finally {
      setSubmitting(false);
    }
  }

  const ringTotalSeconds = isImpostorLastShot
    ? IMPOSTOR_LAST_SHOT_SECONDS
    : isCharadesZeroHost
    ? CHARADES_TURN_SECONDS
    : isTriviaRace
    ? activeGame.triviaState?.raceDurationSeconds ?? TRIVIA_RACE_SECONDS
    : isMafiaZeroHost
    ? activeGame.mafiaState?.phase === "peek"
      ? MAFIA_PEEK_SECONDS
      : activeGame.mafiaState?.phase === "night"
      ? MAFIA_NIGHT_SECONDS
      : MAFIA_DAY_VOTE_SECONDS
    : getVoteDurationSeconds(game.slug);

  // Unpopular Opinions minority/deadlock calculation
  const wyrTally =
    game.slug === "would_you_rather" && activeGame.isRevealed
      ? activeGame.tally ?? []
      : [];
  const wyrA = wyrTally.find((r) => r.key === "A");
  const wyrB = wyrTally.find((r) => r.key === "B");
  const wyrCallout = (() => {
    if (!wyrA || !wyrB || wyrA.count + wyrB.count === 0) return null;
    if (wyrA.count === wyrB.count) {
      return "50/50 Deadlock! Both sides get 45s to defend their stance!";
    }
    const minority = wyrA.count < wyrB.count ? wyrA : wyrB;
    const names = (minority.voterNames ?? []).join(", ");
    return names
      ? `${names} — 45s to explain yourselves!`
      : "Minority side — 45s to explain yourselves!";
  })();

  const isImpostorSelf = Boolean(activeGame.impostorCard?.isImpostor);
  const isMafiaNight =
    isMafiaZeroHost && activeGame.mafiaState?.phase === "night";
  const isMafiaDay =
    isMafiaZeroHost && activeGame.mafiaState?.phase === "day_vote";
  const showReactionsBar =
    (!suspenseActive && activeGame.isRevealed && isVotingGame) ||
    activeGame.mafiaState?.phase === "game_over" ||
    activeGame.charadesState?.status === "match_over" ||
    activeGame.triviaState?.status === "match_over";

  useEffect(() => {
    const srKey = `${activeGame.sessionId}:${activeGame.roundNumber}`;
    const wasSameRound = prevSrKeyRef.current === srKey;
    const wasRevealed = prevRevealedRef.current;
    prevSrKeyRef.current = srKey;
    prevRevealedRef.current = activeGame.isRevealed;

    if (
      wasSameRound &&
      !wasRevealed &&
      activeGame.isRevealed &&
      isVotingGame
    ) {
      const startTimer = window.setTimeout(() => setSuspenseActive(true), 0);
      const endTimer = window.setTimeout(() => setSuspenseActive(false), 850);
      return () => {
        window.clearTimeout(startTimer);
        window.clearTimeout(endTimer);
      };
    }
    return undefined;
  }, [activeGame.isRevealed, activeGame.roundNumber, activeGame.sessionId, isVotingGame]);

  return (
    <motion.div
      key={`${activeGame.sessionId}-${activeGame.roundNumber}-${activeGame.isRevealed}-${activeGame.impostorPhase ?? ""}-${activeGame.mafiaState?.phase ?? ""}-${activeGame.charadesState?.status ?? ""}-${activeGame.triviaState?.status ?? ""}`}
      initial={{ opacity: 0, y: 8, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={`relative rounded-2xl border p-5 space-y-4 shadow-sm transition-colors duration-500 ${
        isMafiaNight
          ? "bg-[#0B132B] text-white border-indigo-400/35"
          : "bg-white text-[#111827] border-[#0E2A1F]/20"
      }`}
    >
      {((!suspenseActive && activeGame.isRevealed) ||
        activeGame.mafiaState?.phase === "game_over" ||
        activeGame.charadesState?.status === "match_over" ||
        activeGame.triviaState?.status === "match_over") && (
        <MiniConfettiBurst
          triggerKey={`${activeGame.sessionId}-${activeGame.roundNumber}-${activeGame.charadesState?.status ?? activeGame.triviaState?.status ?? "rev"}`}
        />
      )}

      <div className="flex items-center justify-between gap-2">
        {isMafiaNight ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/25 border border-indigo-400/40 text-indigo-100 px-3 py-1 text-xs font-semibold">
            <Moon className="h-3.5 w-3.5 text-amber-300" />
            Night Phase
          </span>
        ) : isMafiaDay ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 px-3 py-1 text-xs font-semibold">
            <Sun className="h-3.5 w-3.5 text-amber-600" />
            Daylight · Debate
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-[#0E2A1F] px-3 py-1 text-xs font-semibold">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Live Game
          </span>
        )}
        <div className="flex items-center gap-2">
          {remainingMs !== null &&
            (!activeGame.isRevealed || isTriviaRace) &&
            activeGame.triviaState?.status !== "match_over" && (
              <CountdownRing
                remainingMs={remainingMs}
                totalSeconds={ringTotalSeconds}
              />
            )}
          {isVotingGame && !isImpostorLastShot && (
            <span className="text-xs font-medium text-[#6B7280] tabular-nums">
              {activeGame.totalResponses} / {activeGame.eligibleVoters}
            </span>
          )}
          {isMafiaZeroHost &&
            activeGame.mafiaState &&
            activeGame.mafiaState.phase !== "game_over" && (
              <span
                className={`text-xs font-medium tabular-nums ${
                  isMafiaNight ? "text-indigo-200" : "text-[#6B7280]"
                }`}
              >
                {activeGame.mafiaState.submittedCount} /{" "}
                {activeGame.mafiaState.totalNeeded}
              </span>
            )}
        </div>
      </div>

      <div>
        <h2
          className={`font-display text-xl font-bold tracking-tight ${
            isMafiaNight ? "text-white" : "text-[#111827]"
          }`}
        >
          {game.name}
        </h2>
        <p
          className={`text-xs mt-1 leading-relaxed ${
            isMafiaNight ? "text-indigo-200/85" : "text-[#6B7280]"
          }`}
        >
          {game.instructions}
        </p>

        {suspenseActive && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-3 rounded-xl bg-[#0E2A1F] text-white px-4 py-3 text-center flex items-center justify-center gap-2"
          >
            <Sparkles className="h-4 w-4 text-amber-300 animate-spin" />
            <span className="font-display text-sm font-bold tracking-wide">
              Revealing results...
            </span>
          </motion.div>
        )}
        {voteError && (
          <p className="mt-2 text-xs font-medium text-red-600" role="alert">
            {voteError}
          </p>
        )}
      </div>

      {/* 0. Impostor (Undercover) */}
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
                    {activeGame.impostorCard.categoryHint && (
                      <p className="inline-flex rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
                        Category Hint: {activeGame.impostorCard.categoryHint}
                      </p>
                    )}
                    <p className="text-xs text-white/90">
                      Listen to everyone&apos;s 1-word clues and vote with the
                      group!
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-white text-[#0E2A1F] p-4 space-y-1 text-center">
                    <p className="text-[11px] font-semibold text-[#6B7280]">
                      Secret Word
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
                Dealing this round&apos;s cards...
              </p>
            )}
          </div>

          {isImpostorLastShot ? (
            <div className="rounded-2xl bg-[#FBF7EE] border-2 border-amber-400 p-4 space-y-3 text-center">
              <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
                Last-Shot Guess (+5 pts)
              </p>
              <p className="font-display text-lg font-bold text-[#111827]">
                Caught:{" "}
                {(activeGame.caughtImpostorNames ?? []).join(" & ") ||
                  "Impostor"}
              </p>
              <p className="text-xs text-[#4B5563]">
                {isImpostorSelf
                  ? "Shout your ONE guess for the secret word out loud right now!"
                  : "Listen to their guess — did they nail the secret word?"}
              </p>
              {!isImpostorSelf && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    disabled={submitting}
                    onClick={() => void submitChoice("last_shot:yes", true)}
                    className={`h-11 rounded-xl text-xs font-bold border cursor-pointer ${
                      activeGame.myLastShotVote === "yes"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-white text-emerald-800 border-emerald-300"
                    }`}
                  >
                    They Nailed It (+5)
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    disabled={submitting}
                    onClick={() => void submitChoice("last_shot:no", true)}
                    className={`h-11 rounded-xl text-xs font-bold border cursor-pointer ${
                      activeGame.myLastShotVote === "no"
                        ? "bg-red-600 text-white border-red-600"
                        : "bg-white text-red-700 border-red-200"
                    }`}
                  >
                    Wrong Guess
                  </motion.button>
                </div>
              )}
              {activeGame.lastShotCounts && (
                <p className="text-[11px] font-mono text-[#6B7280]">
                  Votes: {activeGame.lastShotCounts.yes} Yes ·{" "}
                  {activeGame.lastShotCounts.no} No (
                  {activeGame.lastShotCounts.totalNonImpostors} civilians)
                </p>
              )}
            </div>
          ) : !activeGame.isRevealed ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#4B5563]">
                Who do you think the Impostor is?
              </p>
              <div className="grid grid-cols-2 gap-2">
                {voteCrew.map((person) => {
                  const selected = selectedChoice === person.id;
                  return (
                    <motion.button
                      key={person.id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      disabled={submitting}
                      onClick={() => void submitChoice(person.id, true)}
                      className={`min-h-11 rounded-xl px-3 py-2 text-xs font-semibold border text-left flex items-center justify-between gap-1.5 cursor-pointer transition ${
                        selected
                          ? "bg-[#0E2A1F] text-white border-[#0E2A1F]"
                          : "bg-[#F7F5F0] text-[#111827] border-[#E7E3DA] hover:border-[#0E2A1F]/40"
                      }`}
                    >
                      <span className="truncate">{person.displayName}</span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </motion.button>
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
                    className="relative rounded-xl bg-[#F7F5F0] border border-[#E7E3DA] overflow-hidden px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold"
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
                ? "Who Said It?"
                : `Prompt ${activeGame.promptIndex + 1} of ${Math.max(
                    1,
                    activeGame.totalPrompts
                  )}`}
            </p>
            <p className="font-display text-lg font-bold leading-snug">
              {game.slug === "who_said_it"
                ? `“${activeGame.currentPrompt?.text ?? "Waiting for quote..."}”`
                : activeGame.currentPrompt?.text ?? "Ready!"}
            </p>
          </div>

          {!activeGame.isRevealed ? (
            <div className="grid grid-cols-2 gap-2">
              {voteCrew.map((person) => {
                const selected = selectedChoice === person.id;
                return (
                  <motion.button
                    key={person.id}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    disabled={submitting}
                    onClick={() => void submitChoice(person.id, true)}
                    className={`min-h-11 rounded-xl px-3 py-2 text-xs font-semibold border text-left flex items-center justify-between gap-1.5 cursor-pointer transition ${
                      selected
                        ? "bg-[#0E2A1F] text-white border-[#0E2A1F]"
                        : "bg-[#F7F5F0] text-[#111827] border-[#E7E3DA] hover:border-[#0E2A1F]/40"
                    }`}
                  >
                    <span className="truncate">{person.displayName}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </motion.button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5">
              {game.slug === "who_said_it" && activeGame.revealedAuthorName && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-[#0E2A1F] p-3.5 space-y-0.5">
                  <p className="font-display text-base font-bold">
                    Said by: {activeGame.revealedAuthorName}
                  </p>
                  {activeGame.whoSaidItSource && (
                    <p className="text-[11px] font-medium text-emerald-800">
                      Source:{" "}
                      {activeGame.whoSaidItSource === "group_chat"
                        ? "Flux WhatsApp Group Chat"
                        : "Secret RSVP Fun Fact"}
                    </p>
                  )}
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
                    className="relative rounded-xl bg-[#F7F5F0] border border-[#E7E3DA] overflow-hidden px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold"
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

      {/* 1b. Who Dropped This Track? (with Spotify 30s Embed Preview) */}
      {game.slug === "who_dropped_track" && (
        <div className="space-y-3">
          <p className="text-[11px] font-medium text-[#4B5563] bg-[#FBF7EE] border border-amber-200/80 rounded-lg px-3 py-1.5 text-center">
            Only the Bluetooth speaker phone taps Play — everyone else listen &amp; vote!
          </p>
          {activeGame.currentTrack?.spotifyTrackId ? (
            <iframe
              title={`${activeGame.currentTrack.title} preview`}
              src={`https://open.spotify.com/embed/track/${activeGame.currentTrack.spotifyTrackId}?utm_source=generator&theme=0`}
              width="100%"
              height="80"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="rounded-xl border border-[#E7E3DA]"
            />
          ) : (
            <div className="rounded-xl bg-[#0E2A1F] text-white p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-12 w-12 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                  <Disc3 className="h-5 w-5 text-emerald-300" />
                </div>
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
          )}

          {!activeGame.isRevealed ? (
            <div className="grid grid-cols-2 gap-2">
              {voteCrew.map((person) => {
                const selected = selectedChoice === person.id;
                return (
                  <motion.button
                    key={person.id}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    disabled={submitting}
                    onClick={() => void submitChoice(person.id, true)}
                    className={`min-h-11 rounded-xl px-3 py-2 text-xs font-semibold border text-left flex items-center justify-between gap-1.5 cursor-pointer transition ${
                      selected
                        ? "bg-[#0E2A1F] text-white border-[#0E2A1F]"
                        : "bg-[#F7F5F0] text-[#111827] border-[#E7E3DA] hover:border-[#0E2A1F]/40"
                    }`}
                  >
                    <span className="truncate">{person.displayName}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </motion.button>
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
                    className="relative rounded-xl bg-[#F7F5F0] border border-[#E7E3DA] overflow-hidden px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold"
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

      {/* 2. Unpopular Opinions & Hot Takes (with voter names + minority/deadlock callout) */}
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
            const selected = selectedChoice === letter;
            const row = activeGame.tally?.find((t) => t.key === letter);
            const pct =
              activeGame.isRevealed && activeGame.totalResponses > 0 && row
                ? Math.round((row.count / activeGame.totalResponses) * 100)
                : 0;

            return (
              <motion.button
                key={letter}
                type="button"
                whileTap={!activeGame.isRevealed ? { scale: 0.98 } : undefined}
                disabled={submitting || activeGame.isRevealed}
                onClick={() => void submitChoice(letter, true)}
                className={`relative w-full min-h-13 rounded-xl border text-left overflow-hidden transition ${
                  selected
                    ? "border-[#0E2A1F] bg-white ring-2 ring-[#0E2A1F]"
                    : "border-[#E7E3DA] bg-[#F7F5F0]"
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
                <div className="relative z-10 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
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
                  {activeGame.isRevealed &&
                    row?.voterNames &&
                    row.voterNames.length > 0 && (
                      <p className="text-[11px] font-medium text-[#4B5563]">
                        {row.voterNames.join(", ")}
                      </p>
                    )}
                </div>
              </motion.button>
            );
          })}

          {activeGame.isRevealed && wyrCallout && (
            <div className="rounded-xl bg-[#FBF7EE] border border-amber-300/80 px-3.5 py-2.5 text-xs font-semibold text-amber-900 text-center">
              {wyrCallout}
            </div>
          )}
        </div>
      )}

      {/* 3. Two Truths & a Lie (Zero-Host Speaker Secret Lie View) */}
      {game.slug === "two_truths" && (
        <div className="space-y-3">
          <div
            className={`rounded-xl p-4 flex items-center justify-between ${
              activeGame.isSpotlightMe
                ? "bg-[#FBF7EE] border-2 border-amber-400 text-[#111827]"
                : "bg-[#0E2A1F] text-white"
            }`}
          >
            <div>
              <p
                className={`text-xs font-semibold ${
                  activeGame.isSpotlightMe
                    ? "text-amber-800"
                    : "text-emerald-300"
                }`}
              >
                {activeGame.isSpotlightMe
                  ? "YOU'RE ON THE HOT SEAT!"
                  : "On the Hot Seat"}
              </p>
              <p className="font-display text-lg font-bold">
                {activeGame.spotlightGuestName ?? "Picking next speaker..."}
              </p>
              {activeGame.isSpotlightMe && !activeGame.isRevealed && (
                <p className="text-xs text-[#4B5563] mt-1">
                  Tell your 3 stories out loud, then secretly lock your LIE
                  below:
                </p>
              )}
            </div>
            <Zap
              className={`h-5 w-5 shrink-0 ${
                activeGame.isSpotlightMe ? "text-amber-600" : "text-emerald-300"
              }`}
            />
          </div>

          {!activeGame.isRevealed ? (
            <div className="space-y-2">
              {activeGame.isSpotlightMe &&
                !activeGame.speakerLieLocked &&
                activeGame.totalResponses >=
                  Math.max(1, Math.ceil(activeGame.eligibleVoters / 2)) && (
                  <p className="rounded-xl bg-amber-100 border border-amber-300 px-3 py-2 text-xs font-bold text-amber-900 text-center animate-pulse">
                    The crew is waiting — tap your secret LIE now!
                  </p>
                )}
              {!activeGame.isSpotlightMe && (
                <p className="text-[11px] font-medium text-[#6B7280]">
                  {activeGame.speakerLieLocked
                    ? "Speaker locked their lie — vote which one is cap!"
                    : "Waiting for speaker to lock their secret lie (you can vote anytime)..."}
                </p>
              )}
              <div className="grid grid-cols-3 gap-2">
                {["1", "2", "3"].map((num) => {
                  const selected = selectedChoice === num;
                  return (
                    <motion.button
                      key={num}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      disabled={submitting}
                      onClick={() => void submitChoice(num, true)}
                      className={`h-12 rounded-xl border font-semibold text-sm cursor-pointer transition ${
                        selected
                          ? activeGame.isSpotlightMe
                            ? "bg-amber-600 text-white border-amber-600"
                            : "bg-[#0E2A1F] text-white border-[#0E2A1F]"
                          : "bg-[#F7F5F0] text-[#111827] border-[#E7E3DA]"
                      }`}
                    >
                      {activeGame.isSpotlightMe
                        ? `My Lie: #${num}`
                        : `Lie #${num}`}
                    </motion.button>
                  );
                })}
              </div>
              {activeGame.isSpotlightMe && activeGame.speakerLieLocked && (
                <p className="text-xs font-semibold text-emerald-700 text-center">
                  Secret lie locked ✓ — wait for the crew to vote!
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {activeGame.revealedCorrectChoice && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-[#0E2A1F] p-3 font-semibold text-sm">
                  The lie was Statement #{activeGame.revealedCorrectChoice}.
                  {!activeGame.isSpotlightMe &&
                  activeGame.myChoice === activeGame.revealedCorrectChoice
                    ? " You got it (+10 pts)!"
                    : ""}
                </div>
              )}
              {(activeGame.tally ?? []).map((row) => (
                <div
                  key={row.key}
                  className="rounded-xl bg-[#F7F5F0] border border-[#E7E3DA] px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold"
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

      {/* 4. Zero-Host App-Moderated Mafia */}
      {game.slug === "mafia" && (
        <div className="space-y-3">
          {/* Private Role Card */}
          <div
            className={`rounded-xl text-white p-4 space-y-3 select-none touch-none transition-colors duration-500 ${
              isMafiaNight
                ? "bg-indigo-950/90 border border-indigo-400/35"
                : "bg-[#0E2A1F]"
            }`}
            onPointerDown={() => setHolding(true)}
            onPointerUp={() => setHolding(false)}
            onPointerLeave={() => setHolding(false)}
            onPointerCancel={() => setHolding(false)}
          >
            <div className="flex items-center justify-between text-xs text-white/75">
              <span
                className={`flex items-center gap-1.5 font-medium ${
                  isMafiaNight ? "text-indigo-200" : "text-emerald-300"
                }`}
              >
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
                  {activeGame.mafiaState?.myMafiaPartnerNames &&
                    activeGame.mafiaState.myMafiaPartnerNames.length > 0 && (
                      <p className="text-xs font-semibold text-red-700 pt-1">
                        Your Mafia partner:{" "}
                        {activeGame.mafiaState.myMafiaPartnerNames.join(", ")}
                      </p>
                    )}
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
                {data.self.checkedInAt
                  ? "You joined mid-match — sit back and watch until the next game!"
                  : "Check in at the park to get dealt a role."}
              </p>
            )}
          </div>

          {activeGame.mafiaState && (
            <div className="space-y-3">
              {/* Detective Private Clues */}
              {activeGame.mafiaState.myDetectiveClues.length > 0 && (
                <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 space-y-1">
                  <p className="text-[11px] font-bold text-indigo-800 uppercase tracking-wide">
                    Detective Case File (Private)
                  </p>
                  {activeGame.mafiaState.myDetectiveClues.map((clue, i) => (
                    <p key={i} className="text-xs text-[#111827]">
                      Night {clue.dayNumber}:{" "}
                      <strong>{clue.targetName}</strong> is{" "}
                      <span
                        className={
                          clue.isMafia
                            ? "font-bold text-red-600"
                            : "font-bold text-emerald-700"
                        }
                      >
                        {clue.isMafia ? "MAFIA" : "Innocent"}
                      </span>
                    </p>
                  ))}
                </div>
              )}

              {/* Phase Body */}
              {activeGame.mafiaState.phase === "peek" && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  disabled={
                    submitting || activeGame.mafiaState.myActionSubmitted
                  }
                  onClick={() => void submitChoice("mafia:ready", true)}
                  className={`w-full h-11 rounded-xl text-xs font-bold cursor-pointer ${
                    activeGame.mafiaState.myActionSubmitted
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-[#0E2A1F] text-white"
                  }`}
                >
                  {activeGame.mafiaState.myActionSubmitted
                    ? "Ready ✓ — Waiting for everyone..."
                    : "I've Seen My Role — Start Night 1"}
                </motion.button>
              )}

              {activeGame.mafiaState.phase === "night" && (
                <div className="space-y-2">
                  <div className="rounded-xl bg-[#111827] text-white p-3 text-xs space-y-0.5">
                    <p className="font-bold text-emerald-300">
                      Night {activeGame.mafiaState.dayNumber} · Silent Action
                    </p>
                    <p className="text-white/80">
                      {!activeGame.mafiaState.isAlive
                        ? "You were eliminated — stay quiet and watch!"
                        : activeGame.mySecretRole === "Mafia"
                        ? "Tap 1 player to eliminate tonight."
                        : activeGame.mySecretRole === "Doctor"
                        ? "Tap 1 player to save tonight."
                        : activeGame.mySecretRole === "Detective"
                        ? "Tap 1 player to investigate tonight."
                        : "Tap your #1 suspect so Mafia can't spot who's awake — sharpest Villager gets crowned at Game Over!"}
                    </p>
                  </div>
                  {activeGame.mafiaState.partnerNightHint && (
                    <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-800">
                      Partner whisper:{" "}
                      {activeGame.mafiaState.partnerNightHint.partnerName}{" "}
                      targeted{" "}
                      {activeGame.mafiaState.partnerNightHint.targetName}
                    </div>
                  )}
                  {activeGame.mafiaState.isAlive &&
                    (activeGame.mafiaState.myActionSubmitted ? (
                      <p className="text-xs font-semibold text-emerald-700 text-center py-2">
                        Action locked ✓ — keep a poker face!
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {data.attendees
                          .filter((p) => {
                            if (
                              !activeGame.mafiaState?.aliveGuestIds.includes(
                                p.id
                              )
                            ) {
                              return false;
                            }
                            if (
                              activeGame.mySecretRole === "Mafia" &&
                              activeGame.mafiaState?.myMafiaPartnerIds?.includes(
                                p.id
                              )
                            ) {
                              return false;
                            }
                            if (
                              activeGame.mySecretRole !== "Doctor" &&
                              p.id === data.self.id
                            ) {
                              return false;
                            }
                            return true;
                          })
                          .map((person) => {
                            const isSelf = person.id === data.self.id;
                            const alreadyChecked =
                              activeGame.mySecretRole === "Detective" &&
                              Boolean(
                                activeGame.mafiaState?.myDetectiveClues.some(
                                  (c) => c.targetGuestId === person.id
                                )
                              );
                            return (
                              <motion.button
                                key={person.id}
                                type="button"
                                whileTap={{ scale: 0.96 }}
                                disabled={submitting}
                                onClick={() =>
                                  void submitChoice(
                                    `mafia:target:${person.id}`,
                                    true
                                  )
                                }
                                className="min-h-11 rounded-xl px-3 py-2 text-xs font-semibold border bg-[#F7F5F0] text-[#111827] border-[#E7E3DA] hover:border-[#0E2A1F]/40 text-left flex items-center justify-between gap-1.5 cursor-pointer"
                              >
                                <span className="truncate">
                                  {isSelf &&
                                  activeGame.mySecretRole === "Doctor"
                                    ? `${person.displayName} (Self-Save)`
                                    : person.displayName}
                                </span>
                                {alreadyChecked && (
                                  <span className="shrink-0 text-[10px] font-semibold text-indigo-700">
                                    Checked ✓
                                  </span>
                                )}
                              </motion.button>
                            );
                          })}
                      </div>
                    ))}
                </div>
              )}

              {activeGame.mafiaState.phase === "day_vote" && (
                <div className="space-y-2.5">
                  <div className="rounded-xl bg-[#FBF7EE] border border-amber-300 p-3.5 space-y-1">
                    <p className="text-xs font-bold text-amber-800">
                      Day {activeGame.mafiaState.dayNumber} · Dawn Report
                    </p>
                    <p className="text-sm font-semibold text-[#111827]">
                      {activeGame.mafiaState.lastDawnSummary ||
                        "Argue in real life, then vote someone out!"}
                    </p>
                  </div>
                  {activeGame.mafiaState.isAlive &&
                    (activeGame.mafiaState.myActionSubmitted ? (
                      <p className="text-xs font-semibold text-emerald-700 text-center py-2">
                        Day vote locked ✓ — waiting for the rest...
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {data.attendees
                          .filter(
                            (p) =>
                              activeGame.mafiaState?.aliveGuestIds.includes(
                                p.id
                              ) && p.id !== data.self.id
                          )
                          .map((person) => (
                            <motion.button
                              key={person.id}
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              disabled={submitting}
                              onClick={() =>
                                void submitChoice(
                                  `mafia:target:${person.id}`,
                                  true
                                )
                              }
                              className="min-h-11 rounded-xl px-3 py-2 text-xs font-semibold border bg-[#F7F5F0] text-[#111827] border-[#E7E3DA] hover:border-red-400 text-left truncate cursor-pointer"
                            >
                              Vote {person.displayName}
                            </motion.button>
                          ))}
                      </div>
                    ))}
                </div>
              )}

              {activeGame.mafiaState.phase === "game_over" && (
                <div className="rounded-2xl bg-[#0E2A1F] text-white p-5 text-center space-y-2">
                  <Trophy className="h-7 w-7 text-amber-400 mx-auto" />
                  <p className="font-display text-xl font-bold">
                    {activeGame.mafiaState.winner === "town"
                      ? "TOWN WINS!"
                      : "MAFIA WINS!"}
                  </p>
                  <p className="text-xs text-white/80">
                    {activeGame.mafiaState.lastDawnSummary}
                  </p>
                  <p className="text-[11px] text-emerald-300 font-medium">
                    Points automatically awarded (+25 survivors / +20 team /
                    bonuses)!
                  </p>
                  {activeGame.mafiaState.sharpestVillager && (
                    <p className="rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-amber-300">
                      Sharpest Villager Instinct:{" "}
                      {activeGame.mafiaState.sharpestVillager.displayName} (
                      {activeGame.mafiaState.sharpestVillager.hits} Mafia hit
                      {activeGame.mafiaState.sharpestVillager.hits === 1
                        ? ""
                        : "s"}
                      )
                    </p>
                  )}
                </div>
              )}

              {activeGame.mafiaState.phase !== "game_over" &&
                ((activeGame.mafiaState.waitingOnNames?.length ?? 0) > 0 ||
                  (activeGame.mafiaState.submittedCount >=
                    Math.ceil(activeGame.mafiaState.totalNeeded * 0.7) &&
                    activeGame.mafiaState.submittedCount <
                      activeGame.mafiaState.totalNeeded)) && (
                  <div className="pt-1 flex flex-col items-center gap-1.5">
                    {activeGame.mafiaState.waitingOnNames &&
                      activeGame.mafiaState.waitingOnNames.length > 0 && (
                        <p
                          className={`text-[11px] font-medium text-center ${
                            isMafiaNight ? "text-indigo-200" : "text-[#6B7280]"
                          }`}
                        >
                          Waiting on:{" "}
                          {activeGame.mafiaState.waitingOnNames.join(", ")}
                        </p>
                      )}
                    {activeGame.mafiaState.submittedCount >=
                      Math.ceil(activeGame.mafiaState.totalNeeded * 0.7) &&
                      activeGame.mafiaState.submittedCount <
                        activeGame.mafiaState.totalNeeded && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() =>
                            void submitChoice("mafia:force_advance", true)
                          }
                          className={`text-[11px] font-semibold underline cursor-pointer ${
                            isMafiaNight
                              ? "text-indigo-100 hover:text-white"
                              : "text-[#4B5563] hover:text-[#0E2A1F]"
                          }`}
                        >
                          Continue (someone AFK?)
                        </button>
                      )}
                  </div>
                )}

              {activeGame.mafiaState.eliminated.length > 0 && (
                <div className="rounded-xl bg-[#F7F5F0] border border-[#E7E3DA] p-3 space-y-1">
                  <p className="text-[11px] font-semibold text-[#6B7280] flex items-center gap-1">
                    <Skull className="h-3.5 w-3.5" /> Eliminated
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeGame.mafiaState.eliminated.map((e) => (
                      <span
                        key={e.guestId}
                        className="rounded-full bg-white border border-[#E7E3DA] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]"
                      >
                        {e.displayName} ({e.role})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 5. Zero-Host Charades (45s Relay + Opposing Referees + 4 Words/Actor) */}
      {isCharadesZeroHost && activeGame.charadesState && (() => {
        const cs = activeGame.charadesState;
        const wordNum = Math.min(cs.actorWordsCompleted + 1, cs.wordsPerActor);
        const winnerNames = (cs.winnerTeamIds ?? [])
          .map((id) => cs.teamProgress.find((t) => t.teamId === id)?.teamName)
          .filter(Boolean)
          .join(" & ");

        return (
          <div className="space-y-3">
            {/* Compact Team Scoreboard */}
            {cs.teamProgress.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {cs.teamProgress.map((tp) => {
                  const isActive = tp.teamId === cs.activeTeamId && cs.status !== "match_over";
                  return (
                    <div
                      key={tp.teamId}
                      className={`rounded-xl px-3 py-2 border text-xs ${
                        isActive
                          ? "bg-[#FBF7EE] border-amber-300"
                          : "bg-[#F7F5F0] border-[#E7E3DA]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#111827] truncate">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: tp.color }}
                          />
                          {tp.teamName}
                        </span>
                        <AnimatedScore
                          value={tp.score}
                          className="font-mono font-bold text-[#0E2A1F]"
                        />
                      </div>
                      <p className="text-[10px] text-[#6B7280] mt-0.5 tabular-nums">
                        {tp.wordsCompleted}/{tp.targetWords} words · {tp.actedCount}/{tp.totalMembers} acted
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {cs.isUnassigned && (
              <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-medium text-amber-800 text-center">
                Hang tight — you&apos;ll be dropped into a team once you check in!
              </p>
            )}

            {cs.status === "picking_actor" && (
              <div className="rounded-2xl bg-[#FBF7EE] border border-amber-200 p-4 text-center space-y-3">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
                  Up Next · {cs.activeTeamName}
                </p>
                {cs.nextActorName && (
                  <p className="font-display text-lg font-extrabold text-[#111827]">
                    {cs.isNextActorMe
                      ? "You're Up Next! Step Up!"
                      : `${cs.nextActorName} — Step up!`}
                  </p>
                )}
                <p className="text-xs text-[#4B5563]">
                  {cs.isMyTeamActive
                    ? `45s relay · ${cs.wordsPerActor} words this turn. Your team sees NO words — only you and the Opposing Team Referees see them!`
                    : `Get ready to referee ${cs.activeTeamName}! You'll see their secret word and tap +10 when they nail it.`}
                </p>
                {cs.isMyTeamActive && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    disabled={submitting}
                    onClick={() => void submitChoice("charades:claim", true)}
                    className="w-full h-11 rounded-xl bg-[#0E2A1F] text-white text-xs font-bold cursor-pointer"
                  >
                    I&apos;m Ready — Start 45s!
                  </motion.button>
                )}
              </div>
            )}

            {cs.status === "acting" && (
              <div className="space-y-3">
                {cs.isActorMe ? (
                  <div className="rounded-2xl bg-[#0E2A1F] text-white p-5 space-y-3 text-center">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-300">
                      <span>ACT IT OUT — NO WORDS!</span>
                      <span className="font-mono">
                        Word {wordNum} / {cs.wordsPerActor}
                      </span>
                    </div>
                    <p className="font-display text-2xl font-extrabold leading-snug py-2">
                      {cs.secretPrompt ?? "Act it out!"}
                    </p>
                    <p className="text-[11px] text-white/70">
                      Opposing team confirms +10 when your squad shouts it right!
                    </p>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      disabled={submitting}
                      onClick={() => void submitChoice("charades:skip", true)}
                      className="h-10 px-5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
                    >
                      Skip Word (Cycles to back)
                    </motion.button>
                  </div>
                ) : cs.isOpposingTeam ? (
                  <div className="space-y-2.5">
                    <div className="rounded-2xl bg-[#0E2A1F] text-white p-4 space-y-2.5 text-center">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-amber-300">
                        <span>REFEREE MODE · {cs.activeTeamName}</span>
                        <span className="font-mono">
                          Word {wordNum} / {cs.wordsPerActor}
                        </span>
                      </div>
                      <p className="text-xs text-white/70">
                        {cs.actorName ?? "Actor"} is acting:
                      </p>
                      <p className="font-display text-2xl font-extrabold leading-snug">
                        {cs.secretPrompt ?? "—"}
                      </p>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        disabled={submitting}
                        onClick={() => void submitChoice("charades:got_it", true)}
                        className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold cursor-pointer"
                      >
                        They Got It! (+10)
                      </motion.button>
                    </div>

                    {/* Opposing-Only Live Feed (NEVER shown to active team) */}
                    {(cs.opposingLiveFeed?.length ?? 0) > 0 && (
                      <div className="rounded-xl bg-[#F7F5F0] border border-[#E7E3DA] p-3 space-y-1.5">
                        <p className="text-[11px] font-semibold text-[#6B7280]">
                          Live Referee Feed (hidden from {cs.activeTeamName})
                        </p>
                        <div className="space-y-1 max-h-36 overflow-y-auto">
                          {[...(cs.opposingLiveFeed ?? [])].reverse().map((item, idx) => (
                            <div
                              key={`${item.promptText}-${idx}`}
                              className="flex items-center justify-between text-xs gap-2"
                            >
                              <span className="truncate font-medium text-[#111827]">
                                {item.outcome === "guessed" ? "✅" : "⏭️"} {item.promptText}
                              </span>
                              <span
                                className={`shrink-0 font-mono text-[11px] font-bold ${
                                  item.outcome === "guessed"
                                    ? "text-emerald-700"
                                    : "text-amber-700"
                                }`}
                              >
                                {item.outcome === "guessed" ? "+10" : "Skipped"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#F7F5F0] border border-[#E7E3DA] p-5 text-center space-y-2.5">
                    <p className="text-xs font-semibold text-[#6B7280]">
                      {cs.activeTeamName} · Word {wordNum} / {cs.wordsPerActor}
                    </p>
                    <p className="font-display text-xl font-bold text-[#111827]">
                      {cs.actorName ?? "Actor"} is on stage!
                    </p>
                    <p className="text-xs text-emerald-700 font-semibold">
                      Shout your guesses! Opposing team confirms +10 pts.
                    </p>
                  </div>
                )}
              </div>
            )}

            {cs.status === "turn_result" && (
              <div className="rounded-2xl bg-white border border-emerald-200 p-4 text-center space-y-2.5">
                <p className="font-display text-lg font-bold text-[#0E2A1F]">
                  {cs.lastOutcome === "completed_turn"
                    ? `${cs.lastActorName ?? "Actor"} crushed all ${cs.lastTurnGuessedCount ?? cs.wordsPerActor} words!`
                    : "Time's up!"}
                </p>
                <p className="text-xs font-semibold text-emerald-700">
                  {cs.lastTeamName} earned +{cs.lastTurnPoints ?? 0} pts (
                  {cs.lastTurnGuessedCount ?? 0}/{cs.wordsPerActor} words)
                </p>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  disabled={submitting}
                  onClick={() => void submitChoice("charades:next_turn", true)}
                  className="w-full h-11 rounded-xl bg-[#0E2A1F] text-white text-xs font-bold cursor-pointer"
                >
                  Next Actor / Next Team →
                </motion.button>
              </div>
            )}

            {cs.status === "match_over" && (
              <div className="rounded-2xl bg-[#0E2A1F] text-white p-5 text-center space-y-3">
                <Trophy className="h-8 w-8 text-amber-300 mx-auto" />
                <p className="font-display text-2xl font-extrabold">
                  {winnerNames ? `${winnerNames} Wins!` : "Charades Complete!"}
                </p>
                <div className="space-y-1.5 pt-1">
                  {[...cs.teamProgress]
                    .sort((a, b) => b.score - a.score)
                    .map((tp, idx) => (
                      <div
                        key={tp.teamId}
                        className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-xs"
                      >
                        <span className="font-semibold">
                          #{idx + 1} {tp.teamName}
                        </span>
                        <span className="font-mono font-bold text-emerald-300">
                          {tp.score} pts ({tp.wordsCompleted}/{tp.targetWords} words)
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* 6. Zero-Host Knowledge Rival (4-Min, 30-Q Captain Huddle Race) */}
      {isTriviaRace && activeGame.triviaState && (() => {
        const ts = activeGame.triviaState;
        const winnerNames = (ts.winnerTeamIds ?? [])
          .map((id) => ts.teams.find((t) => t.teamId === id)?.teamName)
          .filter(Boolean)
          .join(" & ");

        return (
          <div className="space-y-3">
            {ts.isUnassigned && (
              <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-medium text-amber-800 text-center">
                Hang tight — you&apos;ll be dropped into a team once you check in!
              </p>
            )}

            {/* Live Progress Pills */}
            {ts.teams.length > 0 && ts.status !== "match_over" && (
              <div className="grid grid-cols-2 gap-2">
                {ts.teams.map((t) => (
                  <div
                    key={t.teamId}
                    className={`rounded-xl px-3 py-2 border text-xs ${
                      t.finished
                        ? "bg-emerald-50 border-emerald-200"
                        : "bg-[#F7F5F0] border-[#E7E3DA]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#111827] truncate">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: t.color }}
                        />
                        {t.teamName}
                      </span>
                      {ts.status === "racing" && (
                        <span className="font-mono font-bold text-[#0E2A1F] tabular-nums">
                          {t.finished ? "DONE" : `${t.answeredCount}/${ts.totalQuestions}`}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-[#6B7280] mt-0.5 truncate">
                      {t.captainName ? `Captain: ${t.captainName}` : "Needs a Captain"}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {ts.status === "picking_captains" && (
              <div className="rounded-2xl bg-[#FBF7EE] border border-amber-200 p-4 text-center space-y-3">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
                  Huddle Up · 4-Min Race ({ts.totalQuestions} Questions)
                </p>
                <p className="text-xs text-[#4B5563] leading-relaxed">
                  Stand on opposite sides of the grass so the other team can&apos;t
                  hear you! Nominate <strong>1 Team Captain</strong> to tap answers.
                  First team to finish gets a <strong>+20 Speed Bonus</strong>!
                </p>
                {ts.myTeamId && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    disabled={submitting}
                    onClick={() =>
                      void submitChoice("trivia:claim_captain", true)
                    }
                    className={`w-full h-11 rounded-xl text-xs font-bold cursor-pointer ${
                      ts.isMyTeamCaptain
                        ? "bg-emerald-600 text-white"
                        : "bg-[#0E2A1F] text-white"
                    }`}
                  >
                    {ts.isMyTeamCaptain
                      ? "You're Team Captain ✓ (Waiting for other team)"
                      : ts.myTeamCaptainName
                      ? `Take Over as Captain (${ts.myTeamCaptainName})`
                      : "Step Up as Team Captain"}
                  </motion.button>
                )}
              </div>
            )}

            {ts.status === "racing" && (
              ts.myTeamFinished ? (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-center space-y-2">
                  <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto" />
                  <p className="font-display text-lg font-bold text-[#0E2A1F]">
                    {ts.myTeamName} Finished All {ts.totalQuestions}!
                  </p>
                  <p className="text-xs text-[#4B5563]">
                    Waiting for the other team (or the 4-min clock) to reveal the
                    winner &amp; Speed Bonus...
                  </p>
                </div>
              ) : ts.myCurrentPrompt ? (
                <div className="space-y-3">
                  <div className="rounded-xl bg-[#0E2A1F] text-white p-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium text-emerald-300">
                      <span>
                        Question {ts.myCurrentQuestionIndex + 1} of {ts.totalQuestions}
                      </span>
                      <span className="text-[10px] font-semibold">
                        {ts.isMyTeamCaptain
                          ? "YOUR TURN TO TAP"
                          : `Captain: ${ts.myTeamCaptainName ?? "—"}`}
                      </span>
                    </div>
                    <p className="font-display text-base font-bold leading-snug">
                      {ts.myCurrentPrompt.text}
                    </p>
                  </div>

                  {!ts.isMyTeamCaptain && (
                    <p className="rounded-lg bg-[#FBF7EE] border border-amber-200 px-3 py-1.5 text-[11px] font-medium text-amber-800 text-center">
                      Whisper your pick to <strong>{ts.myTeamCaptainName ?? "your Captain"}</strong>!
                    </p>
                  )}

                  <div className="space-y-2">
                    {(["A", "B", "C", "D"] as const).map((letter) => {
                      const label =
                        letter === "A"
                          ? ts.myCurrentPrompt?.optionA
                          : letter === "B"
                          ? ts.myCurrentPrompt?.optionB
                          : letter === "C"
                          ? ts.myCurrentPrompt?.optionC
                          : ts.myCurrentPrompt?.optionD;
                      if (!label) return null;
                      return (
                        <motion.button
                          key={letter}
                          type="button"
                          whileTap={ts.isMyTeamCaptain ? { scale: 0.98 } : undefined}
                          disabled={submitting || !ts.isMyTeamCaptain}
                          onClick={() => void submitChoice(letter, true)}
                          className={`w-full min-h-12 rounded-xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs font-semibold transition bg-[#F7F5F0] text-[#111827] border-[#E7E3DA] ${
                            ts.isMyTeamCaptain
                              ? "hover:border-[#0E2A1F] cursor-pointer"
                              : "opacity-85 cursor-default"
                          }`}
                        >
                          <span>
                            <span className="font-mono mr-2 opacity-80">{letter}.</span>
                            {label}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              ) : null
            )}

            {ts.status === "match_over" && (
              <div className="rounded-2xl bg-[#0E2A1F] text-white p-5 text-center space-y-3">
                <Trophy className="h-8 w-8 text-amber-300 mx-auto" />
                <p className="font-display text-2xl font-extrabold">
                  {winnerNames ? `${winnerNames} Wins!` : "Race Complete!"}
                </p>
                <div className="space-y-2 pt-1">
                  {[...ts.teams]
                    .sort((a, b) => (b.totalPoints ?? 0) - (a.totalPoints ?? 0))
                    .map((t, idx) => (
                      <div
                        key={t.teamId}
                        className="rounded-xl bg-white/10 px-3.5 py-2.5 text-left space-y-0.5"
                      >
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span>
                            #{idx + 1} {t.teamName}
                          </span>
                          <AnimatedScore
                            value={t.totalPoints ?? 0}
                            suffix=" pts"
                            className="font-mono text-emerald-300"
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-white/75">
                          <span>
                            {t.correctCount ?? 0}/{ts.totalQuestions} correct
                            {t.finished ? " · Finished" : " · Time expired"}
                          </span>
                          {t.speedBonus && (
                            <span className="rounded-full bg-amber-400/20 text-amber-300 px-2 py-0.5 text-[10px] font-bold">
                              +20 Speed Bonus
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* 7. Circle Real Talk (Zero-Repeat Shuffled Deck) */}
      {game.slug === "real_talk_swap" && (
        <CruiseDeckCard prompts={game.prompts} />
      )}

      {/* Social Nudge + AFK Force Reveal (Voting Games Pre-Reveal) */}
      {isVotingGame &&
        !isImpostorLastShot &&
        !activeGame.isRevealed &&
        ((activeGame.waitingOnNames?.length ?? 0) > 0 ||
          activeGame.canForceReveal) && (
          <div className="pt-1 flex flex-col items-center gap-1.5">
            {activeGame.waitingOnNames &&
              activeGame.waitingOnNames.length > 0 && (
                <p className="text-[11px] font-medium text-[#6B7280] text-center">
                  Waiting on: {activeGame.waitingOnNames.join(", ")}
                </p>
              )}
            {activeGame.canForceReveal && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitChoice("round:force_reveal", true)}
                className="text-[11px] font-semibold text-[#4B5563] underline hover:text-[#0E2A1F] cursor-pointer"
              >
                Reveal Now (someone AFK?)
              </button>
            )}
          </div>
        )}

      {/* Post-Reveal Footer: Majority Ready Button (talking games) or Countdown Pill (Trivia) */}
      {isVotingGame &&
        !isImpostorLastShot &&
        activeGame.isRevealed &&
        (activeGame.nextRoundReadyNeeded !== undefined ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={
              submitting ||
              Boolean(activeGame.myReadyForNext) ||
              optimisticReadyKey === roundKey
            }
            onClick={() => void submitChoice("round:ready_next", true)}
            className={`w-full h-11 rounded-xl text-xs font-bold cursor-pointer transition ${
              activeGame.myReadyForNext || optimisticReadyKey === roundKey
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-[#0E2A1F] text-white"
            }`}
          >
            {activeGame.myReadyForNext || optimisticReadyKey === roundKey
              ? `Ready ✓ (${activeGame.nextRoundReadyCount ?? 0} / ${activeGame.nextRoundReadyNeeded})`
              : `Ready for Next Round (${activeGame.nextRoundReadyCount ?? 0} / ${activeGame.nextRoundReadyNeeded})`}
          </motion.button>
        ) : (
          activeGame.autoPilot &&
          activeGame.autoAdvanceAt &&
          remainingMs !== null && (
            <div className="pt-1 flex justify-center">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#F7F5F0] border border-[#E7E3DA] px-4 py-2 text-xs font-medium text-[#4B5563] tabular-nums">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {remainingMs <= 0
                  ? "Moving on..."
                  : `Next round in ${Math.max(1, Math.ceil(remainingMs / 1000))}s...`}
              </span>
            </div>
          )
        ))}

      {/* Live Floating Emoji Reactions (shared across all phones via Realtime Broadcast) */}
      {showReactionsBar && (
        <RevealReactionsBar dark={isMafiaNight} sessionId={activeGame.sessionId} />
      )}
    </motion.div>
  );
}

function LiveStandingsCard({
  leaderboard,
}: {
  leaderboard: GuestDashboardDTO["leaderboard"];
}) {
  const [mode, setMode] = useState<"teams" | "solo">(
    leaderboard.teams.length > 0 ? "teams" : "solo"
  );

  const hasStandings =
    leaderboard.teams.length > 0 || leaderboard.individuals.length > 0;

  return (
    <div className="rounded-2xl bg-white border border-[#E7E3DA] overflow-hidden">
      <div className="px-4 py-3 border-b border-[#F3F0EA] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-600" />
          <span className="text-xs font-semibold text-[#111827]">
            Live Standings
          </span>
        </div>
        {leaderboard.teams.length > 0 && (
          <div className="flex rounded-lg bg-[#F7F5F0] p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setMode("teams")}
              className={`px-2 py-0.5 rounded-md cursor-pointer transition ${
                mode === "teams"
                  ? "bg-[#0E2A1F] text-white"
                  : "text-[#6B7280]"
              }`}
            >
              Teams
            </button>
            <button
              type="button"
              onClick={() => setMode("solo")}
              className={`px-2 py-0.5 rounded-md cursor-pointer transition ${
                mode === "solo"
                  ? "bg-[#0E2A1F] text-white"
                  : "text-[#6B7280]"
              }`}
            >
              Solo
            </button>
          </div>
        )}
      </div>

      {!hasStandings ? (
        <p className="px-4 py-3 text-xs text-[#6B7280]">
          Standings update live as points roll in from games!
        </p>
      ) : mode === "teams" && leaderboard.teams.length > 0 ? (
        <div className="divide-y divide-[#F3F0EA]">
          {leaderboard.teams.map((t, idx) => (
            <div
              key={t.teamId}
              className="px-4 py-2.5 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono text-xs font-semibold text-[#9CA3AF]">
                  #{idx + 1}
                </span>
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: t.color }}
                />
                <span className="text-sm font-semibold text-[#111827] truncate">
                  {t.name}
                </span>
              </div>
              <AnimatedScore
                value={t.points}
                suffix=" pts"
                className="font-mono text-sm font-bold text-[#0E2A1F]"
              />
            </div>
          ))}
        </div>
      ) : leaderboard.individuals.length === 0 ? (
        <p className="px-4 py-3 text-xs text-[#6B7280]">
          No solo points scored yet.
        </p>
      ) : (
        <div className="divide-y divide-[#F3F0EA]">
          {leaderboard.individuals.slice(0, 5).map((p, idx) => (
            <div
              key={p.guestId}
              className="px-4 py-2.5 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono text-xs font-semibold text-[#9CA3AF]">
                  #{idx + 1}
                </span>
                <span className="text-sm font-medium text-[#111827] truncate">
                  {p.displayName}
                </span>
              </div>
              <AnimatedScore
                value={p.points}
                suffix=" pts"
                className="font-mono text-sm font-bold text-[#0E2A1F]"
              />
            </div>
          ))}
        </div>
      )}
    </div>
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
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [launchError, setLaunchError] = useState("");
  const canGuestLaunch =
    data.event.activeStageKey !== "before_arrival" && !data.activeGame;

  async function launchGame(gameId: string) {
    setLaunchingId(gameId);
    setLaunchError("");
    try {
      const res = await fetch("/api/games/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setLaunchError(json.error ?? "Could not start game.");
        return;
      }
      await onRefresh();
    } finally {
      setLaunchingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {!data.activeGame && data.event.activeStageKey === "before_arrival" && (
        <p className="rounded-xl bg-[#FBF7EE] border border-amber-200 px-3.5 py-3 text-xs font-medium leading-relaxed text-[#0E2A1F]">
          Zero-host games unlock live on Dec 23 — here’s your final 10-game
          lineup sneak peek.
        </p>
      )}

      {launchError && (
        <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
          {launchError}
        </p>
      )}

      {data.activeGame && (
        <ActiveGameCard
          activeGame={data.activeGame}
          data={data}
          onRefresh={onRefresh}
        />
      )}

      {/* Compact Live Standings (Always visible when Leaderboard is enabled) */}
      {data.leaderboard.visible && (
        <LiveStandingsCard leaderboard={data.leaderboard} />
      )}

      {data.polls.map((poll) => (
        <LivePollCard key={poll.id} poll={poll} onRefresh={onRefresh} />
      ))}

      {data.event.activeStageKey !== "before_arrival" &&
        data.missionProgress &&
        data.missionProgress.total > 0 && (
          <div className="rounded-xl bg-white border border-[#E7E3DA] px-3.5 py-2 flex items-center justify-between text-xs">
            <span className="font-medium text-[#4B5563]">
              Secret Missions Completed
            </span>
            <span className="font-mono font-bold text-[#0E2A1F] tabular-nums">
              {data.missionProgress.completed} / {data.missionProgress.total}
            </span>
          </div>
        )}

      {data.activeGame ? (
        <details className="rounded-2xl bg-white border border-[#E7E3DA] p-3">
          <summary className="text-xs font-semibold text-[#111827] cursor-pointer select-none flex items-center justify-between">
            <span>Your Secret Mission</span>
            <span className="text-[11px] font-medium text-[#6B7280]">
              {data.self.missionCompleted ? "Completed ✓" : "Tap to open"}
            </span>
          </summary>
          <div className="pt-3">
            <SecretMissionCard
              nickname={data.self.nickname}
              secretMission={data.self.secretMission}
              missionCompleted={data.self.missionCompleted}
              missionsUnlocked={data.self.missionsUnlocked}
              onToggleComplete={onToggleMission}
            />
          </div>
        </details>
      ) : (
        <SecretMissionCard
          nickname={data.self.nickname}
          secretMission={data.self.secretMission}
          missionCompleted={data.self.missionCompleted}
          missionsUnlocked={data.self.missionsUnlocked}
          onToggleComplete={onToggleMission}
        />
      )}

      {/* Games Lineup (tucked into accordion when a game is live to reduce clutter) */}
      <details
        open={!data.activeGame}
        className="rounded-2xl bg-white border border-[#E7E3DA] overflow-hidden"
      >
        <summary className="px-4 py-3.5 border-b border-[#F3F0EA] flex items-center justify-between cursor-pointer select-none list-none">
          <div className="flex items-center gap-2">
            <Gamepad2 className="h-4 w-4 text-[#0E2A1F]" />
            <span className="text-xs font-semibold text-[#111827]">
              Picnic Games ({data.gamesLibrary.length})
            </span>
          </div>
          {canGuestLaunch ? (
            <span className="text-[11px] font-medium text-emerald-700">
              Tap Play to start
            </span>
          ) : (
            <span className="text-[11px] font-medium text-[#6B7280]">
              {data.activeGame ? "Tap to browse" : ""}
            </span>
          )}
        </summary>
        <div className="divide-y divide-[#F3F0EA]">
          {data.gamesLibrary.map((g, idx) => {
            const isTeamGame =
              g.slug === "charades" || g.slug === "lagos_trivia";
            const needsTeams = isTeamGame && data.revealedTeams.length === 0;
            return (
              <div key={g.id} className="px-4 py-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-sm text-[#111827]">
                    <span className="font-mono text-xs text-[#9CA3AF] mr-2">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    {g.name}
                  </p>
                  {canGuestLaunch ? (
                    needsTeams ? (
                      <span className="shrink-0 rounded-full bg-amber-50 border border-amber-200 text-amber-800 px-2.5 py-0.5 text-[10px] font-semibold">
                        Reveal Teams first
                      </span>
                    ) : (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        disabled={launchingId === g.id}
                        onClick={() => void launchGame(g.id)}
                        className="shrink-0 rounded-lg bg-[#0E2A1F] text-white px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="h-3 w-3" />
                        {launchingId === g.id ? "..." : "Play"}
                      </motion.button>
                    )
                  ) : (
                    <span className="shrink-0 rounded-full bg-[#F7F5F0] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563] capitalize">
                      {g.format}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  {g.description}
                </p>
              </div>
            );
          })}
        </div>
      </details>
    </div>
  );
}
