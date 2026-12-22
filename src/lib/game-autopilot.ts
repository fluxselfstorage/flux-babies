import type {
  CharadesRoundState,
  GameRecord,
  GameRoundState,
  GuestRecord,
  MafiaGameState,
  MafiaRole,
  SongSubmissionRecord,
  TeamWithMembersDTO,
} from "./types";
import {
  computeImpostorRoundAwards,
  dealImpostors,
  dealMafiaRoles,
  pickWhoDroppedTrack,
  pickWhoSaidItFact,
} from "./randomiser";

export const AUTO_PILOT_VOTING_SLUGS = new Set([
  "most_likely_to",
  "would_you_rather",
  "who_said_it",
  "who_dropped_track",
  "two_truths",
  "impostor",
  "lagos_trivia",
]);

export const AUTO_PILOT_VOTE_SECONDS = 40;
export const AUTO_PILOT_TRIVIA_SECONDS = 20;
export const AUTO_PILOT_REVEAL_PAUSE_SECONDS = 10;
export const IMPOSTOR_LAST_SHOT_SECONDS = 25;
export const MAFIA_PEEK_SECONDS = 30;
export const MAFIA_NIGHT_SECONDS = 30;
export const MAFIA_DAY_VOTE_SECONDS = 120;
export const CHARADES_TURN_SECONDS = 60;

export interface ScoreAwardEntry {
  guestId?: string | null;
  teamId?: string | null;
  points: number;
  note: string;
}

export function getVoteDurationSeconds(gameSlug: string): number {
  if (gameSlug === "lagos_trivia") return AUTO_PILOT_TRIVIA_SECONDS;
  if (gameSlug === "impostor" || gameSlug === "two_truths") return 120;
  if (gameSlug === "who_dropped_track") return 45;
  return AUTO_PILOT_VOTE_SECONDS;
}

export function getRevealPauseSeconds(gameSlug: string): number {
  return gameSlug === "would_you_rather" ? 35 : AUTO_PILOT_REVEAL_PAUSE_SECONDS;
}

export function isAutoPilotVotingGame(slug: string): boolean {
  return AUTO_PILOT_VOTING_SLUGS.has(slug);
}

export function usesManualReadyNext(gameSlug: string): boolean {
  return isAutoPilotVotingGame(gameSlug) && gameSlug !== "lagos_trivia";
}

export function getNextRoundReadyThreshold(eligibleCount: number): number {
  return Math.max(1, Math.ceil(eligibleCount / 2));
}

export function canForceRevealRound(
  gameSlug: string,
  roundState: GameRoundState,
  guests: GuestRecord[]
): boolean {
  if (
    !isAutoPilotVotingGame(gameSlug) ||
    roundState.isRevealed ||
    gameSlug === "lagos_trivia"
  ) {
    return false;
  }
  if (gameSlug === "impostor" && roundState.impostorPhase === "last_shot") {
    return false;
  }
  if (
    gameSlug === "two_truths" &&
    roundState.spotlightGuestId &&
    !roundState.speakerLieChoice
  ) {
    return false;
  }
  const excludeId =
    gameSlug === "two_truths" ? roundState.spotlightGuestId : undefined;
  const { lockedIn, totalEligible } = countEligibleResponses(
    roundState.responses ?? {},
    guests,
    excludeId
  );
  return (
    totalEligible > 1 &&
    lockedIn > 0 &&
    lockedIn < totalEligible &&
    lockedIn >= Math.ceil(totalEligible * 0.7)
  );
}

export function getEligibleVoters(guests: GuestRecord[]): GuestRecord[] {
  const checkedIn = guests.filter((g) => Boolean(g.checkedInAt));
  return checkedIn.length > 0 ? checkedIn : guests;
}

export function countEligibleResponses(
  responses: Record<string, string>,
  guests: GuestRecord[],
  excludeGuestId?: string
): { lockedIn: number; totalEligible: number } {
  const eligible = getEligibleVoters(guests).filter(
    (g) => g.id !== excludeGuestId
  );
  const eligibleIds = new Set(eligible.map((g) => g.id));
  let lockedIn = 0;
  for (const guestId of Object.keys(responses)) {
    if (eligibleIds.has(guestId)) {
      lockedIn += 1;
    }
  }
  return { lockedIn, totalEligible: eligible.length };
}

export function computeRoundScoreAwards(params: {
  gameSlug: string;
  gameName: string;
  roundState: GameRoundState;
  correctChoiceOverride?: string;
}): Array<{ guestId: string; points: number; note: string }> {
  const { gameSlug, gameName, roundState, correctChoiceOverride } = params;
  if (roundState.pointsAwarded) return [];

  if (gameSlug === "impostor" && roundState.impostorIds?.length) {
    return computeImpostorRoundAwards(
      roundState.impostorIds,
      roundState.responses
    );
  }

  const winningAnswer =
    correctChoiceOverride ??
    roundState.correctChoice ??
    (gameSlug === "two_truths"
      ? roundState.speakerLieChoice
      : gameSlug === "who_said_it"
      ? roundState.whoSaidItAuthorId
      : gameSlug === "who_dropped_track"
      ? roundState.trackSubmitterId
      : undefined);

  if (!winningAnswer) return [];

  const awards: Array<{ guestId: string; points: number; note: string }> = [];
  let correctCount = 0;
  let totalVoterCount = 0;
  const authorId =
    gameSlug === "who_said_it"
      ? roundState.whoSaidItAuthorId
      : gameSlug === "who_dropped_track"
      ? roundState.trackSubmitterId
      : undefined;

  for (const [guestId, resp] of Object.entries(roundState.responses)) {
    if (
      gameSlug === "two_truths" &&
      roundState.spotlightGuestId &&
      guestId === roundState.spotlightGuestId
    ) {
      continue;
    }
    if (authorId && guestId === authorId) {
      continue;
    }
    totalVoterCount += 1;
    if (resp === winningAnswer) {
      correctCount += 1;
      awards.push({
        guestId,
        points: 10,
        note: `${gameName} correct guess`,
      });
    }
  }

  if (
    gameSlug === "two_truths" &&
    roundState.spotlightGuestId &&
    totalVoterCount > 0 &&
    correctCount < Math.ceil(totalVoterCount / 2)
  ) {
    awards.push({
      guestId: roundState.spotlightGuestId,
      points: 20,
      note: "Two Truths & a Lie fooled the crew",
    });
  }

  if (
    (gameSlug === "who_said_it" || gameSlug === "who_dropped_track") &&
    authorId &&
    totalVoterCount > 0 &&
    correctCount < Math.ceil(totalVoterCount / 2)
  ) {
    awards.push({
      guestId: authorId,
      points: 10,
      note: `${gameName} kept it undercover`,
    });
  }

  return awards;
}

export function shouldAutoRevealRound(params: {
  gameSlug: string;
  roundState: GameRoundState;
  guests: GuestRecord[];
  nowMs?: number;
}): boolean {
  const { gameSlug, roundState, guests, nowMs = Date.now() } = params;
  if (!isAutoPilotVotingGame(gameSlug) || roundState.isRevealed) {
    return false;
  }

  if (gameSlug === "impostor" && roundState.impostorPhase === "last_shot") {
    return false;
  }

  // Never auto-reveal Two Truths until the Hot Seat speaker locks their secret lie
  if (
    gameSlug === "two_truths" &&
    roundState.spotlightGuestId &&
    !roundState.speakerLieChoice
  ) {
    return false;
  }

  const excludeId =
    gameSlug === "two_truths" ? roundState.spotlightGuestId : undefined;
  const { lockedIn, totalEligible } = countEligibleResponses(
    roundState.responses ?? {},
    guests,
    excludeId
  );

  const readyToRevealAll =
    gameSlug === "two_truths" && roundState.spotlightGuestId
      ? Boolean(roundState.speakerLieChoice) &&
        totalEligible > 0 &&
        lockedIn >= totalEligible
      : totalEligible > 0 && lockedIn >= totalEligible;

  if (readyToRevealAll) {
    return true;
  }

  if (roundState.autoPilot) {
    if (roundState.roundEndsAt) {
      const endsAtMs = Date.parse(roundState.roundEndsAt);
      if (!Number.isNaN(endsAtMs) && nowMs >= endsAtMs) {
        return true;
      }
    }
    if (roundState.autoAdvanceAt) {
      const advanceAtMs = Date.parse(roundState.autoAdvanceAt);
      if (!Number.isNaN(advanceAtMs) && nowMs >= advanceAtMs) {
        return true;
      }
    }
  }

  return false;
}

export function canAutoAdvanceRevealedRound(
  roundState: GameRoundState,
  nowMs = Date.now()
): boolean {
  if (
    !roundState.isRevealed ||
    !roundState.autoPilot ||
    !roundState.autoAdvanceAt
  ) {
    return false;
  }
  const advMs = Date.parse(roundState.autoAdvanceAt);
  return !Number.isNaN(advMs) && nowMs + 1500 >= advMs;
}

export function applyRoundReveal(params: {
  gameSlug: string;
  gameName: string;
  roundState: GameRoundState;
  correctChoiceOverride?: string;
  autoAwardPoints?: boolean;
  nowMs?: number;
}): {
  nextRoundState: GameRoundState;
  scoreAwards: Array<{ guestId: string; points: number; note: string }>;
} {
  const {
    gameSlug,
    gameName,
    roundState,
    correctChoiceOverride,
    autoAwardPoints = true,
    nowMs = Date.now(),
  } = params;

  const effectiveCorrect =
    correctChoiceOverride ??
    roundState.correctChoice ??
    (gameSlug === "two_truths" ? roundState.speakerLieChoice : undefined);

  const scoreAwards = autoAwardPoints
    ? computeRoundScoreAwards({
        gameSlug,
        gameName,
        roundState,
        correctChoiceOverride: effectiveCorrect,
      })
    : [];

  const nextRoundState: GameRoundState = {
    ...roundState,
    isRevealed: true,
    correctChoice: effectiveCorrect,
    ...(gameSlug === "impostor" ? { impostorPhase: "revealed" as const } : {}),
    pointsAwarded:
      Boolean(roundState.pointsAwarded) || scoreAwards.length > 0,
    roundEndsAt: null,
    autoAdvanceAt: usesManualReadyNext(gameSlug)
      ? null
      : roundState.autoPilot
      ? new Date(nowMs + getRevealPauseSeconds(gameSlug) * 1000).toISOString()
      : null,
    ...(usesManualReadyNext(gameSlug) ? { nextRoundReadyIds: [] } : {}),
  };

  return { nextRoundState, scoreAwards };
}

export function buildNextRoundTimers(
  gameSlug: string,
  autoPilot: boolean,
  nowMs = Date.now()
): {
  autoPilot: boolean;
  roundEndsAt: string | null;
  autoAdvanceAt: string | null;
} {
  if (autoPilot && isAutoPilotVotingGame(gameSlug)) {
    return {
      autoPilot: true,
      roundEndsAt: new Date(
        nowMs + getVoteDurationSeconds(gameSlug) * 1000
      ).toISOString(),
      autoAdvanceAt: null,
    };
  }
  return {
    autoPilot: Boolean(autoPilot),
    roundEndsAt: null,
    autoAdvanceAt: null,
  };
}

// ---------------------------------------------------------------------------
// Impostor Zero-Host Last-Shot Helpers
// ---------------------------------------------------------------------------
export function getCaughtImpostorIds(roundState: GameRoundState): string[] {
  const impostorIds = roundState.impostorIds ?? [];
  const entries = Object.entries(roundState.responses ?? {});
  if (impostorIds.length === 0 || entries.length === 0) return [];

  const voteCounts = new Map<string, number>();
  for (const [, targetId] of entries) {
    voteCounts.set(targetId, (voteCounts.get(targetId) ?? 0) + 1);
  }
  let maxVotes = 0;
  for (const count of voteCounts.values()) {
    if (count > maxVotes) maxVotes = count;
  }
  if (maxVotes === 0) return [];

  return impostorIds.filter((id) => (voteCounts.get(id) ?? 0) === maxVotes);
}

export function resolveImpostorVotePhase(params: {
  gameName: string;
  roundState: GameRoundState;
  nowMs?: number;
}): {
  nextRoundState: GameRoundState;
  scoreAwards: ScoreAwardEntry[];
} {
  const { gameName, roundState, nowMs = Date.now() } = params;
  const caughtIds = getCaughtImpostorIds(roundState);

  if (
    caughtIds.length > 0 &&
    roundState.impostorPhase !== "last_shot" &&
    roundState.impostorPhase !== "revealed"
  ) {
    return {
      nextRoundState: {
        ...roundState,
        impostorPhase: "last_shot",
        impostorCaughtIds: caughtIds,
        impostorLastShotVotes: {},
        isRevealed: false,
        roundEndsAt: new Date(
          nowMs + IMPOSTOR_LAST_SHOT_SECONDS * 1000
        ).toISOString(),
        autoAdvanceAt: null,
      },
      scoreAwards: [],
    };
  }

  return applyRoundReveal({
    gameSlug: "impostor",
    gameName,
    roundState,
    autoAwardPoints: true,
    nowMs,
  });
}

export function resolveImpostorLastShotPhase(params: {
  gameName: string;
  roundState: GameRoundState;
  nowMs?: number;
}): {
  nextRoundState: GameRoundState;
  scoreAwards: ScoreAwardEntry[];
} {
  const { gameName, roundState, nowMs = Date.now() } = params;
  const { nextRoundState, scoreAwards } = applyRoundReveal({
    gameSlug: "impostor",
    gameName,
    roundState,
    autoAwardPoints: true,
    nowMs,
  });

  const lastVotes = Object.values(roundState.impostorLastShotVotes ?? {});
  const yesCount = lastVotes.filter((v) => v === "yes").length;
  const noCount = lastVotes.filter((v) => v === "no").length;
  const caughtIds = roundState.impostorCaughtIds ?? [];

  const allAwards: ScoreAwardEntry[] = [...scoreAwards];
  if (!roundState.pointsAwarded && yesCount > noCount && caughtIds.length > 0) {
    for (const impId of caughtIds) {
      allAwards.push({
        guestId: impId,
        points: 5,
        note: "Impostor Last-Shot word guess",
      });
    }
  }

  return {
    nextRoundState: {
      ...nextRoundState,
      impostorPhase: "revealed",
      isRevealed: true,
      pointsAwarded:
        Boolean(roundState.pointsAwarded) || allAwards.length > 0,
    },
    scoreAwards: allAwards,
  };
}

// ---------------------------------------------------------------------------
// Zero-Host Mafia State Machine
// ---------------------------------------------------------------------------
export function initMafiaState(
  guests: GuestRecord[],
  roles: Record<string, MafiaRole>,
  nowMs = Date.now()
): MafiaGameState {
  const aliveGuestIds = Object.keys(roles).filter((id) =>
    guests.some((g) => g.id === id)
  );
  return {
    phase: "peek",
    dayNumber: 1,
    aliveGuestIds,
    eliminated: [],
    nightActions: {},
    detectiveClues: {},
    dayVotes: {},
    lastDawnSummary: "",
    winner: null,
    doctorSaveGuestIds: [],
    detectiveHitGuestIds: [],
    phaseEndsAt: new Date(nowMs + MAFIA_PEEK_SECONDS * 1000).toISOString(),
    readyGuestIds: [],
    villagerInstinctHits: {},
  };
}

function checkMafiaWinner(
  aliveGuestIds: string[],
  roles: Record<string, MafiaRole>
): "town" | "mafia" | null {
  let aliveMafia = 0;
  let aliveTown = 0;
  for (const id of aliveGuestIds) {
    if (roles[id] === "Mafia") aliveMafia += 1;
    else aliveTown += 1;
  }
  if (aliveMafia === 0) return "town";
  if (aliveMafia >= aliveTown) return "mafia";
  return null;
}

export function computeMafiaAwards(
  mafia: MafiaGameState,
  roles: Record<string, MafiaRole>
): ScoreAwardEntry[] {
  if (!mafia.winner) return [];
  const aliveSet = new Set(mafia.aliveGuestIds);
  const awards: ScoreAwardEntry[] = [];

  for (const [guestId, role] of Object.entries(roles)) {
    const isWinner =
      (mafia.winner === "mafia" && role === "Mafia") ||
      (mafia.winner === "town" && role !== "Mafia");
    if (isWinner) {
      const survived = aliveSet.has(guestId);
      awards.push({
        guestId,
        points: survived ? 25 : 20,
        note: survived
          ? `Mafia victory (${mafia.winner === "mafia" ? "Mafia" : "Town"} survivor)`
          : `Mafia victory (${mafia.winner === "mafia" ? "Mafia" : "Town"})`,
      });
    }
  }

  for (const docId of mafia.doctorSaveGuestIds) {
    awards.push({
      guestId: docId,
      points: 10,
      note: "Mafia Doctor clutch save",
    });
  }
  for (const detId of mafia.detectiveHitGuestIds) {
    awards.push({
      guestId: detId,
      points: 5,
      note: "Mafia Detective catch",
    });
  }
  return awards;
}

function resolveMafiaNight(
  roundState: GameRoundState,
  guests: GuestRecord[],
  nowMs: number
): { nextRoundState: GameRoundState; scoreAwards: ScoreAwardEntry[] } {
  const mafia = roundState.mafia;
  const roles = roundState.rolesByGuestId ?? {};
  if (!mafia) return { nextRoundState: roundState, scoreAwards: [] };

  const guestMap = new Map(guests.map((g) => [g.id, g.displayName]));
  const aliveSet = new Set(mafia.aliveGuestIds);

  // Tally Mafia kill target (majority among alive Mafia)
  const mafiaVotes = new Map<string, number>();
  let doctorTarget: string | null = null;
  let doctorGuestId: string | null = null;
  let detectiveTarget: string | null = null;
  let detectiveGuestId: string | null = null;

  const nextVillagerHits: Record<string, number> = {
    ...(mafia.villagerInstinctHits ?? {}),
  };
  for (const actorId of mafia.aliveGuestIds) {
    const targetId = mafia.nightActions[actorId];
    if (!targetId || !aliveSet.has(targetId)) continue;
    const role = roles[actorId];
    if (role === "Mafia") {
      mafiaVotes.set(targetId, (mafiaVotes.get(targetId) ?? 0) + 1);
    } else if (role === "Doctor") {
      doctorTarget = targetId;
      doctorGuestId = actorId;
    } else if (role === "Detective") {
      detectiveTarget = targetId;
      detectiveGuestId = actorId;
    } else if (role === "Villager" && roles[targetId] === "Mafia") {
      nextVillagerHits[actorId] = (nextVillagerHits[actorId] ?? 0) + 1;
    }
  }

  let killTarget: string | null = null;
  let bestCount = 0;
  let bestTargets: string[] = [];
  for (const [targetId, count] of mafiaVotes.entries()) {
    if (count > bestCount) {
      bestCount = count;
      bestTargets = [targetId];
    } else if (count === bestCount) {
      bestTargets.push(targetId);
    }
  }
  if (bestTargets.length > 0) {
    killTarget =
      bestTargets[Math.floor(Math.random() * bestTargets.length)] ?? null;
  }

  const nextClues = { ...mafia.detectiveClues };
  const nextDetectiveHits = [...mafia.detectiveHitGuestIds];
  if (detectiveGuestId && detectiveTarget) {
    const isMafia = roles[detectiveTarget] === "Mafia";
    const list = [...(nextClues[detectiveGuestId] ?? [])];
    list.push({
      targetGuestId: detectiveTarget,
      targetName: guestMap.get(detectiveTarget) ?? "Player",
      isMafia,
      dayNumber: mafia.dayNumber,
    });
    nextClues[detectiveGuestId] = list;
    if (isMafia) {
      nextDetectiveHits.push(detectiveGuestId);
    }
  }

  const nextDoctorSaves = [...mafia.doctorSaveGuestIds];
  const nextEliminated = [...mafia.eliminated];
  let nextAlive = [...mafia.aliveGuestIds];
  let dawnSummary = "A quiet night — nobody was eliminated.";

  if (killTarget) {
    if (doctorTarget && doctorTarget === killTarget) {
      if (doctorGuestId) nextDoctorSaves.push(doctorGuestId);
      dawnSummary = "Mafia struck, but the Doctor made a clutch save!";
    } else {
      const victimName = guestMap.get(killTarget) ?? "Player";
      nextAlive = nextAlive.filter((id) => id !== killTarget);
      nextEliminated.push({
        guestId: killTarget,
        displayName: victimName,
        role: roles[killTarget] ?? "Villager",
        reason: "mafia",
        dayNumber: mafia.dayNumber,
      });
      dawnSummary = `Last night, ${victimName} was eliminated (${roles[killTarget] ?? "Villager"}).`;
    }
  }

  const winner = checkMafiaWinner(nextAlive, roles);
  const nextMafia: MafiaGameState = {
    ...mafia,
    aliveGuestIds: nextAlive,
    eliminated: nextEliminated,
    nightActions: {},
    dayVotes: {},
    detectiveClues: nextClues,
    doctorSaveGuestIds: nextDoctorSaves,
    detectiveHitGuestIds: nextDetectiveHits,
    villagerInstinctHits: nextVillagerHits,
    lastDawnSummary: dawnSummary,
    winner,
    phase: winner ? "game_over" : "day_vote",
    phaseEndsAt: winner
      ? null
      : new Date(nowMs + MAFIA_DAY_VOTE_SECONDS * 1000).toISOString(),
  };

  const scoreAwards =
    winner && !roundState.pointsAwarded ? computeMafiaAwards(nextMafia, roles) : [];

  return {
    nextRoundState: {
      ...roundState,
      mafia: nextMafia,
      isRevealed: Boolean(winner),
      pointsAwarded:
        Boolean(roundState.pointsAwarded) || scoreAwards.length > 0,
    },
    scoreAwards,
  };
}

function resolveMafiaDayVote(
  roundState: GameRoundState,
  guests: GuestRecord[],
  nowMs: number
): { nextRoundState: GameRoundState; scoreAwards: ScoreAwardEntry[] } {
  const mafia = roundState.mafia;
  const roles = roundState.rolesByGuestId ?? {};
  if (!mafia) return { nextRoundState: roundState, scoreAwards: [] };

  const guestMap = new Map(guests.map((g) => [g.id, g.displayName]));
  const aliveSet = new Set(mafia.aliveGuestIds);

  const counts = new Map<string, number>();
  for (const voterId of mafia.aliveGuestIds) {
    const targetId = mafia.dayVotes[voterId];
    if (!targetId || !aliveSet.has(targetId)) continue;
    counts.set(targetId, (counts.get(targetId) ?? 0) + 1);
  }

  let maxVotes = 0;
  let leaders: string[] = [];
  for (const [targetId, count] of counts.entries()) {
    if (count > maxVotes) {
      maxVotes = count;
      leaders = [targetId];
    } else if (count === maxVotes) {
      leaders.push(targetId);
    }
  }

  let nextAlive = [...mafia.aliveGuestIds];
  const nextEliminated = [...mafia.eliminated];
  let summary = "The vote ended in a tie — nobody was voted out.";

  if (maxVotes > 0 && leaders.length === 1) {
    const outId = leaders[0];
    const outName = guestMap.get(outId) ?? "Player";
    const outRole = roles[outId] ?? "Villager";
    nextAlive = nextAlive.filter((id) => id !== outId);
    nextEliminated.push({
      guestId: outId,
      displayName: outName,
      role: outRole,
      reason: "voted_out",
      dayNumber: mafia.dayNumber,
    });
    summary = `${outName} was voted out — they were ${outRole}!`;
  }

  const winner = checkMafiaWinner(nextAlive, roles);
  const nextMafia: MafiaGameState = {
    ...mafia,
    aliveGuestIds: nextAlive,
    eliminated: nextEliminated,
    nightActions: {},
    dayVotes: {},
    dayNumber: winner ? mafia.dayNumber : mafia.dayNumber + 1,
    lastDawnSummary: summary,
    winner,
    phase: winner ? "game_over" : "night",
    phaseEndsAt: winner
      ? null
      : new Date(nowMs + MAFIA_NIGHT_SECONDS * 1000).toISOString(),
  };

  const scoreAwards =
    winner && !roundState.pointsAwarded ? computeMafiaAwards(nextMafia, roles) : [];

  return {
    nextRoundState: {
      ...roundState,
      mafia: nextMafia,
      isRevealed: Boolean(winner),
      pointsAwarded:
        Boolean(roundState.pointsAwarded) || scoreAwards.length > 0,
    },
    scoreAwards,
  };
}

export function submitMafiaAction(params: {
  roundState: GameRoundState;
  guestId: string;
  choice: string;
  guests: GuestRecord[];
  nowMs?: number;
}): {
  ok: true;
  nextRoundState: GameRoundState;
  scoreAwards: ScoreAwardEntry[];
} | { ok: false; error: string; status: number } {
  const { roundState, guestId, choice, guests, nowMs = Date.now() } = params;
  const mafia = roundState.mafia;
  if (!mafia) {
    return { ok: false, error: "Mafia game is not initialized.", status: 400 };
  }
  if (mafia.phase === "game_over") {
    return { ok: false, error: "This Mafia match is already over.", status: 409 };
  }
  if (!mafia.aliveGuestIds.includes(guestId)) {
    return {
      ok: false,
      error: "You've been eliminated — watch the drama unfold!",
      status: 403,
    };
  }

  if (choice === "mafia:force_advance") {
    const aliveIds = mafia.aliveGuestIds;
    const submittedCount =
      mafia.phase === "peek"
        ? (mafia.readyGuestIds ?? []).filter((id) => aliveIds.includes(id)).length
        : mafia.phase === "night"
        ? Object.keys(mafia.nightActions).filter((id) => aliveIds.includes(id))
            .length
        : Object.keys(mafia.dayVotes).filter((id) => aliveIds.includes(id))
            .length;
    if (
      aliveIds.length === 0 ||
      submittedCount === 0 ||
      submittedCount < Math.ceil(aliveIds.length * 0.7)
    ) {
      return {
        ok: false,
        error: "Wait for at least 70% of players before continuing.",
        status: 409,
      };
    }
    if (mafia.phase === "peek") {
      return {
        ok: true,
        nextRoundState: {
          ...roundState,
          mafia: {
            ...mafia,
            phase: "night",
            phaseEndsAt: new Date(
              nowMs + MAFIA_NIGHT_SECONDS * 1000
            ).toISOString(),
          },
        },
        scoreAwards: [],
      };
    }
    if (mafia.phase === "night") {
      return { ok: true, ...resolveMafiaNight(roundState, guests, nowMs) };
    }
    return { ok: true, ...resolveMafiaDayVote(roundState, guests, nowMs) };
  }

  if (mafia.phase === "peek" && choice === "mafia:ready") {
    const ready = new Set(mafia.readyGuestIds ?? []);
    ready.add(guestId);
    const allReady = mafia.aliveGuestIds.every((id) => ready.has(id));
    if (allReady) {
      return {
        ok: true,
        nextRoundState: {
          ...roundState,
          mafia: {
            ...mafia,
            readyGuestIds: [...ready],
            phase: "night",
            phaseEndsAt: new Date(
              nowMs + MAFIA_NIGHT_SECONDS * 1000
            ).toISOString(),
          },
        },
        scoreAwards: [],
      };
    }
    return {
      ok: true,
      nextRoundState: {
        ...roundState,
        mafia: {
          ...mafia,
          readyGuestIds: [...ready],
        },
      },
      scoreAwards: [],
    };
  }

  if (choice.startsWith("mafia:target:")) {
    const targetId = choice.slice("mafia:target:".length).trim();
    if (!mafia.aliveGuestIds.includes(targetId)) {
      return { ok: false, error: "Choose an active player.", status: 400 };
    }

    const roles = roundState.rolesByGuestId ?? {};
    if (mafia.phase === "night") {
      if (roles[guestId] === "Mafia" && roles[targetId] === "Mafia") {
        return {
          ok: false,
          error: "You can't eliminate your own Mafia partner!",
          status: 400,
        };
      }
      if (roles[guestId] !== "Doctor" && targetId === guestId) {
        return {
          ok: false,
          error: "Pick another player!",
          status: 400,
        };
      }
      const nextActions = { ...mafia.nightActions, [guestId]: targetId };
      const updatedState: GameRoundState = {
        ...roundState,
        mafia: { ...mafia, nightActions: nextActions },
      };
      const allDone = mafia.aliveGuestIds.every((id) =>
        Boolean(nextActions[id])
      );
      if (allDone) {
        const res = resolveMafiaNight(updatedState, guests, nowMs);
        return { ok: true, ...res };
      }
      return { ok: true, nextRoundState: updatedState, scoreAwards: [] };
    }

    if (mafia.phase === "day_vote") {
      if (targetId === guestId) {
        return {
          ok: false,
          error: "You can't vote yourself out!",
          status: 400,
        };
      }
      const nextVotes = { ...mafia.dayVotes, [guestId]: targetId };
      const updatedState: GameRoundState = {
        ...roundState,
        mafia: { ...mafia, dayVotes: nextVotes },
      };
      const allVoted = mafia.aliveGuestIds.every((id) =>
        Boolean(nextVotes[id])
      );
      if (allVoted) {
        const res = resolveMafiaDayVote(updatedState, guests, nowMs);
        return { ok: true, ...res };
      }
      return { ok: true, nextRoundState: updatedState, scoreAwards: [] };
    }
  }

  return { ok: false, error: "Invalid Mafia action for current phase.", status: 400 };
}

export function advanceMafiaPhase(params: {
  roundState: GameRoundState;
  guests: GuestRecord[];
  nowMs?: number;
}): {
  changed: boolean;
  nextRoundState: GameRoundState;
  scoreAwards: ScoreAwardEntry[];
} {
  const { roundState, guests, nowMs = Date.now() } = params;
  const mafia = roundState.mafia;
  if (!mafia || mafia.phase === "game_over" || !mafia.phaseEndsAt) {
    return { changed: false, nextRoundState: roundState, scoreAwards: [] };
  }
  const endMs = Date.parse(mafia.phaseEndsAt);
  if (Number.isNaN(endMs) || nowMs + 1500 < endMs) {
    return { changed: false, nextRoundState: roundState, scoreAwards: [] };
  }

  if (mafia.phase === "peek") {
    return {
      changed: true,
      nextRoundState: {
        ...roundState,
        mafia: {
          ...mafia,
          phase: "night",
          phaseEndsAt: new Date(
            nowMs + MAFIA_NIGHT_SECONDS * 1000
          ).toISOString(),
        },
      },
      scoreAwards: [],
    };
  }
  if (mafia.phase === "night") {
    return {
      changed: true,
      ...resolveMafiaNight(roundState, guests, nowMs),
    };
  }
  return {
    changed: true,
    ...resolveMafiaDayVote(roundState, guests, nowMs),
  };
}

// ---------------------------------------------------------------------------
// Zero-Host Charades Helpers
// ---------------------------------------------------------------------------
export function buildShuffledDeckOrder(length: number): number[] {
  const order = Array.from({ length }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export function initCharadesState(promptCount = 0): CharadesRoundState {
  return {
    activeTeamIndex: 0,
    actorGuestId: null,
    turnEndsAt: null,
    status: "picking_actor",
    deckOrder: promptCount > 0 ? buildShuffledDeckOrder(promptCount) : undefined,
    deckCursor: 0,
  };
}

function advanceCharadesDeck(
  charades: CharadesRoundState,
  currentPromptIndex: number,
  promptCount: number
): { promptIndex: number; deckOrder: number[]; deckCursor: number } {
  if (promptCount <= 0) {
    return { promptIndex: 0, deckOrder: [], deckCursor: 0 };
  }
  let order =
    charades.deckOrder && charades.deckOrder.length === promptCount
      ? [...charades.deckOrder]
      : buildShuffledDeckOrder(promptCount);
  let cursor = (charades.deckCursor ?? 0) + 1;
  if (cursor >= order.length) {
    order = buildShuffledDeckOrder(promptCount);
    if (order.length > 1 && order[0] === currentPromptIndex) {
      [order[0], order[1]] = [order[1], order[0]];
    }
    cursor = 0;
  }
  return {
    promptIndex: order[cursor],
    deckOrder: order,
    deckCursor: cursor,
  };
}

export function handleCharadesAction(params: {
  game: GameRecord;
  roundState: GameRoundState;
  guestId: string;
  choice: string;
  teams: TeamWithMembersDTO[];
  guests: GuestRecord[];
  includeSpicyPrompts: boolean;
  nowMs?: number;
}):
  | {
      ok: true;
      nextRoundState: GameRoundState;
      scoreAwards: ScoreAwardEntry[];
    }
  | { ok: false; error: string; status: number } {
  const {
    game,
    roundState,
    guestId,
    choice,
    teams,
    guests,
    includeSpicyPrompts,
    nowMs = Date.now(),
  } = params;
  const charades = roundState.charades ?? initCharadesState();
  const revealedTeams = [...teams].sort((a, b) => a.sortOrder - b.sortOrder);
  const teamCount = revealedTeams.length;
  const activeTeam =
    teamCount > 0 ? revealedTeams[charades.activeTeamIndex % teamCount] : null;
  const guestTeam = revealedTeams.find((t) =>
    t.members.some((m) => m.guestId === guestId)
  );
  const guestName =
    guests.find((g) => g.id === guestId)?.displayName ?? "Player";
  const visiblePrompts = game.prompts.filter(
    (p) => includeSpicyPrompts || p.tag !== "spicy"
  );
  const currentPromptText =
    visiblePrompts[roundState.promptIndex % Math.max(1, visiblePrompts.length)]
      ?.text ?? "Act it out!";

  if (choice === "charades:claim") {
    if (charades.status !== "picking_actor") {
      return { ok: false, error: "An actor is already up.", status: 409 };
    }
    if (activeTeam && guestTeam && guestTeam.id !== activeTeam.id) {
      return {
        ok: false,
        error: `Wait for ${activeTeam.name} to pick their actor!`,
        status: 403,
      };
    }
    return {
      ok: true,
      nextRoundState: {
        ...roundState,
        charades: {
          ...charades,
          actorGuestId: guestId,
          status: "acting",
          turnEndsAt: new Date(
            nowMs + CHARADES_TURN_SECONDS * 1000
          ).toISOString(),
        },
      },
      scoreAwards: [],
    };
  }

  if (choice === "charades:skip") {
    if (charades.status !== "acting" || charades.actorGuestId !== guestId) {
      return { ok: false, error: "Only the active actor can skip.", status: 403 };
    }
    const nextDeck = advanceCharadesDeck(
      charades,
      roundState.promptIndex,
      visiblePrompts.length
    );
    return {
      ok: true,
      nextRoundState: {
        ...roundState,
        promptIndex: nextDeck.promptIndex,
        charades: {
          ...charades,
          deckOrder: nextDeck.deckOrder,
          deckCursor: nextDeck.deckCursor,
          lastOutcome: "skipped",
        },
      },
      scoreAwards: [],
    };
  }

  if (choice === "charades:got_it") {
    if (charades.status !== "acting") {
      return { ok: false, error: "No active acting turn.", status: 409 };
    }
    // Strictly prevent self-scoring by the actor or their own teammates
    if (activeTeam && guestTeam && guestTeam.id === activeTeam.id) {
      return {
        ok: false,
        error: "Only the opposing team can confirm the guess!",
        status: 403,
      };
    }
    if (!activeTeam && charades.actorGuestId === guestId) {
      return {
        ok: false,
        error: "The actor cannot confirm their own guess!",
        status: 403,
      };
    }

    const actorName =
      guests.find((g) => g.id === charades.actorGuestId)?.displayName ??
      guestName;
    const scoreAwards: ScoreAwardEntry[] = activeTeam
      ? [
          {
            teamId: activeTeam.id,
            guestId: null,
            points: 10,
            note: `Charades: ${actorName} nailed it!`,
          },
        ]
      : charades.actorGuestId
      ? [
          {
            teamId: null,
            guestId: charades.actorGuestId,
            points: 10,
            note: "Charades guessed!",
          },
        ]
      : [];

    return {
      ok: true,
      nextRoundState: {
        ...roundState,
        charades: {
          ...charades,
          status: "turn_result",
          turnEndsAt: null,
          lastOutcome: "guessed",
          lastActorName: actorName,
          lastTeamName: activeTeam?.name ?? "Crew",
          lastPromptText: currentPromptText,
        },
      },
      scoreAwards,
    };
  }

  if (choice === "charades:timeout") {
    if (charades.status !== "acting") {
      return { ok: false, error: "No active acting turn.", status: 409 };
    }
    const actorName =
      guests.find((g) => g.id === charades.actorGuestId)?.displayName ?? "Actor";
    return {
      ok: true,
      nextRoundState: {
        ...roundState,
        charades: {
          ...charades,
          status: "turn_result",
          turnEndsAt: null,
          lastOutcome: "timeout",
          lastActorName: actorName,
          lastTeamName: activeTeam?.name ?? "Crew",
          lastPromptText: currentPromptText,
        },
      },
      scoreAwards: [],
    };
  }

  if (choice === "charades:next_turn") {
    if (charades.status !== "turn_result") {
      return { ok: false, error: "Finish the current turn first.", status: 409 };
    }
    const nextDeck = advanceCharadesDeck(
      charades,
      roundState.promptIndex,
      visiblePrompts.length
    );
    const nextTeamIdx =
      teamCount > 0 ? (charades.activeTeamIndex + 1) % teamCount : 0;
    return {
      ok: true,
      nextRoundState: {
        ...roundState,
        roundNumber: (roundState.roundNumber ?? 1) + 1,
        promptIndex: nextDeck.promptIndex,
        charades: {
          activeTeamIndex: nextTeamIdx,
          actorGuestId: null,
          turnEndsAt: null,
          status: "picking_actor",
          deckOrder: nextDeck.deckOrder,
          deckCursor: nextDeck.deckCursor,
        },
      },
      scoreAwards: [],
    };
  }

  return { ok: false, error: "Invalid Charades action.", status: 400 };
}

// ---------------------------------------------------------------------------
// Zero-Host Trivia Team Helpers
// ---------------------------------------------------------------------------
export function computeTriviaAwards(params: {
  game: GameRecord;
  roundState: GameRoundState;
  teams: TeamWithMembersDTO[];
  includeSpicyPrompts: boolean;
}): ScoreAwardEntry[] {
  const { game, roundState, teams, includeSpicyPrompts } = params;
  if (roundState.pointsAwarded) return [];
  const visible = game.prompts.filter(
    (p) => includeSpicyPrompts || p.tag !== "spicy"
  );
  const prompt = visible[roundState.promptIndex % Math.max(1, visible.length)];
  const answer = prompt?.answer?.trim().toUpperCase();
  if (!answer) return [];

  const awards: ScoreAwardEntry[] = [];
  if (teams.length > 0 && roundState.trivia?.teamAnswers) {
    for (const [teamId, entry] of Object.entries(roundState.trivia.teamAnswers)) {
      if (entry.choice === answer) {
        awards.push({
          teamId,
          guestId: null,
          points: 10,
          note: "Trivia correct answer",
        });
      }
    }
    return awards;
  }

  for (const [guestId, resp] of Object.entries(roundState.responses ?? {})) {
    if (resp.trim().toUpperCase() === answer) {
      awards.push({
        teamId: null,
        guestId,
        points: 10,
        note: "Trivia correct answer",
      });
    }
  }
  return awards;
}

export function buildNextPromptRoundState(params: {
  game: GameRecord;
  currentRoundState: GameRoundState;
  guests: GuestRecord[];
  songs: SongSubmissionRecord[];
  includeSpicyPrompts: boolean;
  delta: 1 | -1;
  nowMs?: number;
}): GameRoundState {
  const {
    game,
    currentRoundState,
    guests,
    songs,
    includeSpicyPrompts,
    delta,
    nowMs = Date.now(),
  } = params;

  const visiblePrompts = game.prompts.filter(
    (p) => includeSpicyPrompts || p.tag !== "spicy"
  );
  const maxIdx = Math.max(0, visiblePrompts.length - 1);
  const nextIdx =
    visiblePrompts.length > 0
      ? (currentRoundState.promptIndex + delta + visiblePrompts.length) %
        visiblePrompts.length
      : Math.min(maxIdx, Math.max(0, currentRoundState.promptIndex + delta));

  const eligibleVoters = getEligibleVoters(guests);
  let nextSpotlightGuestId = currentRoundState.spotlightGuestId;
  if (game.slug === "two_truths" && eligibleVoters.length > 0) {
    const currentIdx = eligibleVoters.findIndex(
      (g) => g.id === currentRoundState.spotlightGuestId
    );
    const wrappedSpotlightIdx =
      currentIdx >= 0
        ? (currentIdx + delta + eligibleVoters.length) % eligibleVoters.length
        : 0;
    nextSpotlightGuestId = eligibleVoters[wrappedSpotlightIdx]?.id;
  }

  const wsi =
    game.slug === "who_said_it"
      ? pickWhoSaidItFact(
          guests,
          currentRoundState.whoSaidItAuthorId,
          game.prompts,
          currentRoundState.usedQuotes
        )
      : null;
  const nextUsedQuotes = wsi
    ? (currentRoundState.usedQuotes ?? []).includes(wsi.quote)
      ? [wsi.quote]
      : [...(currentRoundState.usedQuotes ?? []), wsi.quote]
    : currentRoundState.usedQuotes;

  const wdt =
    game.slug === "who_dropped_track"
      ? pickWhoDroppedTrack(
          songs,
          currentRoundState.trackSongId,
          currentRoundState.usedSongIds
        )
      : null;
  const nextUsedSongIds = wdt
    ? (currentRoundState.usedSongIds ?? []).includes(wdt.songId)
      ? [wdt.songId]
      : [...(currentRoundState.usedSongIds ?? []), wdt.songId]
    : currentRoundState.usedSongIds;
  const nextImpostorPrompt =
    game.slug === "impostor"
      ? visiblePrompts[nextIdx] ?? game.prompts[nextIdx]
      : undefined;
  const nextImpostorIds =
    game.slug === "impostor"
      ? dealImpostors(guests)
      : currentRoundState.impostorIds;

  const nextRoles =
    game.slug === "mafia" ? dealMafiaRoles(guests) : currentRoundState.rolesByGuestId;
  const nextMafia =
    game.slug === "mafia" && nextRoles
      ? initMafiaState(guests, nextRoles, nowMs)
      : undefined;

  const timers = buildNextRoundTimers(
    game.slug,
    Boolean(currentRoundState.autoPilot),
    nowMs
  );

  return {
    ...currentRoundState,
    roundNumber: (currentRoundState.roundNumber ?? 1) + 1,
    promptIndex: nextIdx,
    spotlightGuestId: nextSpotlightGuestId,
    speakerLieChoice: undefined,
    customPromptText: undefined,
    customOptionA: undefined,
    customOptionB: undefined,
    whoSaidItAuthorId: wsi?.authorId,
    whoSaidItQuote: wsi?.quote,
    whoSaidItSource: wsi?.source,
    trackSongId: wdt?.songId,
    trackTitle: wdt?.title,
    trackArtist: wdt?.artist,
    trackSpotifyUrl: wdt?.spotifyUrl,
    trackSpotifyTrackId: wdt?.spotifyTrackId,
    trackArtworkUrl: wdt?.artworkUrl,
    trackSubmitterId: wdt?.submitterGuestId,
    impostorTopic: nextImpostorPrompt?.text,
    impostorCategoryHint: nextImpostorPrompt?.categoryHint,
    impostorIds: nextImpostorIds,
    impostorPhase: game.slug === "impostor" ? "voting" : undefined,
    impostorCaughtIds: undefined,
    impostorLastShotVotes: undefined,
    rolesByGuestId: nextRoles,
    mafia: nextMafia,
    charades:
      game.slug === "charades"
        ? initCharadesState(visiblePrompts.length)
        : undefined,
    trivia: game.slug === "lagos_trivia" ? { teamAnswers: {} } : undefined,
    correctChoice: undefined,
    isRevealed: false,
    pointsAwarded: false,
    responses: {},
    nextRoundReadyIds: [],
    usedQuotes: game.slug === "who_said_it" ? nextUsedQuotes : currentRoundState.usedQuotes,
    usedSongIds: game.slug === "who_dropped_track" ? nextUsedSongIds : currentRoundState.usedSongIds,
    ...timers,
  };
}
