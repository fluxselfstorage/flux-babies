import type {
  GameRecord,
  GameRoundState,
  GuestRecord,
  SongSubmissionRecord,
} from "./types";
import {
  computeImpostorRoundAwards,
  dealImpostors,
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
]);

export const AUTO_PILOT_VOTE_SECONDS = 35;
export const AUTO_PILOT_REVEAL_PAUSE_SECONDS = 12;

export function isAutoPilotVotingGame(slug: string): boolean {
  return AUTO_PILOT_VOTING_SLUGS.has(slug);
}

export function getEligibleVoters(guests: GuestRecord[]): GuestRecord[] {
  const checkedIn = guests.filter((g) => Boolean(g.checkedInAt));
  return checkedIn.length > 0 ? checkedIn : guests;
}

export function countEligibleResponses(
  responses: Record<string, string>,
  guests: GuestRecord[]
): { lockedIn: number; totalEligible: number } {
  const eligible = getEligibleVoters(guests);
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
    (gameSlug === "who_said_it"
      ? roundState.whoSaidItAuthorId
      : gameSlug === "who_dropped_track"
      ? roundState.trackSubmitterId
      : undefined);

  if (!winningAnswer) return [];

  const awards: Array<{ guestId: string; points: number; note: string }> = [];
  for (const [guestId, resp] of Object.entries(roundState.responses)) {
    if (resp === winningAnswer) {
      awards.push({
        guestId,
        points: 10,
        note: `${gameName} correct guess`,
      });
    }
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

  const { lockedIn, totalEligible } = countEligibleResponses(
    roundState.responses ?? {},
    guests
  );
  if (totalEligible > 0 && lockedIn >= totalEligible) {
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
  return !Number.isNaN(advMs) && nowMs + 500 >= advMs;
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

  const scoreAwards = autoAwardPoints
    ? computeRoundScoreAwards({
        gameSlug,
        gameName,
        roundState,
        correctChoiceOverride,
      })
    : [];

  const nextRoundState: GameRoundState = {
    ...roundState,
    isRevealed: true,
    correctChoice: correctChoiceOverride ?? roundState.correctChoice,
    pointsAwarded:
      Boolean(roundState.pointsAwarded) || scoreAwards.length > 0,
    roundEndsAt: null,
    autoAdvanceAt: roundState.autoPilot
      ? new Date(nowMs + AUTO_PILOT_REVEAL_PAUSE_SECONDS * 1000).toISOString()
      : null,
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
        nowMs + AUTO_PILOT_VOTE_SECONDS * 1000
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
      ? pickWhoSaidItFact(guests, currentRoundState.whoSaidItAuthorId)
      : null;
  const wdt =
    game.slug === "who_dropped_track"
      ? pickWhoDroppedTrack(songs, currentRoundState.trackSongId)
      : null;
  const nextImpostorTopic =
    game.slug === "impostor"
      ? visiblePrompts[nextIdx]?.text ?? game.prompts[nextIdx]?.text
      : currentRoundState.impostorTopic;
  const nextImpostorIds =
    game.slug === "impostor"
      ? dealImpostors(guests)
      : currentRoundState.impostorIds;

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
    customPromptText: undefined,
    customOptionA: undefined,
    customOptionB: undefined,
    whoSaidItAuthorId: wsi?.authorId,
    whoSaidItQuote: wsi?.quote,
    trackSongId: wdt?.songId,
    trackTitle: wdt?.title,
    trackArtist: wdt?.artist,
    trackSpotifyUrl: wdt?.spotifyUrl,
    trackSpotifyTrackId: wdt?.spotifyTrackId,
    trackArtworkUrl: wdt?.artworkUrl,
    trackSubmitterId: wdt?.submitterGuestId,
    impostorTopic: nextImpostorTopic,
    impostorIds: nextImpostorIds,
    correctChoice: undefined,
    isRevealed: false,
    pointsAwarded: false,
    responses: {},
    ...timers,
  };
}
