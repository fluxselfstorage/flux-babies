import type {
  ActiveGamePublicDTO,
  Announcement,
  AwardAdminDTO,
  AwardPublicDTO,
  AwardRecord,
  AwardVoteRecord,
  EventConfig,
  EventStage,
  GamePublicDTO,
  GameRecord,
  GameScoreAdminDTO,
  GameScoreRecord,
  GameSessionRecord,
  GuestAdminDTO,
  GuestDashboardDTO,
  GuestPublicDTO,
  GuestRecord,
  GuestSelfDTO,
  InvitePreviewDTO,
  LeaderboardDTO,
  PairingRoundDTO,
  ParkQuoteAdminDTO,
  ParkQuotePublicDTO,
  ParkQuoteRecord,
  PollAdminDTO,
  PollOptionRecord,
  PollPublicDTO,
  PollRecord,
  PollVoteRecord,
  PublicEventOverviewDTO,
  RsvpStatus,
  SongAdminDTO,
  SongPublicDTO,
  SongSubmissionRecord,
  SurprisePublicDTO,
  SurpriseRecord,
  TeamWithMembersDTO,
} from "../types";
import { normalizeGuestName } from "../randomiser";
import {
  canForceRevealRound,
  CHARADES_WORDS_PER_ACTOR,
  CHARADES_WORDS_PER_TEAM,
  getCharadesCurrentPromptIndex,
  getEligibleVoters,
  getNextRoundReadyThreshold,
  isAutoPilotVotingGame,
  TRIVIA_RACE_SECONDS,
  TRIVIA_SPEED_BONUS_POINTS,
  usesManualReadyNext,
} from "../game-autopilot";

export function toGuestPublicDTO(
  guest: GuestRecord,
  activeStageKey: EventConfig["activeStageKey"]
): GuestPublicDTO {
  const showNickname =
    Boolean(guest.checkedInAt) && activeStageKey !== "before_arrival";
  return {
    id: guest.id,
    displayName: guest.displayName,
    rsvpStatus: guest.rsvpStatus,
    checkedInAt: guest.checkedInAt,
    nickname: showNickname ? guest.nickname : "",
  };
}

export function toGuestSelfDTO(
  guest: GuestRecord,
  activeStageKey: EventConfig["activeStageKey"],
  passNumber: number
): GuestSelfDTO {
  const missionsUnlocked =
    Boolean(guest.checkedInAt) && activeStageKey !== "before_arrival";
  return {
    id: guest.id,
    passNumber,
    displayName: guest.displayName,
    rsvpStatus: guest.rsvpStatus,
    funFact: guest.funFact,
    checkedInAt: guest.checkedInAt,
    nickname: missionsUnlocked ? guest.nickname : "",
    secretMission: missionsUnlocked ? guest.secretMission : "",
    missionCompleted: guest.missionCompleted,
    missionsUnlocked,
  };
}

export function toGuestAdminDTO(
  guest: GuestRecord,
  allGuests: GuestRecord[]
): GuestAdminDTO {
  const duplicateCount = allGuests.filter(
    (other) =>
      other.id !== guest.id &&
      (other.normalizedName === guest.normalizedName ||
        other.normalizedName.includes(guest.normalizedName) ||
        guest.normalizedName.includes(other.normalizedName))
  ).length;

  return {
    id: guest.id,
    eventId: guest.eventId,
    displayName: guest.displayName,
    normalizedName: guest.normalizedName || normalizeGuestName(guest.displayName),
    inviteCode: guest.inviteCode,
    rsvpStatus: guest.rsvpStatus,
    dietaryNote: guest.dietaryNote,
    funFact: guest.funFact,
    contributionStatus: guest.contributionStatus,
    contributionAmount: guest.contributionAmount,
    contributionNote: guest.contributionNote,
    checkedInAt: guest.checkedInAt,
    nickname: guest.nickname,
    nicknameDraft: guest.nicknameDraft,
    secretMission: guest.secretMission,
    secretMissionDraft: guest.secretMissionDraft,
    missionLocked: guest.missionLocked,
    missionCompleted: guest.missionCompleted,
    sessionVersion: guest.sessionVersion,
    createdAt: guest.createdAt,
    isPotentialDuplicate: duplicateCount > 0,
  };
}

export function buildParkQuoteAdminDTOs(
  quotes: ParkQuoteRecord[],
  guestsById: Map<string, GuestRecord>
): ParkQuoteAdminDTO[] {
  return [...quotes]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((q) => ({
      id: q.id,
      quoteText: q.quoteText,
      saidBy: q.saidBy,
      submittedByName: guestsById.get(q.submittedByGuestId)?.displayName ?? "Guest",
      isHidden: q.isHidden,
      createdAt: q.createdAt,
    }));
}

export function buildParkQuotePublicDTOs(
  quotes: ParkQuoteRecord[],
  guestsById: Map<string, GuestRecord>
): ParkQuotePublicDTO[] {
  return [...quotes]
    .filter((q) => !q.isHidden)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((q) => ({
      id: q.id,
      quoteText: q.quoteText,
      saidBy: q.saidBy,
      submittedByName: guestsById.get(q.submittedByGuestId)?.displayName ?? "Guest",
      createdAt: q.createdAt,
    }));
}

export function toSurprisePublicDTO(
  surprise: SurpriseRecord | null,
  currentGuestId: string,
  guestsById: Map<string, GuestRecord>
): SurprisePublicDTO | null {
  if (!surprise || surprise.status !== "active") return null;
  const targetGuestNames = surprise.targetGuestIds
    .map((id) => guestsById.get(id)?.displayName)
    .filter((n): n is string => Boolean(n));

  const isForCurrentGuest =
    surprise.targetType === "all" ||
    surprise.targetGuestIds.includes(currentGuestId);

  return {
    id: surprise.id,
    title: surprise.title,
    prompt: surprise.prompt,
    category: surprise.category,
    targetType: surprise.targetType,
    targetGuestNames,
    isForCurrentGuest,
    triggeredAt: surprise.triggeredAt,
  };
}

export function buildSongPublicDTOs(
  songs: SongSubmissionRecord[],
  currentGuestId: string
): SongPublicDTO[] {
  return songs.map((s) => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    spotifyUrl: s.spotifyUrl,
    spotifyTrackId: s.spotifyTrackId ?? "",
    artworkUrl: s.artworkUrl ?? "",
    category: s.category,
    status: s.status,
    isMine: s.guestId === currentGuestId,
    createdAt: s.createdAt,
  }));
}

export function buildSongAdminDTOs(
  songs: SongSubmissionRecord[],
  guestsById: Map<string, GuestRecord>
): SongAdminDTO[] {
  return songs.map((s) => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    spotifyUrl: s.spotifyUrl,
    spotifyTrackId: s.spotifyTrackId ?? "",
    artworkUrl: s.artworkUrl ?? "",
    category: s.category,
    status: s.status,
    submittedByGuestId: s.guestId,
    submittedByName: guestsById.get(s.guestId)?.displayName ?? "Guest",
    createdAt: s.createdAt,
  }));
}

export function buildLeaderboardDTO(
  teams: TeamWithMembersDTO[],
  guests: GuestRecord[],
  scores: GameScoreRecord[],
  visible: boolean,
  activeStageKey: EventConfig["activeStageKey"]
): LeaderboardDTO {
  if (!visible) {
    return { visible: false, teams: [], individuals: [] };
  }

  const teamPoints = new Map<string, number>();
  const guestPoints = new Map<string, number>();

  for (const t of teams) teamPoints.set(t.id, 0);
  for (const g of guests) guestPoints.set(g.id, 0);

  for (const s of scores) {
    if (s.teamId) {
      teamPoints.set(s.teamId, (teamPoints.get(s.teamId) ?? 0) + s.points);
    }
    if (s.guestId) {
      guestPoints.set(s.guestId, (guestPoints.get(s.guestId) ?? 0) + s.points);
    }
  }

  const teamRows = teams
    .map((t) => ({
      teamId: t.id,
      name: t.name,
      color: t.color,
      points: teamPoints.get(t.id) ?? 0,
    }))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));

  const individualRows = guests
    .map((g) => ({
      guestId: g.id,
      displayName: g.displayName,
      nickname:
        Boolean(g.checkedInAt) && activeStageKey !== "before_arrival"
          ? g.nickname
          : "",
      points: guestPoints.get(g.id) ?? 0,
    }))
    .filter((i) => i.points > 0)
    .sort((a, b) => b.points - a.points || a.displayName.localeCompare(b.displayName));

  return {
    visible: true,
    teams: teamRows,
    individuals: individualRows,
  };
}

export function buildGameScoreAdminDTOs(
  scores: GameScoreRecord[],
  teams: TeamWithMembersDTO[],
  guestsById: Map<string, GuestRecord>
): GameScoreAdminDTO[] {
  const teamsById = new Map(teams.map((t) => [t.id, t]));
  return [...scores]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((s) => ({
      id: s.id,
      targetType: s.teamId ? "team" : "guest",
      targetName: s.teamId
        ? teamsById.get(s.teamId)?.name ?? "Team"
        : s.guestId
        ? guestsById.get(s.guestId)?.displayName ?? "Guest"
        : "Unknown",
      points: s.points,
      note: s.note,
      createdAt: s.createdAt,
    }));
}

export function buildPollAdminDTOs(
  polls: PollRecord[],
  options: PollOptionRecord[],
  votes: PollVoteRecord[]
): PollAdminDTO[] {
  const counts = new Map<string, number>();
  for (const v of votes) {
    counts.set(v.optionId, (counts.get(v.optionId) ?? 0) + 1);
  }
  return [...polls]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((p) => {
      const pOpts = options
        .filter((o) => o.pollId === p.id)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((o) => ({
          id: o.id,
          label: o.label,
          voteCount: counts.get(o.id) ?? 0,
        }));
      const totalVotes = pOpts.reduce((acc, o) => acc + o.voteCount, 0);
      return {
        id: p.id,
        question: p.question,
        status: p.status,
        hideResultsUntilClosed: p.hideResultsUntilClosed,
        resultsRevealed: p.resultsRevealed,
        totalVotes,
        createdAt: p.createdAt,
        options: pOpts,
      };
    });
}

export function buildPollPublicDTOs(
  polls: PollRecord[],
  options: PollOptionRecord[],
  votes: PollVoteRecord[],
  currentGuestId: string
): PollPublicDTO[] {
  const counts = new Map<string, number>();
  const myChoiceByPoll = new Map<string, string>();
  const totalByPoll = new Map<string, number>();

  for (const v of votes) {
    counts.set(v.optionId, (counts.get(v.optionId) ?? 0) + 1);
    totalByPoll.set(v.pollId, (totalByPoll.get(v.pollId) ?? 0) + 1);
    if (v.guestId === currentGuestId) {
      myChoiceByPoll.set(v.pollId, v.optionId);
    }
  }

  return [...polls]
    .filter((p) => p.status === "open" || p.status === "closed")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((p) => {
      const resultsVisible =
        p.resultsRevealed || (!p.hideResultsUntilClosed && p.status === "closed");
      const pOpts = options
        .filter((o) => o.pollId === p.id)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((o) => ({
          id: o.id,
          label: o.label,
          ...(resultsVisible ? { voteCount: counts.get(o.id) ?? 0 } : {}),
        }));

      return {
        id: p.id,
        question: p.question,
        status: p.status as "open" | "closed",
        resultsVisible,
        myOptionId: myChoiceByPoll.get(p.id) ?? null,
        totalVotes: totalByPoll.get(p.id) ?? 0,
        options: pOpts,
      };
    });
}

export function buildAwardAdminDTOs(
  awards: AwardRecord[],
  awardVotes: AwardVoteRecord[],
  guestsById: Map<string, GuestRecord>
): AwardAdminDTO[] {
  return [...awards]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((a) => {
      const votesForAward = awardVotes.filter((v) => v.awardId === a.id);
      const tally = new Map<string, number>();
      for (const v of votesForAward) {
        tally.set(v.nomineeGuestId, (tally.get(v.nomineeGuestId) ?? 0) + 1);
      }
      const topNominees = [...tally.entries()]
        .map(([guestId, votes]) => ({
          guestId,
          displayName: guestsById.get(guestId)?.displayName ?? "Guest",
          votes,
        }))
        .sort((x, y) => y.votes - x.votes);

      return {
        id: a.id,
        title: a.title,
        description: a.description,
        winnerGuestId: a.winnerGuestId,
        winnerName: a.winnerGuestId
          ? guestsById.get(a.winnerGuestId)?.displayName ?? null
          : null,
        isRevealed: a.isRevealed,
        sortOrder: a.sortOrder,
        totalVotes: votesForAward.length,
        topNominees,
      };
    });
}

export function buildAwardPublicDTOs(
  awards: AwardRecord[],
  awardVotes: AwardVoteRecord[],
  guestsById: Map<string, GuestRecord>,
  currentGuestId: string
): AwardPublicDTO[] {
  const myNomineeByAward = new Map<string, string>();
  for (const v of awardVotes) {
    if (v.voterGuestId === currentGuestId) {
      myNomineeByAward.set(v.awardId, v.nomineeGuestId);
    }
  }

  return [...awards]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((a) => ({
      id: a.id,
      title: a.title,
      description: a.description,
      isRevealed: a.isRevealed,
      winnerName:
        a.isRevealed && a.winnerGuestId
          ? guestsById.get(a.winnerGuestId)?.displayName ?? null
          : null,
      myNomineeGuestId: myNomineeByAward.get(a.id) ?? null,
      sortOrder: a.sortOrder,
    }));
}

function toGamePublicDTO(
  game: GameRecord,
  includeSpicyPrompts: boolean
): GamePublicDTO {
  const filteredPrompts =
    game.slug === "impostor"
      ? [] // Never expose Impostor word bank in guest DTO
      : game.prompts
          .filter((p) => includeSpicyPrompts || p.tag !== "spicy")
          .map((p) => ({
            id: p.id,
            text: p.text,
            optionA: p.optionA,
            optionB: p.optionB,
            optionC: p.optionC,
            optionD: p.optionD,
            tag: p.tag,
          }));

  return {
    id: game.id,
    slug: game.slug,
    name: game.name,
    category: game.category,
    engineType: game.engineType,
    vibeTag: game.vibeTag,
    description: game.description,
    format: game.format,
    phoneInvolvement: game.phoneInvolvement,
    participantCount: game.participantCount,
    durationMinutes: game.durationMinutes,
    instructions: game.instructions,
    scoringRules: game.scoringRules,
    prompts: filteredPrompts,
  };
}

export function sanitizeActiveGameDTO(params: {
  session: GameSessionRecord | null;
  game: GameRecord | null;
  includeSpicyPrompts: boolean;
  guestsById: Map<string, GuestRecord>;
  currentGuestId: string;
  teams?: TeamWithMembersDTO[];
}): ActiveGamePublicDTO | null {
  const {
    session,
    game,
    includeSpicyPrompts,
    guestsById,
    currentGuestId,
    teams = [],
  } = params;
  if (!session || !game || session.status !== "active") return null;

  const publicGame = toGamePublicDTO(game, includeSpicyPrompts);
  const rs = session.roundState;
  const visibleSourcePrompts = game.prompts.filter(
    (p) => includeSpicyPrompts || p.tag !== "spicy"
  );
  const prompts = publicGame.prompts;
  const effectiveTotalPrompts =
    game.slug === "impostor" ? visibleSourcePrompts.length : prompts.length;
  const safeIdx =
    effectiveTotalPrompts > 0
      ? Math.max(0, Math.min(effectiveTotalPrompts - 1, rs.promptIndex ?? 0))
      : 0;
  const basePrompt = prompts[safeIdx] ?? null;

  let currentPrompt = basePrompt
    ? {
        ...basePrompt,
        text: rs.customPromptText || basePrompt.text,
        optionA: rs.customOptionA || basePrompt.optionA,
        optionB: rs.customOptionB || basePrompt.optionB,
      }
    : null;

  if (game.slug === "who_said_it" && rs.whoSaidItQuote) {
    currentPrompt = {
      id: `wsi-${safeIdx}`,
      text: rs.whoSaidItQuote,
      optionA: undefined,
      optionB: undefined,
      tag: "connection",
    };
  }

  if (game.slug === "impostor") {
    // NEVER leak the secret topic word via currentPrompt (Impostors must not see it!)
    currentPrompt = {
      id: `imp-${safeIdx}`,
      text: "Peek at your private card, give a 1-word clue offline, then vote out the Impostor.",
      optionA: undefined,
      optionB: undefined,
      tag: "fun",
    };
  }

  const charadesStateRaw = rs.charades;
  const revealedTeams = [...teams].sort((a, b) => a.sortOrder - b.sortOrder);
  if (game.slug === "charades" && charadesStateRaw) {
    // NEVER leak the secret Charades prompt to non-actors during acting!
    currentPrompt = null;
  }

  const responses = rs.responses ?? {};
  const isRevealed = Boolean(rs.isRevealed);
  const myChoice =
    game.slug === "two_truths" && rs.spotlightGuestId === currentGuestId
      ? rs.speakerLieChoice ?? null
      : responses[currentGuestId] ?? null;
  const totalResponses = Object.keys(responses).length;

  const firstNameOf = (id: string) => {
    const full = guestsById.get(id)?.displayName?.trim() ?? id;
    return full.split(/\s+/)[0] || full;
  };

  let tally: ActiveGamePublicDTO["tally"];
  if (isRevealed) {
    const counts = new Map<string, number>();
    const votersByChoice = new Map<string, string[]>();
    for (const [guestId, val] of Object.entries(responses)) {
      counts.set(val, (counts.get(val) ?? 0) + 1);
      const list = votersByChoice.get(val) ?? [];
      list.push(firstNameOf(guestId));
      votersByChoice.set(val, list);
    }
    if (game.slug === "would_you_rather" && currentPrompt) {
      tally = [
        {
          key: "A",
          label: currentPrompt.optionA ?? "Option A",
          count: counts.get("A") ?? 0,
          voterNames: votersByChoice.get("A") ?? [],
        },
        {
          key: "B",
          label: currentPrompt.optionB ?? "Option B",
          count: counts.get("B") ?? 0,
          voterNames: votersByChoice.get("B") ?? [],
        },
      ];
    } else if (game.slug === "two_truths") {
      tally = ["1", "2", "3"].map((n) => ({
        key: n,
        label: `Statement #${n}`,
        count: counts.get(n) ?? 0,
      }));
    } else if (game.slug === "lagos_trivia" && currentPrompt) {
      tally = (["A", "B", "C", "D"] as const).map((letter) => ({
        key: letter,
        label:
          (letter === "A"
            ? currentPrompt?.optionA
            : letter === "B"
            ? currentPrompt?.optionB
            : letter === "C"
            ? currentPrompt?.optionC
            : currentPrompt?.optionD) ?? `Option ${letter}`,
        count: counts.get(letter) ?? 0,
      }));
    } else {
      tally = [...counts.entries()]
        .map(([guestId, count]) => ({
          key: guestId,
          label: guestsById.get(guestId)?.displayName ?? guestId,
          count,
        }))
        .sort((a, b) => b.count - a.count);
    }
  }

  const currentTrack =
    game.slug === "who_dropped_track" && rs.trackTitle
      ? {
          title: rs.trackTitle,
          artist: rs.trackArtist ?? "",
          spotifyUrl: rs.trackSpotifyUrl ?? "",
          spotifyTrackId: rs.trackSpotifyTrackId ?? "",
          artworkUrl: rs.trackArtworkUrl ?? "",
        }
      : null;

  const revealedAuthorName =
    isRevealed && game.slug === "who_said_it"
      ? rs.whoSaidItAuthorId
        ? guestsById.get(rs.whoSaidItAuthorId)?.displayName ?? null
        : null
      : isRevealed && game.slug === "who_dropped_track"
      ? rs.trackSubmitterId
        ? guestsById.get(rs.trackSubmitterId)?.displayName ?? null
        : null
      : undefined;

  const impostorIds = rs.impostorIds ?? [];
  const impostorFallbackPrompt = visibleSourcePrompts[safeIdx] ?? null;
  const impostorPhase =
    game.slug === "impostor"
      ? rs.impostorPhase ?? (isRevealed ? "revealed" : "voting")
      : undefined;
  const impostorHint =
    rs.impostorCategoryHint ?? impostorFallbackPrompt?.categoryHint ?? null;
  const impostorCard =
    game.slug === "impostor"
      ? impostorIds.length > 0
        ? impostorIds.includes(currentGuestId)
          ? { isImpostor: true, word: null, categoryHint: impostorHint }
          : {
              isImpostor: false,
              word: rs.impostorTopic ?? impostorFallbackPrompt?.text ?? null,
              categoryHint: null,
            }
        : null
      : undefined;

  const caughtImpostorNames =
    game.slug === "impostor" &&
    (impostorPhase === "last_shot" || isRevealed) &&
    rs.impostorCaughtIds?.length
      ? rs.impostorCaughtIds
          .map((id) => guestsById.get(id)?.displayName)
          .filter((name): name is string => Boolean(name))
      : undefined;

  const lastShotVotes = rs.impostorLastShotVotes ?? {};
  const lastShotEligibleCount = getEligibleVoters([
    ...guestsById.values(),
  ]).filter((g) => !impostorIds.includes(g.id)).length;
  const lastShotCounts =
    game.slug === "impostor" && impostorPhase === "last_shot"
      ? {
          yes: Object.values(lastShotVotes).filter((v) => v === "yes").length,
          no: Object.values(lastShotVotes).filter((v) => v === "no").length,
          totalNonImpostors: lastShotEligibleCount,
        }
      : undefined;

  const revealedImpostorNames =
    isRevealed && game.slug === "impostor"
      ? impostorIds
          .map((id) => guestsById.get(id)?.displayName)
          .filter((name): name is string => Boolean(name))
      : undefined;

  const revealedImpostorTopic =
    isRevealed && game.slug === "impostor" && impostorPhase !== "last_shot"
      ? rs.impostorTopic ?? impostorFallbackPrompt?.text ?? undefined
      : undefined;

  const allGuestsList = [...guestsById.values()];
  const eligibleGuestsList = getEligibleVoters(allGuestsList);

  // Strictly private Zero-Host Mafia state
  const myMafiaRole =
    game.slug === "mafia" ? rs.rolesByGuestId?.[currentGuestId] ?? null : null;
  let mafiaState: ActiveGamePublicDTO["mafiaState"];
  if (game.slug === "mafia" && rs.mafia) {
    const m = rs.mafia;
    const isAlive = m.aliveGuestIds.includes(currentGuestId);
    const myMafiaPartners =
      myMafiaRole === "Mafia"
        ? Object.entries(rs.rolesByGuestId ?? {}).filter(
            ([id, role]) => role === "Mafia" && id !== currentGuestId
          )
        : [];
    const myMafiaPartnerIds = myMafiaPartners.map(([id]) => id);
    const myMafiaPartnerNames = myMafiaPartners.map(
      ([id]) => guestsById.get(id)?.displayName ?? "Partner"
    );
    let partnerNightHint:
      | { partnerName: string; targetName: string }
      | null
      | undefined;
    if (myMafiaRole === "Mafia" && m.phase === "night") {
      partnerNightHint = null;
      const partnerId = Object.entries(rs.rolesByGuestId ?? {}).find(
        ([id, role]) =>
          role === "Mafia" &&
          id !== currentGuestId &&
          m.aliveGuestIds.includes(id) &&
          Boolean(m.nightActions[id])
      )?.[0];
      if (partnerId) {
        const targetId = m.nightActions[partnerId];
        partnerNightHint = {
          partnerName: firstNameOf(partnerId),
          targetName: guestsById.get(targetId)?.displayName ?? "Player",
        };
      }
    }
    const myDetectiveClues =
      myMafiaRole === "Detective" ? m.detectiveClues[currentGuestId] ?? [] : [];
    const submittedCount =
      m.phase === "peek"
        ? (m.readyGuestIds ?? []).filter((id) => m.aliveGuestIds.includes(id))
            .length
        : m.phase === "night"
        ? Object.keys(m.nightActions).filter((id) =>
            m.aliveGuestIds.includes(id)
          ).length
        : m.phase === "day_vote"
        ? Object.keys(m.dayVotes).filter((id) => m.aliveGuestIds.includes(id))
            .length
        : 0;
    const myActionSubmitted =
      m.phase === "peek"
        ? (m.readyGuestIds ?? []).includes(currentGuestId)
        : m.phase === "night"
        ? Boolean(m.nightActions[currentGuestId])
        : m.phase === "day_vote"
        ? Boolean(m.dayVotes[currentGuestId])
        : false;
    let mafiaWaitingOnNames: string[] | undefined;
    if (
      m.phase !== "game_over" &&
      m.aliveGuestIds.length > 0 &&
      submittedCount >= Math.ceil(m.aliveGuestIds.length / 2) &&
      submittedCount < m.aliveGuestIds.length
    ) {
      const actedSet =
        m.phase === "peek"
          ? new Set(m.readyGuestIds ?? [])
          : m.phase === "night"
          ? new Set(Object.keys(m.nightActions))
          : new Set(Object.keys(m.dayVotes));
      const pending = m.aliveGuestIds
        .filter((id) => !actedSet.has(id))
        .map((id) => firstNameOf(id));
      if (pending.length > 0) mafiaWaitingOnNames = pending;
    }
    let sharpestVillager:
      | { displayName: string; hits: number }
      | null
      | undefined;
    if (m.phase === "game_over") {
      const top = Object.entries(m.villagerInstinctHits ?? {})
        .filter(([, hits]) => hits > 0)
        .sort((a, b) => b[1] - a[1])[0];
      sharpestVillager = top
        ? {
            displayName: guestsById.get(top[0])?.displayName ?? "Villager",
            hits: top[1],
          }
        : null;
    }
    mafiaState = {
      phase: m.phase,
      dayNumber: m.dayNumber,
      aliveGuestIds: m.aliveGuestIds,
      eliminated: m.eliminated,
      lastDawnSummary: m.lastDawnSummary,
      winner: m.winner,
      myMafiaPartnerNames,
      ...(myMafiaRole === "Mafia" ? { myMafiaPartnerIds } : {}),
      myDetectiveClues,
      myActionSubmitted,
      submittedCount,
      totalNeeded: m.aliveGuestIds.length,
      phaseEndsAt: m.phaseEndsAt,
      isAlive,
      ...(partnerNightHint !== undefined ? { partnerNightHint } : {}),
      ...(sharpestVillager !== undefined ? { sharpestVillager } : {}),
      ...(mafiaWaitingOnNames ? { waitingOnNames: mafiaWaitingOnNames } : {}),
    };
  }

  // Strictly private Zero-Host Charades state (45s Relay + Opposing Referees)
  let charadesState: ActiveGamePublicDTO["charadesState"];
  if (game.slug === "charades" && charadesStateRaw) {
    const activeTeams = [...revealedTeams]
      .filter((t) => t.members.length > 0)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const activeTeam =
      activeTeams.length > 0
        ? activeTeams[charadesStateRaw.activeTeamIndex % activeTeams.length]
        : null;
    const myTeam = activeTeams.find((t) =>
      t.members.some((m) => m.guestId === currentGuestId)
    );
    const isUnassigned = activeTeams.length > 0 && !myTeam;
    const isMyTeamActive = Boolean(
      activeTeam && myTeam && activeTeam.id === myTeam.id
    );
    const isActorMe = charadesStateRaw.actorGuestId === currentGuestId;
    const isOpposingTeam = activeTeam
      ? Boolean(myTeam && myTeam.id !== activeTeam.id)
      : !isActorMe;
    const nextActorGuestId = charadesStateRaw.nextActorGuestId ?? null;
    const isNextActorMe = Boolean(
      nextActorGuestId && nextActorGuestId === currentGuestId
    );
    const activePromptIdx = getCharadesCurrentPromptIndex(
      charadesStateRaw,
      activeTeam?.id ?? null,
      safeIdx
    );
    const safeCharadesIdx =
      visibleSourcePrompts.length > 0
        ? activePromptIdx % visibleSourcePrompts.length
        : 0;
    // STRICTLY hide secret word from active team's guessers!
    // Only the Actor and the Opposing Team Referees see the word.
    const secretPromptText =
      charadesStateRaw.status === "acting" && (isActorMe || isOpposingTeam)
        ? visibleSourcePrompts[safeCharadesIdx]?.text ?? null
        : null;
    // STRICTLY hide live word feed from active team (both guessers and actor)!
    // Only Opposing Team Referees see the live feed of scored/skipped words.
    const opposingLiveFeed = isOpposingTeam
      ? charadesStateRaw.turnFeed ?? []
      : undefined;

    charadesState = {
      activeTeamIndex: charadesStateRaw.activeTeamIndex,
      activeTeamId: activeTeam?.id ?? null,
      activeTeamName: activeTeam?.name ?? "Crew",
      actorGuestId: charadesStateRaw.actorGuestId,
      actorName: charadesStateRaw.actorGuestId
        ? guestsById.get(charadesStateRaw.actorGuestId)?.displayName ?? null
        : null,
      nextActorGuestId,
      nextActorName: nextActorGuestId
        ? guestsById.get(nextActorGuestId)?.displayName ?? null
        : null,
      isNextActorMe,
      isMyTeamActive,
      isActorMe,
      isOpposingTeam,
      isUnassigned,
      status: charadesStateRaw.status,
      turnEndsAt: charadesStateRaw.turnEndsAt,
      actorWordsCompleted: charadesStateRaw.actorWordsCompleted ?? 0,
      wordsPerActor: CHARADES_WORDS_PER_ACTOR,
      teamProgress: activeTeams.map((t) => ({
        teamId: t.id,
        teamName: t.name,
        color: t.color,
        score: charadesStateRaw.teamScores?.[t.id] ?? 0,
        actedCount: (charadesStateRaw.actedGuestIdsByTeam?.[t.id] ?? []).length,
        totalMembers: t.members.length,
        wordsCompleted: charadesStateRaw.teamWordsGuessed?.[t.id] ?? 0,
        targetWords: Math.min(
          CHARADES_WORDS_PER_TEAM,
          charadesStateRaw.teamDecks?.[t.id]?.length ?? CHARADES_WORDS_PER_TEAM
        ),
      })),
      secretPrompt: secretPromptText,
      ...(opposingLiveFeed !== undefined ? { opposingLiveFeed } : {}),
      lastOutcome: charadesStateRaw.lastOutcome,
      lastActorName: charadesStateRaw.lastActorName,
      lastTeamName: charadesStateRaw.lastTeamName,
      lastPromptText: charadesStateRaw.lastPromptText,
      lastTurnPoints: charadesStateRaw.lastTurnPoints,
      lastTurnGuessedCount: charadesStateRaw.lastTurnGuessedCount,
      winnerTeamIds: charadesStateRaw.winnerTeamIds,
    };
  }

  // Zero-Host Knowledge Rival (4-Min, 30-Q Captain Huddle Race)
  let triviaState: ActiveGamePublicDTO["triviaState"];
  let triviaCorrectChoice: string | undefined;
  if (game.slug === "lagos_trivia") {
    const activeTeams = [...revealedTeams]
      .filter((t) => t.members.length > 0)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const myTeam = activeTeams.find((t) =>
      t.members.some((m) => m.guestId === currentGuestId)
    );
    const triviaRaw = rs.trivia;
    const status = triviaRaw?.status ?? "picking_captains";
    const totalQuestions = visibleSourcePrompts.length;
    const myCaptain = myTeam
      ? triviaRaw?.captainsByTeamId?.[myTeam.id] ?? null
      : null;
    const myProg = myTeam ? triviaRaw?.teamProgress?.[myTeam.id] : undefined;
    const myCurrentIdx = myProg?.currentIndex ?? 0;
    const myTeamFinished = Boolean(
      myProg?.finishedAt || (totalQuestions > 0 && myCurrentIdx >= totalQuestions)
    );
    const myRawPrompt =
      status === "racing" && !myTeamFinished && totalQuestions > 0
        ? visibleSourcePrompts[myCurrentIdx]
        : null;
    const myCurrentPrompt = myRawPrompt
      ? {
          id: myRawPrompt.id,
          text: myRawPrompt.text,
          tag: myRawPrompt.tag,
          optionA: myRawPrompt.optionA,
          optionB: myRawPrompt.optionB,
          optionC: myRawPrompt.optionC,
          optionD: myRawPrompt.optionD,
          categoryHint: myRawPrompt.categoryHint,
        }
      : null;

    triviaState = {
      status,
      myTeamId: myTeam?.id ?? null,
      myTeamName: myTeam?.name ?? null,
      isUnassigned: activeTeams.length > 0 && !myTeam,
      isMyTeamCaptain: Boolean(myCaptain && myCaptain.guestId === currentGuestId),
      myTeamCaptainName: myCaptain?.displayName ?? null,
      raceEndsAt: triviaRaw?.raceEndsAt ?? null,
      raceDurationSeconds: triviaRaw?.raceDurationSeconds ?? TRIVIA_RACE_SECONDS,
      totalQuestions,
      myCurrentQuestionIndex: myCurrentIdx,
      myCurrentPrompt,
      myTeamFinished,
      myTeamFinishedAt: myProg?.finishedAt ?? null,
      teams: activeTeams.map((t) => {
        const cap = triviaRaw?.captainsByTeamId?.[t.id] ?? null;
        const prog = triviaRaw?.teamProgress?.[t.id];
        const answeredCount = prog ? Object.keys(prog.answers ?? {}).length : 0;
        const gotBonus = Boolean(prog?.speedBonus);
        const totalPoints = prog
          ? prog.correctCount * 10 + (gotBonus ? TRIVIA_SPEED_BONUS_POINTS : 0)
          : 0;
        return {
          teamId: t.id,
          teamName: t.name,
          color: t.color,
          captainName: cap?.displayName ?? null,
          answeredCount,
          finished: Boolean(prog?.finishedAt),
          finishedAt: prog?.finishedAt ?? null,
          ...(status === "match_over"
            ? {
                correctCount: prog?.correctCount ?? 0,
                totalPoints,
                speedBonus: gotBonus,
              }
            : {}),
        };
      }),
      ...(status === "match_over" && triviaRaw?.winnerTeamIds
        ? { winnerTeamIds: triviaRaw.winnerTeamIds }
        : {}),
    };
    triviaCorrectChoice = undefined;
  }

  const eligibleVoters =
    game.slug === "two_truths" && rs.spotlightGuestId
      ? eligibleGuestsList.filter((g) => g.id !== rs.spotlightGuestId).length
      : eligibleGuestsList.length;

  const isStandardVoting =
    isAutoPilotVotingGame(game.slug) &&
    game.slug !== "lagos_trivia" &&
    !(game.slug === "impostor" && impostorPhase === "last_shot");

  const canForceReveal =
    isStandardVoting && !isRevealed
      ? canForceRevealRound(game.slug, rs, allGuestsList)
      : false;

  let waitingOnNames: string[] | undefined;
  if (isStandardVoting && !isRevealed) {
    if (game.slug === "two_truths" && rs.spotlightGuestId) {
      const voters = eligibleGuestsList.filter(
        (g) => g.id !== rs.spotlightGuestId
      );
      const lockedCount = voters.filter((g) => Boolean(responses[g.id])).length;
      if (voters.length > 0 && lockedCount >= Math.ceil(voters.length / 2)) {
        const pending = voters
          .filter((g) => !responses[g.id])
          .map((g) => firstNameOf(g.id));
        if (!rs.speakerLieChoice) {
          pending.push(`${firstNameOf(rs.spotlightGuestId)} (speaker)`);
        }
        if (pending.length > 0) waitingOnNames = pending;
      }
    } else if (eligibleGuestsList.length > 0) {
      const lockedCount = eligibleGuestsList.filter((g) =>
        Boolean(responses[g.id])
      ).length;
      if (
        lockedCount >= Math.ceil(eligibleGuestsList.length / 2) &&
        lockedCount < eligibleGuestsList.length
      ) {
        const pending = eligibleGuestsList
          .filter((g) => !responses[g.id])
          .map((g) => firstNameOf(g.id));
        if (pending.length > 0) waitingOnNames = pending;
      }
    }
  }

  let nextRoundReadyCount: number | undefined;
  let nextRoundReadyNeeded: number | undefined;
  let myReadyForNext: boolean | undefined;
  if (isRevealed && usesManualReadyNext(game.slug)) {
    const eligibleIds = new Set(eligibleGuestsList.map((g) => g.id));
    const readyList = rs.nextRoundReadyIds ?? [];
    nextRoundReadyCount = readyList.filter((id) => eligibleIds.has(id)).length;
    nextRoundReadyNeeded = getNextRoundReadyThreshold(eligibleGuestsList.length);
    myReadyForNext = readyList.includes(currentGuestId);
  }

  const resolvedCorrectChoice = isRevealed
    ? triviaCorrectChoice ??
      rs.correctChoice ??
      (game.slug === "two_truths" ? rs.speakerLieChoice : undefined)
    : undefined;

  return {
    sessionId: session.id,
    game: publicGame,
    status: "active",
    roundNumber: rs.roundNumber ?? 1,
    promptIndex: safeIdx,
    totalPrompts: effectiveTotalPrompts,
    currentPrompt,
    ...(currentTrack ? { currentTrack } : {}),
    spotlightGuestId: rs.spotlightGuestId ?? null,
    spotlightGuestName: rs.spotlightGuestId
      ? guestsById.get(rs.spotlightGuestId)?.displayName ?? null
      : null,
    isSpotlightMe:
      game.slug === "two_truths"
        ? rs.spotlightGuestId === currentGuestId
        : undefined,
    speakerLieLocked:
      game.slug === "two_truths" ? Boolean(rs.speakerLieChoice) : undefined,
    isRevealed,
    myChoice,
    totalResponses,
    eligibleVoters,
    autoPilot: Boolean(rs.autoPilot),
    roundEndsAt: rs.roundEndsAt ?? null,
    autoAdvanceAt: rs.autoAdvanceAt ?? null,
    ...(canForceReveal ? { canForceReveal: true } : {}),
    ...(waitingOnNames ? { waitingOnNames } : {}),
    ...(nextRoundReadyNeeded !== undefined
      ? {
          nextRoundReadyCount,
          nextRoundReadyNeeded,
          myReadyForNext,
        }
      : {}),
    ...(isRevealed ? { tally } : {}),
    ...(revealedAuthorName !== undefined ? { revealedAuthorName } : {}),
    ...(isRevealed && game.slug === "who_said_it" && rs.whoSaidItSource
      ? { whoSaidItSource: rs.whoSaidItSource }
      : {}),
    ...(resolvedCorrectChoice
      ? { revealedCorrectChoice: resolvedCorrectChoice }
      : {}),
    ...(revealedImpostorNames !== undefined ? { revealedImpostorNames } : {}),
    ...(revealedImpostorTopic !== undefined ? { revealedImpostorTopic } : {}),
    ...(impostorPhase !== undefined ? { impostorPhase } : {}),
    ...(caughtImpostorNames !== undefined ? { caughtImpostorNames } : {}),
    ...(game.slug === "impostor" && impostorPhase === "last_shot"
      ? { myLastShotVote: lastShotVotes[currentGuestId] ?? null, lastShotCounts }
      : {}),
    ...(game.slug === "mafia" ? { mySecretRole: myMafiaRole } : {}),
    ...(mafiaState ? { mafiaState } : {}),
    ...(impostorCard !== undefined ? { impostorCard } : {}),
    ...(charadesState ? { charadesState } : {}),
    ...(triviaState ? { triviaState } : {}),
  };
}

export function sanitizePublicOverview(
  mode: "demo" | "supabase",
  event: EventConfig,
  stages: EventStage[],
  guests: GuestRecord[]
): PublicEventOverviewDTO {
  const sortedStages = [...stages].sort((a, b) => a.sortOrder - b.sortOrder);
  const activeStage =
    sortedStages.find((s) => s.stageKey === event.activeStageKey) ??
    sortedStages[0];

  return {
    mode,
    event: {
      id: event.id,
      name: event.name,
      tagline: event.tagline,
      eventDate: event.eventDate,
      venueName: event.venueName,
      venueAddress: event.venueAddress,
      venueMapsUrl: event.venueMapsUrl,
      dressCode: event.dressCode,
      activeStageKey: event.activeStageKey,
      checkInOpen: event.checkInOpen,
      maxSongsPerGuest: event.maxSongsPerGuest,
    },
    activeStage,
    checkedInCount: guests.filter((g) => Boolean(g.checkedInAt)).length,
    totalGuestsCount: guests.length,
    guests: guests
      .slice()
      .sort((a, b) => a.displayName.localeCompare(b.displayName))
      .map((g) => ({
        id: g.id,
        displayName: g.displayName,
        checkedIn: Boolean(g.checkedInAt),
      })),
  };
}

export function buildInvitePreviewDTO(
  event: EventConfig,
  guest: {
    id: string;
    displayName: string;
    inviteCode: string;
    rsvpStatus: RsvpStatus;
    createdAt: string;
  },
  allGuests: Array<{ id: string; createdAt: string }>
): InvitePreviewDTO {
  const passSorted = [...allGuests].sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)
  );
  const idx = passSorted.findIndex((g) => g.id === guest.id);
  const passNumber = Math.max(1, idx + 1);
  const displayName = guest.displayName.trim();
  const firstName = displayName.split(/\s+/)[0] || "Friend";

  return {
    inviteCode: guest.inviteCode,
    firstName,
    displayName,
    passNumber,
    totalGuests: Math.max(passSorted.length, passNumber),
    eventName: event.name,
    eventDate: event.eventDate,
    venueName: event.venueName,
    venueAddress: event.venueAddress,
    dressCode: event.dressCode,
    maxSongsPerGuest: event.maxSongsPerGuest,
    rsvpStatus: guest.rsvpStatus,
    activeStageKey: event.activeStageKey,
  };
}

export function lookupInvitePreview(
  event: EventConfig,
  guests: Array<{
    id: string;
    displayName: string;
    inviteCode: string;
    rsvpStatus: RsvpStatus;
    createdAt: string;
  }>,
  inviteCode: string
): InvitePreviewDTO | null {
  const clean = inviteCode.trim().toUpperCase();
  if (!clean) return null;
  const matched = guests.find(
    (g) => g.inviteCode.trim().toUpperCase() === clean
  );
  if (!matched) return null;
  return buildInvitePreviewDTO(event, matched, guests);
}

export function sanitizeGuestDashboard(params: {
  mode: "demo" | "supabase";
  event: EventConfig;
  stages: EventStage[];
  currentGuest: GuestRecord;
  allGuests: GuestRecord[];
  announcements: Announcement[];
  teams: TeamWithMembersDTO[];
  pairingRounds: PairingRoundDTO[];
  surprises: SurpriseRecord[];
  songs: SongSubmissionRecord[];
  songVotes?: unknown[];
  parkQuotes?: ParkQuoteRecord[];
  games?: GameRecord[];
  gameSessions?: GameSessionRecord[];
  gameScores?: GameScoreRecord[];
  polls?: PollRecord[];
  pollOptions?: PollOptionRecord[];
  pollVotes?: PollVoteRecord[];
  awards?: AwardRecord[];
  awardVotes?: AwardVoteRecord[];
}): GuestDashboardDTO {
  const {
    mode,
    event,
    stages,
    currentGuest,
    allGuests,
    announcements,
    teams,
    pairingRounds,
    surprises,
    songs,
    parkQuotes = [],
    games = [],
    gameSessions = [],
    gameScores = [],
    polls = [],
    pollOptions = [],
    pollVotes = [],
    awards = [],
    awardVotes = [],
  } = params;

  const sortedStages = [...stages].sort((a, b) => a.sortOrder - b.sortOrder);
  const activeIdx = sortedStages.findIndex(
    (s) => s.stageKey === event.activeStageKey
  );
  const activeStage = sortedStages[activeIdx >= 0 ? activeIdx : 0];
  const nextStage =
    activeIdx >= 0 && activeIdx + 1 < sortedStages.length
      ? sortedStages[activeIdx + 1]
      : null;

  const passSorted = [...allGuests].sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)
  );
  const passNumber = Math.max(
    1,
    passSorted.findIndex((g) => g.id === currentGuest.id) + 1
  );

  const guestsById = new Map(allGuests.map((g) => [g.id, g]));

  // Strictly filter out unrevealed teams & pairings server-side
  const revealedTeams = teams
    .filter((t) => t.isRevealed)
    .map((t) => ({
      ...t,
      members: t.members.map((m) => ({
        ...m,
        nickname:
          event.activeStageKey !== "before_arrival" ? m.nickname : "",
      })),
    }));

  const teamRevealKey =
    revealedTeams.length > 0
      ? revealedTeams
          .map(
            (t) =>
              `${t.id}:${t.members
                .map((m) => m.guestId)
                .sort()
                .join(",")}`
          )
          .join("|")
      : "";

  const revealedPairingRound =
    pairingRounds
      .filter((r) => r.isRevealed)
      .sort((a, b) => b.roundNumber - a.roundNumber)[0] ?? null;

  const activeSurpriseRaw =
    surprises.find((s) => s.status === "active") ?? null;

  const approvedSongs = buildSongPublicDTOs(
    songs.filter((s) => s.status === "approved"),
    currentGuest.id
  );

  const myRawSubmissions = songs.filter((s) => s.guestId === currentGuest.id);
  const mySubmissions = buildSongPublicDTOs(myRawSubmissions, currentGuest.id);
  const activeSubmittedCount = myRawSubmissions.filter(
    (s) => s.status !== "rejected"
  ).length;

  const activeSession =
    gameSessions.find((s) => s.status === "active") ?? null;
  const activeGameRecord = activeSession
    ? games.find((g) => g.id === activeSession.gameId) ?? null
    : null;

  return {
    mode,
    event: {
      id: event.id,
      name: event.name,
      tagline: event.tagline,
      eventDate: event.eventDate,
      venueName: event.venueName,
      venueAddress: event.venueAddress,
      venueMapsUrl: event.venueMapsUrl,
      parkSpotNote: event.parkSpotNote,
      parkSpotMapUrl: event.parkSpotMapUrl,
      bringChecklist: event.bringChecklist,
      sharedAlbumUrl: event.sharedAlbumUrl,
      activeStageKey: event.activeStageKey,
      checkInOpen: event.checkInOpen,
      includeSpicyPrompts: event.includeSpicyPrompts,
      leaderboardVisible: event.leaderboardVisible,
      awardsVotingOpen: event.awardsVotingOpen,
      screenDownActive: event.screenDownActive,
      screenDownTitle: event.screenDownTitle,
      screenDownInstructions: event.screenDownInstructions,
      screenDownStartedAt: event.screenDownStartedAt,
      playlistSubmissionsOpen: event.playlistSubmissionsOpen,
      maxSongsPerGuest: event.maxSongsPerGuest,
      spotifyPlaylistUrl: event.spotifyPlaylistUrl,
      dressCode: event.dressCode,
      contributionBankName: event.contributionBankName,
      contributionAccountNumber: event.contributionAccountNumber,
      contributionAccountName: event.contributionAccountName,
      contributionAmountNote: event.contributionAmountNote,
    },
    stages: sortedStages,
    activeStage,
    nextStage,
    self: toGuestSelfDTO(currentGuest, event.activeStageKey, passNumber),
    announcements: [...announcements].sort(
      (a, b) =>
        Number(b.isPinned) - Number(a.isPinned) ||
        b.createdAt.localeCompare(a.createdAt)
    ),
    activeSurprise: toSurprisePublicDTO(
      activeSurpriseRaw,
      currentGuest.id,
      guestsById
    ),
    attendees: allGuests
      .slice()
      .sort((a, b) => a.displayName.localeCompare(b.displayName))
      .map((g) => toGuestPublicDTO(g, event.activeStageKey)),
    revealedTeams,
    teamRevealKey,
    revealedPairingRound,
    parkQuotes: buildParkQuotePublicDTOs(parkQuotes, guestsById),
    gamesLibrary: games.map((g) =>
      toGamePublicDTO(g, event.includeSpicyPrompts)
    ),
    activeGame: sanitizeActiveGameDTO({
      session: activeSession,
      game: activeGameRecord,
      includeSpicyPrompts: event.includeSpicyPrompts,
      guestsById,
      currentGuestId: currentGuest.id,
      teams: revealedTeams,
    }),
    polls: buildPollPublicDTOs(polls, pollOptions, pollVotes, currentGuest.id),
    leaderboard: buildLeaderboardDTO(
      revealedTeams,
      allGuests,
      gameScores,
      event.leaderboardVisible,
      event.activeStageKey
    ),
    awards: buildAwardPublicDTOs(
      awards,
      awardVotes,
      guestsById,
      currentGuest.id
    ),
    playlist: {
      approvedSongs,
      mySubmissions,
      remainingQuota: Math.max(0, event.maxSongsPerGuest - activeSubmittedCount),
    },
    missionProgress: (() => {
      const checkedInGuests = allGuests.filter((g) => Boolean(g.checkedInAt));
      return {
        completed: checkedInGuests.filter((g) => g.missionCompleted).length,
        total: checkedInGuests.length,
      };
    })(),
    syncedAt: new Date().toISOString(),
  };
}
