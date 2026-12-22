import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  generateGateCode,
  generateInviteCode,
  generatePin,
  hashPin,
  verifyPin,
} from "@/lib/auth/crypto";
import {
  assignUniquePoolDrafts,
  dealImpostors,
  dealMafiaRoles,
  findSmallestTeamId,
  generateBalancedTeams,
  generateSmartPairings,
  normalizeGuestName,
  normalizeSongKey,
  pickWhoDroppedTrack,
  pickWhoSaidItFact,
  shuffleArray,
} from "@/lib/randomiser";
import {
  advanceMafiaPhase,
  applyRoundReveal,
  AUTO_PILOT_REVEAL_PAUSE_SECONDS,
  buildNextPromptRoundState,
  buildNextRoundTimers,
  canAutoAdvanceRevealedRound,
  canForceRevealRound,
  computeTriviaAwards,
  finalizeTriviaRace,
  getCharadesCurrentPromptIndex,
  getEligibleVoters,
  getNextRoundReadyThreshold,
  getRevealPauseSeconds,
  getVoteDurationSeconds,
  handleCharadesAction,
  handleTriviaRaceAction,
  initCharadesState,
  initMafiaState,
  initTriviaRaceState,
  isAutoPilotVotingGame,
  resolveImpostorLastShotPhase,
  resolveImpostorVotePhase,
  shouldAutoRevealRound,
  submitMafiaAction,
  usesManualReadyNext,
} from "@/lib/game-autopilot";
import { parseSpotifyTrackId } from "@/lib/spotify";
import {
  buildAwardAdminDTOs,
  buildGameScoreAdminDTOs,
  buildLeaderboardDTO,
  buildPollAdminDTOs,
  buildSongAdminDTOs,
  buildInvitePreviewDTO,
  lookupInvitePreview,
  sanitizeGuestDashboard,
  sanitizePublicOverview,
  toGuestAdminDTO,
} from "@/lib/data/dto";
import {
  CURATED_GAMES_LIBRARY,
  CURATED_NICKNAMES,
  CURATED_SECRET_MISSIONS,
  DEFAULT_AWARDS_LIBRARY,
  isLegacySeededGame,
} from "@/lib/data/games-library";
import type {
  AwardActionInput,
  CreateGuestInput,
  CreateSurpriseInput,
  EventRepository,
  EventUpdatePatch,
  GameSessionActionInput,
  MissionActionInput,
  PairingActionInput,
  PollActionInput,
  SurpriseActionInput,
  TeamActionInput,
  UpdateGuestAdminInput,
} from "@/lib/data/repository";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type {
  ActivityLogRecord,
  AdminDashboardDTO,
  Announcement,
  AssignmentHistoryRecord,
  AwardRecord,
  AwardVoteRecord,
  EventConfig,
  EventStage,
  GamePrompt,
  GameRecord,
  GameRoundState,
  GameScoreRecord,
  GameSessionRecord,
  GuestAdminDTO,
  GuestDashboardDTO,
  GuestRecord,
  InvitePreviewDTO,
  PairingMemberRecord,
  PairingRoundDTO,
  PairingRoundRecord,
  PollOptionRecord,
  PollRecord,
  PollVoteRecord,
  PoolItem,
  PublicEventOverviewDTO,
  RsvpStatus,
  SongCategory,
  SongStatus,
  SongSubmissionRecord,
  SurpriseRecord,
  TeamMemberRecord,
  TeamRecord,
  TeamWithMembersDTO,
} from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapEvent(row: any): EventConfig {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    eventDate: row.event_date,
    venueName: row.venue_name,
    venueAddress: row.venue_address,
    venueMapsUrl: row.venue_maps_url,
    venueGateCode: row.venue_gate_code,
    parkSpotNote: row.park_spot_note ?? "",
    parkSpotMapUrl: row.park_spot_map_url ?? "",
    bringChecklist: Array.isArray(row.bring_checklist)
      ? row.bring_checklist.map((x: unknown) => String(x))
      : [],
    sharedAlbumUrl: row.shared_album_url ?? "",
    activeStageKey: row.active_stage_key,
    checkInOpen: Boolean(row.check_in_open),
    includeSpicyPrompts: row.include_spicy_prompts !== false,
    leaderboardVisible: row.leaderboard_visible !== false,
    awardsVotingOpen: Boolean(row.awards_voting_open),
    screenDownActive: Boolean(row.screen_down_active),
    screenDownTitle: row.screen_down_title ?? "",
    screenDownInstructions: row.screen_down_instructions ?? "",
    screenDownStartedAt: row.screen_down_started_at ?? null,
    playlistSubmissionsOpen: Boolean(row.playlist_submissions_open),
    maxSongsPerGuest: Number(row.max_songs_per_guest ?? 3),
    spotifyPlaylistUrl: row.spotify_playlist_url ?? "",
    dressCode:
      row.dress_code ?? "Earth tones or casual chic — grass & camera friendly",
    contributionBankName: row.contribution_bank_name ?? "",
    contributionAccountNumber: row.contribution_account_number ?? "",
    contributionAccountName: row.contribution_account_name ?? "",
    contributionAmountNote: row.contribution_amount_note ?? "",
    syncVersion: Number(row.sync_version ?? 1),
    createdAt: row.created_at,
  };
}

function mapStage(row: any): EventStage {
  return {
    id: row.id,
    eventId: row.event_id,
    stageKey: row.stage_key,
    title: row.title,
    subtitle: row.subtitle ?? "",
    instructions: row.instructions ?? "",
    scheduledTime: row.scheduled_time ?? "",
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapGuest(row: any): GuestRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    displayName: row.display_name,
    normalizedName: row.normalized_name,
    inviteCode: row.invite_code,
    pinHash: row.pin_hash,
    rsvpStatus: (row.rsvp_status === "going" || row.rsvp_status === "not_going"
      ? row.rsvp_status
      : "pending") as RsvpStatus,
    funFact: row.fun_fact ?? "",
    contributionStatus: row.contribution_status,
    contributionAmount: Number(row.contribution_amount ?? 0),
    contributionNote: row.contribution_note ?? "",
    checkedInAt: row.checked_in_at ?? null,
    nickname: row.nickname ?? "",
    nicknameDraft: row.nickname_draft ?? "",
    secretMission: row.secret_mission ?? "",
    secretMissionDraft: row.secret_mission_draft ?? "",
    missionLocked: Boolean(row.mission_locked),
    missionCompleted: Boolean(row.mission_completed),
    sessionVersion: Number(row.session_version ?? 1),
    createdAt: row.created_at,
  };
}

function mapAnnouncement(row: any): Announcement {
  return {
    id: row.id,
    eventId: row.event_id,
    title: row.title,
    body: row.body,
    isPinned: Boolean(row.is_pinned),
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

function mapTeam(row: any): TeamRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    name: row.name,
    color: row.color,
    isRevealed: Boolean(row.is_revealed),
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: row.created_at,
  };
}

function mapTeamMember(row: any): TeamMemberRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    teamId: row.team_id,
    guestId: row.guest_id,
    isLocked: Boolean(row.is_locked),
  };
}

function mapPairingRound(row: any): PairingRoundRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    roundNumber: Number(row.round_number),
    label: row.label,
    groupSize: Number(row.group_size),
    isRevealed: Boolean(row.is_revealed),
    createdAt: row.created_at,
  };
}

function mapPairingMember(row: any): PairingMemberRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    roundId: row.round_id,
    groupIndex: Number(row.group_index),
    guestId: row.guest_id,
    isLocked: Boolean(row.is_locked),
  };
}

function mapPoolItem(row: any): PoolItem {
  return {
    id: row.id,
    eventId: row.event_id,
    text: row.text,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  };
}

function mapSurprise(row: any): SurpriseRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    title: row.title,
    prompt: row.prompt,
    category: row.category,
    targetType: row.target_type,
    targetGuestIds: Array.isArray(row.target_guest_ids)
      ? row.target_guest_ids
      : [],
    status: row.status,
    scheduledFor: row.scheduled_for ?? null,
    triggeredAt: row.triggered_at ?? null,
    endedAt: row.ended_at ?? null,
    createdAt: row.created_at,
  };
}

function mapSong(row: any): SongSubmissionRecord {
  const spotifyUrl = row.spotify_url ?? "";
  return {
    id: row.id,
    eventId: row.event_id,
    guestId: row.guest_id,
    title: row.title,
    artist: row.artist,
    normalizedKey: row.normalized_key,
    spotifyUrl,
    spotifyTrackId:
      row.spotify_track_id || parseSpotifyTrackId(spotifyUrl) || "",
    artworkUrl: row.artwork_url ?? "",
    category: row.category,
    status: row.status,
    createdAt: row.created_at,
  };
}

function mapHistory(row: any): AssignmentHistoryRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    assignmentType: row.assignment_type,
    snapshot: row.snapshot,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

function mapActivityLog(row: any): ActivityLogRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    actorType: row.actor_type,
    actorName: row.actor_name,
    action: row.action,
    metadata: (row.metadata ?? {}) as Record<string, unknown>,
    createdAt: row.created_at,
  };
}

function mapGame(row: any): GameRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    slug: row.slug ?? "",
    name: row.name,
    category: row.category,
    engineType: row.engine_type ?? "offline",
    vibeTag: row.vibe_tag ?? "fun",
    description: row.description ?? "",
    format: row.format ?? "team",
    phoneInvolvement: row.phone_involvement ?? "low",
    participantCount: row.participant_count ?? "All guests",
    durationMinutes: Number(row.duration_minutes ?? 15),
    instructions: row.instructions ?? "",
    scoringRules: row.scoring_rules ?? "",
    requiredMaterials: row.required_materials ?? "",
    prompts: Array.isArray(row.prompts) ? (row.prompts as GamePrompt[]) : [],
    createdAt: row.created_at,
  };
}

function mapGameSession(row: any): GameSessionRecord {
  const rs = (row.round_state ?? {}) as Partial<GameRoundState>;
  return {
    id: row.id,
    eventId: row.event_id,
    gameId: row.game_id,
    status: row.status,
    winnerSummary: row.winner_summary ?? "",
    roundState: {
      roundNumber: rs.roundNumber ?? 1,
      promptIndex: Number(rs.promptIndex ?? 0),
      customPromptText: rs.customPromptText,
      customOptionA: rs.customOptionA,
      customOptionB: rs.customOptionB,
      spotlightGuestId: rs.spotlightGuestId,
      whoSaidItAuthorId: rs.whoSaidItAuthorId,
      whoSaidItQuote: rs.whoSaidItQuote,
      whoSaidItSource: rs.whoSaidItSource,
      speakerLieChoice: rs.speakerLieChoice,
      trackSongId: rs.trackSongId,
      trackTitle: rs.trackTitle,
      trackArtist: rs.trackArtist,
      trackSpotifyUrl: rs.trackSpotifyUrl,
      trackSpotifyTrackId: rs.trackSpotifyTrackId,
      trackArtworkUrl: rs.trackArtworkUrl,
      trackSubmitterId: rs.trackSubmitterId,
      correctChoice: rs.correctChoice,
      isRevealed: Boolean(rs.isRevealed),
      pointsAwarded: Boolean(rs.pointsAwarded),
      responses: (rs.responses ?? {}) as Record<string, string>,
      rolesByGuestId: rs.rolesByGuestId,
      impostorTopic: rs.impostorTopic,
      impostorCategoryHint: rs.impostorCategoryHint,
      impostorIds: Array.isArray(rs.impostorIds) ? rs.impostorIds : undefined,
      impostorPhase: rs.impostorPhase,
      impostorCaughtIds: Array.isArray(rs.impostorCaughtIds)
        ? rs.impostorCaughtIds
        : undefined,
      impostorLastShotVotes: rs.impostorLastShotVotes,
      mafia: rs.mafia,
      charades: rs.charades,
      trivia: rs.trivia,
      autoPilot: Boolean(rs.autoPilot),
      roundEndsAt: rs.roundEndsAt ?? null,
      autoAdvanceAt: rs.autoAdvanceAt ?? null,
      nextRoundReadyIds: Array.isArray(rs.nextRoundReadyIds)
        ? rs.nextRoundReadyIds
        : undefined,
      usedQuotes: Array.isArray(rs.usedQuotes) ? rs.usedQuotes : undefined,
      usedSongIds: Array.isArray(rs.usedSongIds) ? rs.usedSongIds : undefined,
      stateVersion:
        typeof rs.stateVersion === "number" ? rs.stateVersion : undefined,
    },
    startedAt: row.started_at ?? null,
    endedAt: row.ended_at ?? null,
  };
}

function mapGameScore(row: any): GameScoreRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    sessionId: row.session_id ?? null,
    teamId: row.team_id ?? null,
    guestId: row.guest_id ?? null,
    points: Number(row.points ?? 0),
    note: row.note ?? "",
    createdAt: row.created_at,
  };
}

function mapPoll(row: any): PollRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    question: row.question,
    status: row.status,
    hideResultsUntilClosed: row.hide_results_until_closed !== false,
    resultsRevealed: Boolean(row.results_revealed),
    createdAt: row.created_at,
  };
}

function mapPollOption(row: any): PollOptionRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    pollId: row.poll_id,
    label: row.label,
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapPollVote(row: any): PollVoteRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    pollId: row.poll_id,
    optionId: row.option_id,
    guestId: row.guest_id,
    createdAt: row.created_at,
  };
}

function mapAward(row: any): AwardRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    title: row.title,
    description: row.description ?? "",
    winnerGuestId: row.winner_guest_id ?? null,
    isRevealed: Boolean(row.is_revealed),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapAwardVote(row: any): AwardVoteRecord {
  return {
    id: row.id,
    eventId: row.event_id,
    awardId: row.award_id,
    voterGuestId: row.voter_guest_id,
    nomineeGuestId: row.nominee_guest_id,
    createdAt: row.created_at,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export class SupabaseRepository implements EventRepository {
  readonly mode = "supabase" as const;
  private cachedEventId: string | null = null;
  private rpcAvailable: boolean | null = null;
  private gamesCache: {
    eventId: string;
    data: GameRecord[];
    expiresAt: number;
  } | null = null;
  private stagesCache: {
    eventId: string;
    data: EventStage[];
    expiresAt: number;
  } | null = null;
  private readonly staticCacheTtlMs = 60_000;

  private get db(): SupabaseClient {
    return getSupabaseAdminClient();
  }

  private getCachedGames(eventId: string): GameRecord[] | null {
    if (
      this.gamesCache &&
      this.gamesCache.eventId === eventId &&
      Date.now() < this.gamesCache.expiresAt
    ) {
      return this.gamesCache.data;
    }
    return null;
  }

  private setCachedGames(eventId: string, data: GameRecord[]): void {
    this.gamesCache = {
      eventId,
      data,
      expiresAt: Date.now() + this.staticCacheTtlMs,
    };
  }

  private getCachedStages(eventId: string): EventStage[] | null {
    if (
      this.stagesCache &&
      this.stagesCache.eventId === eventId &&
      Date.now() < this.stagesCache.expiresAt
    ) {
      return this.stagesCache.data;
    }
    return null;
  }

  private setCachedStages(eventId: string, data: EventStage[]): void {
    this.stagesCache = {
      eventId,
      data,
      expiresAt: Date.now() + this.staticCacheTtlMs,
    };
  }

  private async getPrimaryEvent(): Promise<EventConfig> {
    const { data, error } = await this.db
      .from("events")
      .select("*")
      .order("created_at", { ascending: true })
      .limit(1)
      .single();
    if (error || !data) {
      throw new Error("No event found in Supabase. Run supabase-schema.sql first.");
    }
    const event = mapEvent(data);
    this.cachedEventId = event.id;
    return event;
  }

  private async getEventIdFast(): Promise<string> {
    if (this.cachedEventId) return this.cachedEventId;
    const ev = await this.getPrimaryEvent();
    return ev.id;
  }

  private async logActivity(
    eventId: string,
    actorType: "admin" | "guest" | "system",
    actorName: string,
    action: string,
    metadata: Record<string, unknown> = {}
  ): Promise<void> {
    await this.db.from("activity_logs").insert({
      event_id: eventId,
      actor_type: actorType,
      actor_name: actorName,
      action,
      metadata,
    });
  }

  private async bumpSyncVersion(eventId: string): Promise<void> {
    const next = (Math.floor(Date.now() / 100) % 1_900_000_000) + 1000;
    await this.db
      .from("events")
      .update({ sync_version: next })
      .eq("id", eventId);
  }

  private async loadTeamsForEvent(
    eventId: string,
    guests: GuestRecord[]
  ): Promise<TeamWithMembersDTO[]> {
    const [teamsRes, tmRes] = await Promise.all([
      this.db.from("teams").select("*").eq("event_id", eventId),
      this.db.from("team_members").select("*").eq("event_id", eventId),
    ]);
    const teamsRaw = (teamsRes.data ?? []).map(mapTeam);
    const teamMembersRaw = (tmRes.data ?? []).map(mapTeamMember);
    const guestsById = new Map(guests.map((g) => [g.id, g]));
    return [...teamsRaw]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((team) => ({
        id: team.id,
        name: team.name,
        color: team.color,
        isRevealed: team.isRevealed,
        sortOrder: team.sortOrder,
        members: teamMembersRaw
          .filter((m) => m.teamId === team.id)
          .map((m) => {
            const g = guestsById.get(m.guestId);
            return {
              guestId: m.guestId,
              displayName: g?.displayName ?? "Guest",
              nickname: g?.nickname ?? "",
              isLocked: m.isLocked,
            };
          }),
      }));
  }

  private assembleTeamsAndPairings(
    guests: GuestRecord[],
    teamsRaw: TeamRecord[],
    teamMembersRaw: TeamMemberRecord[],
    roundsRaw: PairingRoundRecord[],
    pairingMembersRaw: PairingMemberRecord[]
  ) {
    const guestsById = new Map(guests.map((g) => [g.id, g]));
    const teams: TeamWithMembersDTO[] = [...teamsRaw]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((team) => ({
        id: team.id,
        name: team.name,
        color: team.color,
        isRevealed: team.isRevealed,
        sortOrder: team.sortOrder,
        members: teamMembersRaw
          .filter((m) => m.teamId === team.id)
          .map((m) => {
            const g = guestsById.get(m.guestId);
            return {
              guestId: m.guestId,
              displayName: g?.displayName ?? "Guest",
              nickname: g?.nickname ?? "",
              isLocked: m.isLocked,
            };
          }),
      }));

    const pairingRounds: PairingRoundDTO[] = [...roundsRaw]
      .sort((a, b) => b.roundNumber - a.roundNumber)
      .map((round) => {
        const members = pairingMembersRaw.filter((m) => m.roundId === round.id);
        const groupMap = new Map<
          number,
          Array<{
            guestId: string;
            displayName: string;
            nickname: string;
            isLocked: boolean;
          }>
        >();
        for (const m of members) {
          const g = guestsById.get(m.guestId);
          const list = groupMap.get(m.groupIndex) ?? [];
          list.push({
            guestId: m.guestId,
            displayName: g?.displayName ?? "Guest",
            nickname: g?.nickname ?? "",
            isLocked: m.isLocked,
          });
          groupMap.set(m.groupIndex, list);
        }
        return {
          id: round.id,
          roundNumber: round.roundNumber,
          label: round.label,
          groupSize: round.groupSize,
          isRevealed: round.isRevealed,
          createdAt: round.createdAt,
          groups: [...groupMap.entries()]
            .sort((a, b) => a[0] - b[0])
            .map(([groupIndex, gMembers]) => ({
              groupIndex,
              members: gMembers,
            })),
        };
      });

    return { teams, pairingRounds };
  }

  private async loadGuestBundle() {
    // Fast path: 1 single Postgres RPC instead of ~19 PostgREST HTTP requests
    if (this.rpcAvailable !== false) {
      const { data: rpcData, error: rpcError } = await this.db.rpc(
        "get_guest_bundle",
        { p_event_id: this.cachedEventId }
      );
      if (!rpcError && rpcData && typeof rpcData === "object" && "event" in rpcData) {
        this.rpcAvailable = true;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const raw = rpcData as Record<string, any>;
        const event = mapEvent(raw.event);
        this.cachedEventId = event.id;

        const stages = Array.isArray(raw.stages) ? raw.stages.map(mapStage) : [];
        const guests = Array.isArray(raw.guests) ? raw.guests.map(mapGuest) : [];
        const announcements = Array.isArray(raw.announcements)
          ? raw.announcements.map(mapAnnouncement)
          : [];
        const teamsRaw = Array.isArray(raw.teams) ? raw.teams.map(mapTeam) : [];
        const teamMembersRaw = Array.isArray(raw.team_members)
          ? raw.team_members.map(mapTeamMember)
          : [];
        const roundsRaw = Array.isArray(raw.pairing_rounds)
          ? raw.pairing_rounds.map(mapPairingRound)
          : [];
        const pairingMembersRaw = Array.isArray(raw.pairing_members)
          ? raw.pairing_members.map(mapPairingMember)
          : [];
        const surprises = Array.isArray(raw.surprises)
          ? raw.surprises.map(mapSurprise)
          : [];
        const songs = Array.isArray(raw.songs) ? raw.songs.map(mapSong) : [];
        const games = Array.isArray(raw.games) ? raw.games.map(mapGame) : [];
        const gameSessions = Array.isArray(raw.game_sessions)
          ? raw.game_sessions.map(mapGameSession)
          : [];
        const gameScores = Array.isArray(raw.game_scores)
          ? raw.game_scores.map(mapGameScore)
          : [];
        const polls = Array.isArray(raw.polls) ? raw.polls.map(mapPoll) : [];
        const pollOptions = Array.isArray(raw.poll_options)
          ? raw.poll_options.map(mapPollOption)
          : [];
        const pollVotes = Array.isArray(raw.votes)
          ? raw.votes.map(mapPollVote)
          : [];
        const awards = Array.isArray(raw.awards) ? raw.awards.map(mapAward) : [];
        const awardVotes = Array.isArray(raw.award_votes)
          ? raw.award_votes.map(mapAwardVote)
          : [];

        this.setCachedGames(event.id, games);
        this.setCachedStages(event.id, stages);
        const { teams, pairingRounds } = this.assembleTeamsAndPairings(
          guests,
          teamsRaw,
          teamMembersRaw,
          roundsRaw,
          pairingMembersRaw
        );

        return {
          event,
          stages,
          guests,
          announcements,
          teams,
          pairingRounds,
          surprises,
          songs,
          games,
          gameSessions,
          gameScores,
          polls,
          pollOptions,
          pollVotes,
          awards,
          awardVotes,
        };
      }
      if (
        rpcError &&
        (rpcError.code === "42883" ||
          rpcError.code === "PGRST202" ||
          rpcError.message?.includes("get_guest_bundle"))
      ) {
        this.rpcAvailable = false;
      }
    }

    // Fallback when RPC isn't applied in Supabase yet: lean parallel queries + TTL cache
    const knownEventId = this.cachedEventId;
    const preEvent = knownEventId ? null : await this.getPrimaryEvent();
    const eventId = knownEventId ?? preEvent!.id;
    const cachedStages = this.getCachedStages(eventId);
    const cachedGames = this.getCachedGames(eventId);
    const [
      eventRes,
      stagesRes,
      guestsRes,
      annRes,
      teamsRes,
      tmRes,
      roundsRes,
      pmRes,
      surpRes,
      songsRes,
      gamesRes,
      sessionsRes,
      scoresRes,
      pollsRes,
      pollOptsRes,
      pollVotesRes,
      awardsRes,
      awardVotesRes,
    ] = await Promise.all([
      knownEventId
        ? this.db.from("events").select("*").eq("id", eventId).single()
        : Promise.resolve({ data: null, error: null }),
      cachedStages
        ? Promise.resolve({ data: null })
        : this.db.from("event_stages").select("*").eq("event_id", eventId),
      this.db.from("event_guests").select("*").eq("event_id", eventId),
      this.db.from("announcements").select("*").eq("event_id", eventId),
      this.db.from("teams").select("*").eq("event_id", eventId),
      this.db.from("team_members").select("*").eq("event_id", eventId),
      this.db.from("pairing_rounds").select("*").eq("event_id", eventId),
      this.db.from("pairing_members").select("*").eq("event_id", eventId),
      this.db.from("surprises").select("*").eq("event_id", eventId),
      this.db.from("song_submissions").select("*").eq("event_id", eventId),
      cachedGames
        ? Promise.resolve({ data: null })
        : this.db.from("games").select("*").eq("event_id", eventId),
      this.db
        .from("game_sessions")
        .select("*")
        .eq("event_id", eventId)
        .eq("status", "active"),
      this.db.from("game_scores").select("*").eq("event_id", eventId),
      this.db.from("polls").select("*").eq("event_id", eventId),
      this.db.from("poll_options").select("*").eq("event_id", eventId),
      this.db.from("votes").select("*").eq("event_id", eventId),
      this.db.from("awards").select("*").eq("event_id", eventId),
      this.db.from("award_votes").select("*").eq("event_id", eventId),
    ]);
    const event = eventRes.data
      ? mapEvent(eventRes.data)
      : preEvent ?? (await this.getPrimaryEvent());
    this.cachedEventId = event.id;

    const stages = cachedStages ?? (stagesRes.data ?? []).map(mapStage);
    if (!cachedStages) this.setCachedStages(event.id, stages);
    const games = cachedGames ?? (gamesRes.data ?? []).map(mapGame);
    if (!cachedGames) this.setCachedGames(event.id, games);

    const guests = (guestsRes.data ?? []).map(mapGuest);
    const announcements = (annRes.data ?? []).map(mapAnnouncement);
    const teamsRaw = (teamsRes.data ?? []).map(mapTeam);
    const teamMembersRaw = (tmRes.data ?? []).map(mapTeamMember);
    const roundsRaw = (roundsRes.data ?? []).map(mapPairingRound);
    const pairingMembersRaw = (pmRes.data ?? []).map(mapPairingMember);
    const surprises = (surpRes.data ?? []).map(mapSurprise);
    const songs = (songsRes.data ?? []).map(mapSong);
    const gameSessions = (sessionsRes.data ?? []).map(mapGameSession);
    const gameScores = (scoresRes.data ?? []).map(mapGameScore);
    const polls = (pollsRes.data ?? []).map(mapPoll);
    const pollOptions = (pollOptsRes.data ?? []).map(mapPollOption);
    const pollVotes = (pollVotesRes.data ?? []).map(mapPollVote);
    const awards = (awardsRes.data ?? []).map(mapAward);
    const awardVotes = (awardVotesRes.data ?? []).map(mapAwardVote);

    const { teams, pairingRounds } = this.assembleTeamsAndPairings(
      guests,
      teamsRaw,
      teamMembersRaw,
      roundsRaw,
      pairingMembersRaw
    );

    return {
      event,
      stages,
      guests,
      announcements,
      teams,
      pairingRounds,
      surprises,
      songs,
      games,
      gameSessions,
      gameScores,
      polls,
      pollOptions,
      pollVotes,
      awards,
      awardVotes,
    };
  }

  private async loadFullBundle() {
    const event = await this.getPrimaryEvent();
    const [
      stagesRes,
      guestsRes,
      annRes,
      teamsRes,
      tmRes,
      roundsRes,
      pmRes,
      histRes,
      mpRes,
      npRes,
      surpRes,
      songsRes,
      gamesRes,
      sessionsRes,
      scoresRes,
      pollsRes,
      pollOptsRes,
      pollVotesRes,
      awardsRes,
      awardVotesRes,
      logsRes,
    ] = await Promise.all([
      this.db.from("event_stages").select("*").eq("event_id", event.id),
      this.db.from("event_guests").select("*").eq("event_id", event.id),
      this.db.from("announcements").select("*").eq("event_id", event.id),
      this.db.from("teams").select("*").eq("event_id", event.id),
      this.db.from("team_members").select("*").eq("event_id", event.id),
      this.db.from("pairing_rounds").select("*").eq("event_id", event.id),
      this.db.from("pairing_members").select("*").eq("event_id", event.id),
      this.db
        .from("assignment_history")
        .select("*")
        .eq("event_id", event.id)
        .order("created_at", { ascending: false })
        .limit(30),
      this.db.from("mission_pool").select("*").eq("event_id", event.id),
      this.db.from("nickname_pool").select("*").eq("event_id", event.id),
      this.db.from("surprises").select("*").eq("event_id", event.id),
      this.db.from("song_submissions").select("*").eq("event_id", event.id),
      this.db.from("games").select("*").eq("event_id", event.id),
      this.db.from("game_sessions").select("*").eq("event_id", event.id),
      this.db.from("game_scores").select("*").eq("event_id", event.id),
      this.db.from("polls").select("*").eq("event_id", event.id),
      this.db.from("poll_options").select("*").eq("event_id", event.id),
      this.db.from("votes").select("*").eq("event_id", event.id),
      this.db.from("awards").select("*").eq("event_id", event.id),
      this.db.from("award_votes").select("*").eq("event_id", event.id),
      this.db
        .from("activity_logs")
        .select("*")
        .eq("event_id", event.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    // Auto-seed default 10-game library & 7 awards if empty in live Supabase
    let games = (gamesRes.data ?? []).map(mapGame);
    if (games.length === 0) {
      const { data: seededGames } = await this.db
        .from("games")
        .insert(
          CURATED_GAMES_LIBRARY.map((g) => ({
            event_id: event.id,
            slug: g.slug,
            name: g.name,
            category: g.category,
            engine_type: g.engineType,
            vibe_tag: g.vibeTag,
            description: g.description,
            format: g.format,
            phone_involvement: g.phoneInvolvement,
            participant_count: g.participantCount,
            duration_minutes: g.durationMinutes,
            instructions: g.instructions,
            scoring_rules: g.scoringRules,
            required_materials: g.requiredMaterials,
            prompts: g.prompts,
          }))
        )
        .select("*");
      games = (seededGames ?? []).map(mapGame);
    } else {
      const curatedBySlug = new Map(
        CURATED_GAMES_LIBRARY.map((g) => [g.slug, g])
      );
      const legacyUpgrades = games
        .map((existing) => {
          const updated = curatedBySlug.get(existing.slug);
          return updated && isLegacySeededGame(existing)
            ? { existing, updated }
            : null;
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      if (legacyUpgrades.length > 0) {
        await Promise.all(
          legacyUpgrades.map(({ existing, updated }) =>
            this.db
              .from("games")
              .update({
                name: updated.name,
                category: updated.category,
                engine_type: updated.engineType,
                vibe_tag: updated.vibeTag,
                description: updated.description,
                format: updated.format,
                phone_involvement: updated.phoneInvolvement,
                participant_count: updated.participantCount,
                duration_minutes: updated.durationMinutes,
                instructions: updated.instructions,
                scoring_rules: updated.scoringRules,
                required_materials: updated.requiredMaterials,
                prompts: updated.prompts,
              })
              .eq("id", existing.id)
          )
        );
        const upgradedById = new Map(
          legacyUpgrades.map(({ existing, updated }) => [
            existing.id,
            {
              ...updated,
              id: existing.id,
              eventId: existing.eventId,
              createdAt: existing.createdAt,
            },
          ])
        );
        games = games.map((g) => upgradedById.get(g.id) ?? g);
      }

      const existingSlugs = new Set(games.map((g) => g.slug));
      const missingGames = CURATED_GAMES_LIBRARY.filter(
        (g) => !existingSlugs.has(g.slug)
      );
      if (missingGames.length > 0) {
        const { data: addedGames } = await this.db
          .from("games")
          .insert(
            missingGames.map((g) => ({
              event_id: event.id,
              slug: g.slug,
              name: g.name,
              category: g.category,
              engine_type: g.engineType,
              vibe_tag: g.vibeTag,
              description: g.description,
              format: g.format,
              phone_involvement: g.phoneInvolvement,
              participant_count: g.participantCount,
              duration_minutes: g.durationMinutes,
              instructions: g.instructions,
              scoring_rules: g.scoringRules,
              required_materials: g.requiredMaterials,
              prompts: g.prompts,
            }))
          )
          .select("*");
        games = [...games, ...(addedGames ?? []).map(mapGame)];
      }
    }

    let awards = (awardsRes.data ?? []).map(mapAward);
    if (awards.length === 0) {
      const { data: seededAwards } = await this.db
        .from("awards")
        .insert(
          DEFAULT_AWARDS_LIBRARY.map((a) => ({
            event_id: event.id,
            title: a.title,
            description: a.description,
            sort_order: a.sortOrder,
          }))
        )
        .select("*");
      awards = (seededAwards ?? []).map(mapAward);
    }

    const stages = (stagesRes.data ?? []).map(mapStage);
    const guests = (guestsRes.data ?? []).map(mapGuest);
    const announcements = (annRes.data ?? []).map(mapAnnouncement);
    const teamsRaw = (teamsRes.data ?? []).map(mapTeam);
    const teamMembersRaw = (tmRes.data ?? []).map(mapTeamMember);
    const roundsRaw = (roundsRes.data ?? []).map(mapPairingRound);
    const pairingMembersRaw = (pmRes.data ?? []).map(mapPairingMember);
    const assignmentHistory = (histRes.data ?? []).map(mapHistory);
    let missionPool = (mpRes.data ?? []).map(mapPoolItem);
    if (missionPool.length === 0) {
      const { data: seededMissions } = await this.db
        .from("mission_pool")
        .insert(
          CURATED_SECRET_MISSIONS.map((text) => ({
            event_id: event.id,
            text,
            is_active: true,
          }))
        )
        .select("*");
      missionPool = (seededMissions ?? []).map(mapPoolItem);
    }

    let nicknamePool = (npRes.data ?? []).map(mapPoolItem);
    if (nicknamePool.length === 0) {
      const { data: seededNicknames } = await this.db
        .from("nickname_pool")
        .insert(
          CURATED_NICKNAMES.map((text) => ({
            event_id: event.id,
            text,
            is_active: true,
          }))
        )
        .select("*");
      nicknamePool = (seededNicknames ?? []).map(mapPoolItem);
    }
    const surprises = (surpRes.data ?? []).map(mapSurprise);
    const songs = (songsRes.data ?? []).map(mapSong);
    const gameSessions = (sessionsRes.data ?? []).map(mapGameSession);
    const gameScores = (scoresRes.data ?? []).map(mapGameScore);
    const polls = (pollsRes.data ?? []).map(mapPoll);
    const pollOptions = (pollOptsRes.data ?? []).map(mapPollOption);
    const pollVotes = (pollVotesRes.data ?? []).map(mapPollVote);
    const awardVotes = (awardVotesRes.data ?? []).map(mapAwardVote);
    const activityLogs = (logsRes.data ?? []).map(mapActivityLog);

    const guestsById = new Map(guests.map((g) => [g.id, g]));

    const teams: TeamWithMembersDTO[] = [...teamsRaw]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((team) => ({
        id: team.id,
        name: team.name,
        color: team.color,
        isRevealed: team.isRevealed,
        sortOrder: team.sortOrder,
        members: teamMembersRaw
          .filter((m) => m.teamId === team.id)
          .map((m) => {
            const g = guestsById.get(m.guestId);
            return {
              guestId: m.guestId,
              displayName: g?.displayName ?? "Guest",
              nickname: g?.nickname ?? "",
              isLocked: m.isLocked,
            };
          }),
      }));

    const pairingRounds: PairingRoundDTO[] = [...roundsRaw]
      .sort((a, b) => b.roundNumber - a.roundNumber)
      .map((round) => {
        const members = pairingMembersRaw.filter((m) => m.roundId === round.id);
        const groupMap = new Map<
          number,
          Array<{
            guestId: string;
            displayName: string;
            nickname: string;
            isLocked: boolean;
          }>
        >();
        for (const m of members) {
          const g = guestsById.get(m.guestId);
          const list = groupMap.get(m.groupIndex) ?? [];
          list.push({
            guestId: m.guestId,
            displayName: g?.displayName ?? "Guest",
            nickname: g?.nickname ?? "",
            isLocked: m.isLocked,
          });
          groupMap.set(m.groupIndex, list);
        }
        return {
          id: round.id,
          roundNumber: round.roundNumber,
          label: round.label,
          groupSize: round.groupSize,
          isRevealed: round.isRevealed,
          createdAt: round.createdAt,
          groups: [...groupMap.entries()]
            .sort((a, b) => a[0] - b[0])
            .map(([groupIndex, gMembers]) => ({
              groupIndex,
              members: gMembers,
            })),
        };
      });

    return {
      event,
      stages,
      guests,
      announcements,
      teams,
      teamMembersRaw,
      pairingRounds,
      pairingMembersRaw,
      assignmentHistory,
      missionPool,
      nicknamePool,
      surprises,
      songs,
      games,
      gameSessions,
      gameScores,
      polls,
      pollOptions,
      pollVotes,
      awards,
      awardVotes,
      activityLogs,
    };
  }

  async getPublicOverview(): Promise<PublicEventOverviewDTO> {
    const event = await this.getPrimaryEvent();
    const [stagesRes, guestsRes] = await Promise.all([
      this.db.from("event_stages").select("*").eq("event_id", event.id),
      this.db.from("event_guests").select("*").eq("event_id", event.id),
    ]);
    return sanitizePublicOverview(
      "supabase",
      event,
      (stagesRes.data ?? []).map(mapStage),
      (guestsRes.data ?? []).map(mapGuest)
    );
  }

  async getInvitePreview(inviteCode: string): Promise<InvitePreviewDTO | null> {
    if (!inviteCode.trim()) return null;
    const event = await this.getPrimaryEvent();
    const { data: rows } = await this.db
      .from("event_guests")
      .select("id, display_name, invite_code, rsvp_status, created_at")
      .eq("event_id", event.id);

    const list = (rows ?? []).map((row) => ({
      id: String(row.id),
      displayName: String(row.display_name ?? ""),
      inviteCode: String(row.invite_code ?? ""),
      rsvpStatus: (row.rsvp_status as RsvpStatus) ?? "pending",
      createdAt: String(row.created_at ?? ""),
    }));

    return lookupInvitePreview(event, list, inviteCode);
  }

  async getInvitePreviewByGuestId(
    guestId: string
  ): Promise<InvitePreviewDTO | null> {
    const event = await this.getPrimaryEvent();
    const { data: rows, error } = await this.db
      .from("event_guests")
      .select("id, display_name, rsvp_status, created_at")
      .eq("event_id", event.id);
    if (error) {
      throw new Error(`Failed to load invite preview guests: ${error.message}`);
    }
    const list = (rows ?? []).map((row) => ({
      id: String(row.id),
      displayName: String(row.display_name ?? ""),
      inviteCode: "",
      rsvpStatus: (row.rsvp_status as RsvpStatus) ?? "pending",
      createdAt: String(row.created_at ?? ""),
    }));
    const matched = list.find((guest) => guest.id === guestId);
    return matched ? buildInvitePreviewDTO(event, matched, list) : null;
  }

  async verifyVenueGate(
    gateCode: string
  ): Promise<
    | {
        ok: true;
        uncheckedGuests: Array<{ id: string; displayName: string }>;
      }
    | { ok: false; error: string; status: number }
  > {
    const event = await this.getPrimaryEvent();
    if (
      gateCode.trim().toUpperCase() !==
      event.venueGateCode.trim().toUpperCase()
    ) {
      return {
        ok: false,
        error:
          "Invalid venue gate QR code. Scan the physical QR code at Ndubuisi Kanu Park.",
        status: 403,
      };
    }
    if (!event.checkInOpen && event.activeStageKey === "before_arrival") {
      return {
        ok: false,
        error: "Park check-in has not been opened by the organiser yet.",
        status: 403,
      };
    }

    const { data: rows, error } = await this.db
      .from("event_guests")
      .select("id, display_name")
      .eq("event_id", event.id)
      .is("checked_in_at", null)
      .order("display_name", { ascending: true });
    if (error) {
      throw new Error(`Failed to load unchecked guests: ${error.message}`);
    }
    return {
      ok: true,
      uncheckedGuests: (rows ?? []).map((row) => ({
        id: String(row.id),
        displayName: String(row.display_name ?? ""),
      })),
    };
  }

  async authenticateGuestByInviteCode(
    inviteCode: string
  ): Promise<{ guest: GuestRecord; event: EventConfig } | null> {
    const event = await this.getPrimaryEvent();
    const clean = inviteCode.trim().toUpperCase();
    if (!/^[A-Z0-9-]+$/.test(clean)) return null;
    const { data } = await this.db
      .from("event_guests")
      .select("*")
      .eq("event_id", event.id)
      .eq("invite_code", clean)
      .maybeSingle();
    if (!data) return null;
    return { guest: mapGuest(data), event };
  }

  async authenticateGuestByPin(
    guestId: string,
    pinCode: string
  ): Promise<{ guest: GuestRecord; event: EventConfig } | null> {
    const event = await this.getPrimaryEvent();
    const { data } = await this.db
      .from("event_guests")
      .select("*")
      .eq("event_id", event.id)
      .eq("id", guestId)
      .maybeSingle();
    if (!data) return null;
    const guest = mapGuest(data);
    if (!verifyPin(pinCode.trim(), guest.pinHash)) return null;
    return { guest, event };
  }

  async getGuestById(guestId: string): Promise<GuestRecord | null> {
    const { data } = await this.db
      .from("event_guests")
      .select("*")
      .eq("id", guestId)
      .maybeSingle();
    return data ? mapGuest(data) : null;
  }

  async getGuestDashboard(guestId: string): Promise<GuestDashboardDTO | null> {
    const bundle = await this.loadGuestBundle();
    const guest = bundle.guests.find((g) => g.id === guestId);
    if (!guest) return null;

    return sanitizeGuestDashboard({
      mode: "supabase",
      event: bundle.event,
      stages: bundle.stages,
      currentGuest: guest,
      allGuests: bundle.guests,
      announcements: bundle.announcements,
      teams: bundle.teams,
      pairingRounds: bundle.pairingRounds,
      surprises: bundle.surprises,
      songs: bundle.songs,
      games: bundle.games,
      gameSessions: bundle.gameSessions,
      gameScores: bundle.gameScores,
      polls: bundle.polls,
      pollOptions: bundle.pollOptions,
      pollVotes: bundle.pollVotes,
      awards: bundle.awards,
      awardVotes: bundle.awardVotes,
    });
  }

  async getGuestDashboardForSession(params: {
    guestId: string;
    sessionVersion: number;
    ifNoneMatchSyncVersion?: number;
    isBackgroundPoll?: boolean;
  }): Promise<
    | { status: "ok"; dashboard: GuestDashboardDTO; syncVersion: number }
    | { status: "not_modified"; syncVersion: number }
    | { status: "unauthorized" }
  > {
    if (
      params.isBackgroundPoll &&
      params.ifNoneMatchSyncVersion !== undefined &&
      this.cachedEventId
    ) {
      const [eventRes, guestRes] = await Promise.all([
        this.db
          .from("events")
          .select("sync_version")
          .eq("id", this.cachedEventId)
          .maybeSingle(),
        this.db
          .from("event_guests")
          .select("session_version")
          .eq("id", params.guestId)
          .maybeSingle(),
      ]);
      if (
        !guestRes.data ||
        Number(guestRes.data.session_version ?? 1) !== params.sessionVersion
      ) {
        return { status: "unauthorized" };
      }
      if (eventRes.data) {
        const currentVersion = Number(eventRes.data.sync_version ?? 1);
        if (currentVersion === params.ifNoneMatchSyncVersion) {
          return { status: "not_modified", syncVersion: currentVersion };
        }
      }
    }

    const bundle = await this.loadGuestBundle();
    const guest = bundle.guests.find((g) => g.id === params.guestId);
    if (!guest || guest.sessionVersion !== params.sessionVersion) {
      return { status: "unauthorized" };
    }
    const dashboard = sanitizeGuestDashboard({
      mode: "supabase",
      event: bundle.event,
      stages: bundle.stages,
      currentGuest: guest,
      allGuests: bundle.guests,
      announcements: bundle.announcements,
      teams: bundle.teams,
      pairingRounds: bundle.pairingRounds,
      surprises: bundle.surprises,
      songs: bundle.songs,
      games: bundle.games,
      gameSessions: bundle.gameSessions,
      gameScores: bundle.gameScores,
      polls: bundle.polls,
      pollOptions: bundle.pollOptions,
      pollVotes: bundle.pollVotes,
      awards: bundle.awards,
      awardVotes: bundle.awardVotes,
    });
    return {
      status: "ok",
      dashboard,
      syncVersion: bundle.event.syncVersion ?? 1,
    };
  }

  async updateGuestRsvp(
    guestId: string,
    rsvpStatus: RsvpStatus,
    funFact?: string
  ): Promise<void> {
    const guest = await this.getGuestById(guestId);
    if (!guest) throw new Error("Guest not found");
    const updatePayload: Record<string, unknown> = {
      rsvp_status: rsvpStatus,
    };
    if (funFact !== undefined) {
      updatePayload.fun_fact = funFact.trim().slice(0, 280);
    }
    await this.db
      .from("event_guests")
      .update(updatePayload)
      .eq("id", guestId);
    await this.bumpSyncVersion(guest.eventId);
    void this.logActivity(guest.eventId, "guest", guest.displayName, "rsvp_updated", {
      rsvpStatus,
    }).catch(() => {});
  }

  async checkinGuestAtVenue(
    guestId: string,
    gateCode: string
  ): Promise<
    { ok: true; guest: GuestRecord } | { ok: false; error: string; status: number }
  > {
    const event = await this.getPrimaryEvent();
    const guest = await this.getGuestById(guestId);
    if (!guest) {
      return { ok: false, error: "Guest record not found.", status: 404 };
    }
    if (
      gateCode.trim().toUpperCase() !== event.venueGateCode.trim().toUpperCase()
    ) {
      return {
        ok: false,
        error:
          "Invalid venue gate QR code. Scan the physical QR code at Ndubuisi Kanu Park.",
        status: 403,
      };
    }
    if (!event.checkInOpen && event.activeStageKey === "before_arrival") {
      return {
        ok: false,
        error: "Park check-in has not been opened by the organiser yet.",
        status: 403,
      };
    }

    if (!guest.checkedInAt) {
      const [allGuestsRes, mpRes, npRes] = await Promise.all([
        this.db.from("event_guests").select("*").eq("event_id", event.id),
        this.db
          .from("mission_pool")
          .select("*")
          .eq("event_id", event.id)
          .eq("is_active", true),
        this.db
          .from("nickname_pool")
          .select("*")
          .eq("event_id", event.id)
          .eq("is_active", true),
      ]);
      const allGuests = (allGuestsRes.data ?? []).map(mapGuest);
      const usedNicks = new Set(allGuests.map((g) => g.nickname).filter(Boolean));
      const usedMissions = new Set(
        allGuests.map((g) => g.secretMission).filter(Boolean)
      );

      const nickname =
        guest.nickname ||
        guest.nicknameDraft ||
        (npRes.data ?? []).find((p) => !usedNicks.has(p.text))?.text ||
        CURATED_NICKNAMES.find((n) => !usedNicks.has(n)) ||
        "Flux Baby VIP";
      const secretMission =
        guest.secretMission ||
        guest.secretMissionDraft ||
        (mpRes.data ?? []).find((p) => !usedMissions.has(p.text))?.text ||
        CURATED_SECRET_MISSIONS.find((m) => !usedMissions.has(m)) ||
        "Introduce yourself to someone new today.";

      const checkedInAt = new Date().toISOString();
      const nextRsvp =
        guest.rsvpStatus === "pending"
          ? "going"
          : guest.rsvpStatus;

      const { data: updated } = await this.db
        .from("event_guests")
        .update({
          checked_in_at: checkedInAt,
          rsvp_status: nextRsvp,
          nickname,
          nickname_draft: nickname,
          secret_mission: secretMission,
          secret_mission_draft: secretMission,
        })
        .eq("id", guestId)
        .select("*")
        .single();

      await this.bumpSyncVersion(event.id);
      void this.logActivity(
        event.id,
        "guest",
        guest.displayName,
        "checked_in_at_park"
      ).catch(() => {});

      // Auto-drop latecomers cleanly into the smallest revealed team
      const [teamsRes, membersRes] = await Promise.all([
        this.db.from("teams").select("*").eq("event_id", event.id),
        this.db.from("team_members").select("*").eq("event_id", event.id),
      ]);
      const allTeams = (teamsRes.data ?? []).map(mapTeam);
      const revealedTeamsOnly = allTeams.filter((t) => t.isRevealed);
      const allMembers = (membersRes.data ?? []).map(mapTeamMember);
      const alreadyInTeam = allMembers.some((m) => m.guestId === guestId);
      if (revealedTeamsOnly.length > 0 && !alreadyInTeam) {
        const smallestTeamId = findSmallestTeamId(revealedTeamsOnly, allMembers);
        if (smallestTeamId) {
          await this.db.from("team_members").insert({
            event_id: event.id,
            team_id: smallestTeamId,
            guest_id: guestId,
            is_locked: false,
          });
          await this.bumpSyncVersion(event.id);
          const teamName =
            revealedTeamsOnly.find((t) => t.id === smallestTeamId)?.name ??
            "Team";
          void this.logActivity(
            event.id,
            "system",
            "Auto-Pilot",
            "latecomer_auto_dropped_in_team",
            { guest: guest.displayName, team: teamName }
          ).catch(() => {});
        }
      }

      return { ok: true, guest: updated ? mapGuest(updated) : guest };
    }

    return { ok: true, guest };
  }

  async toggleGuestMission(guestId: string): Promise<boolean> {
    const guest = await this.getGuestById(guestId);
    if (!guest || !guest.checkedInAt) {
      throw new Error("Check in at the park first.");
    }
    const next = !guest.missionCompleted;
    await this.db
      .from("event_guests")
      .update({ mission_completed: next })
      .eq("id", guestId);
    await this.bumpSyncVersion(guest.eventId);
    void this.logActivity(guest.eventId, "guest", guest.displayName, "mission_toggled", {
      completed: next,
    }).catch(() => {});
    return next;
  }

  async submitSong(
    guestId: string,
    input: {
      title: string;
      artist: string;
      spotifyUrl: string;
      spotifyTrackId?: string;
      artworkUrl?: string;
      category: SongCategory;
    }
  ): Promise<{ ok: true; id: string } | { ok: false; error: string; status: number }> {
    const event = await this.getPrimaryEvent();
    const guest = await this.getGuestById(guestId);
    if (!guest) return { ok: false, error: "Guest not found.", status: 404 };
    if (!event.playlistSubmissionsOpen) {
      return {
        ok: false,
        error: "Playlist submissions are currently closed.",
        status: 403,
      };
    }

    const { data: mySongs } = await this.db
      .from("song_submissions")
      .select("id, status")
      .eq("event_id", event.id)
      .eq("guest_id", guestId)
      .neq("status", "rejected");

    if ((mySongs ?? []).length >= event.maxSongsPerGuest) {
      return {
        ok: false,
        error: `Song limit reached (${event.maxSongsPerGuest} secret drops per guest).`,
        status: 400,
      };
    }

    const normalizedKey = normalizeSongKey(input.artist, input.title);
    const derivedTrackId =
      input.spotifyTrackId?.trim() ||
      parseSpotifyTrackId(input.spotifyUrl) ||
      "";
    const { data: dupByKey } = await this.db
      .from("song_submissions")
      .select("id")
      .eq("event_id", event.id)
      .eq("normalized_key", normalizedKey)
      .neq("status", "rejected")
      .maybeSingle();

    const dupByTrack = derivedTrackId
      ? (
          await this.db
            .from("song_submissions")
            .select("id")
            .eq("event_id", event.id)
            .eq("spotify_track_id", derivedTrackId)
            .neq("status", "rejected")
            .maybeSingle()
        ).data
      : null;

    if (dupByKey || dupByTrack) {
      return {
        ok: false,
        error: "That track is already in the playlist or pending review.",
        status: 409,
      };
    }

    const { data: inserted, error } = await this.db
      .from("song_submissions")
      .insert({
        event_id: event.id,
        guest_id: guestId,
        title: input.title.trim(),
        artist: input.artist.trim(),
        normalized_key: normalizedKey,
        spotify_url: input.spotifyUrl.trim(),
        spotify_track_id: derivedTrackId,
        artwork_url: (input.artworkUrl ?? "").trim(),
        category: input.category,
        status: "approved",
      })
      .select("id")
      .single();

    if (error || !inserted) {
      return { ok: false, error: "Unable to submit song.", status: 400 };
    }

    await this.bumpSyncVersion(event.id);
    void this.logActivity(event.id, "guest", guest.displayName, "song_submitted", {
      title: input.title.trim(),
      artist: input.artist.trim(),
    }).catch(() => {});
    return { ok: true, id: inserted.id };
  }

  async getAdminDashboard(admin: {
    email: string;
    displayName: string;
  }): Promise<AdminDashboardDTO> {
    const bundle = await this.loadFullBundle();
    const guestsById = new Map(bundle.guests.map((g) => [g.id, g]));

    return {
      mode: "supabase",
      admin,
      event: bundle.event,
      stages: [...bundle.stages].sort((a, b) => a.sortOrder - b.sortOrder),
      guests: bundle.guests
        .slice()
        .sort((a, b) => a.displayName.localeCompare(b.displayName))
        .map((g) => toGuestAdminDTO(g, bundle.guests)),
      announcements: [...bundle.announcements].sort(
        (a, b) =>
          Number(b.isPinned) - Number(a.isPinned) ||
          b.createdAt.localeCompare(a.createdAt)
      ),
      teams: bundle.teams,
      pairingRounds: bundle.pairingRounds,
      assignmentHistory: bundle.assignmentHistory,
      missionPool: bundle.missionPool,
      nicknamePool: bundle.nicknamePool,
      surprises: [...bundle.surprises].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      ),
      songs: buildSongAdminDTOs(bundle.songs, guestsById).sort(
        (a, b) => b.createdAt.localeCompare(a.createdAt)
      ),
      games: bundle.games,
      gameSessions: [...bundle.gameSessions].sort((a, b) =>
        (b.startedAt ?? "").localeCompare(a.startedAt ?? "")
      ),
      scores: buildGameScoreAdminDTOs(
        bundle.gameScores,
        bundle.teams,
        guestsById
      ),
      leaderboard: buildLeaderboardDTO(
        bundle.teams,
        bundle.guests,
        bundle.gameScores,
        true,
        bundle.event.activeStageKey
      ),
      polls: buildPollAdminDTOs(
        bundle.polls,
        bundle.pollOptions,
        bundle.pollVotes
      ),
      awards: buildAwardAdminDTOs(bundle.awards, bundle.awardVotes, guestsById),
      activityLogs: bundle.activityLogs,
      spotifyApiConfigured: Boolean(
        process.env.SPOTIFY_CLIENT_ID?.trim() &&
          process.env.SPOTIFY_CLIENT_SECRET?.trim() &&
          process.env.SPOTIFY_REFRESH_TOKEN?.trim()
      ),
      syncedAt: new Date().toISOString(),
    };
  }

  async updateEvent(
    adminName: string,
    patch: EventUpdatePatch
  ): Promise<EventConfig> {
    const event = await this.getPrimaryEvent();
    const updates: Record<string, unknown> = {};

    if (patch.activeStageKey !== undefined) {
      updates.active_stage_key = patch.activeStageKey;
      if (patch.activeStageKey === "check_in" && patch.checkInOpen === undefined) {
        updates.check_in_open = true;
      }
      if (patch.activeStageKey === "awards" && patch.awardsVotingOpen === undefined) {
        updates.awards_voting_open = true;
      }
      await this.logActivity(event.id, "admin", adminName, "stage_changed", {
        stage: patch.activeStageKey,
      });
    }
    if (patch.checkInOpen !== undefined) updates.check_in_open = patch.checkInOpen;
    if (patch.screenDownActive !== undefined) {
      updates.screen_down_active = patch.screenDownActive;
      updates.screen_down_started_at = patch.screenDownActive
        ? new Date().toISOString()
        : null;
      await this.logActivity(
        event.id,
        "admin",
        adminName,
        patch.screenDownActive ? "screen_down_started" : "screen_down_ended"
      );
    }
    if (patch.screenDownTitle !== undefined)
      updates.screen_down_title = patch.screenDownTitle.trim();
    if (patch.screenDownInstructions !== undefined)
      updates.screen_down_instructions = patch.screenDownInstructions.trim();
    if (patch.playlistSubmissionsOpen !== undefined)
      updates.playlist_submissions_open = patch.playlistSubmissionsOpen;
    if (patch.maxSongsPerGuest !== undefined)
      updates.max_songs_per_guest = Math.max(1, Math.min(25, patch.maxSongsPerGuest));
    if (patch.spotifyPlaylistUrl !== undefined)
      updates.spotify_playlist_url = patch.spotifyPlaylistUrl.trim();
    if (patch.dressCode !== undefined)
      updates.dress_code = patch.dressCode.trim().slice(0, 200);
    if (patch.contributionBankName !== undefined)
      updates.contribution_bank_name = patch.contributionBankName
        .trim()
        .slice(0, 80);
    if (patch.contributionAccountNumber !== undefined)
      updates.contribution_account_number = patch.contributionAccountNumber
        .trim()
        .slice(0, 30);
    if (patch.contributionAccountName !== undefined)
      updates.contribution_account_name = patch.contributionAccountName
        .trim()
        .slice(0, 100);
    if (patch.contributionAmountNote !== undefined)
      updates.contribution_amount_note = patch.contributionAmountNote
        .trim()
        .slice(0, 160);
    if (patch.parkSpotNote !== undefined)
      updates.park_spot_note = patch.parkSpotNote.trim().slice(0, 300);
    if (patch.parkSpotMapUrl !== undefined)
      updates.park_spot_map_url = patch.parkSpotMapUrl.trim().slice(0, 300);
    if (patch.bringChecklist !== undefined)
      updates.bring_checklist = patch.bringChecklist
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 12);
    if (patch.sharedAlbumUrl !== undefined)
      updates.shared_album_url = patch.sharedAlbumUrl.trim().slice(0, 300);
    if (patch.includeSpicyPrompts !== undefined)
      updates.include_spicy_prompts = patch.includeSpicyPrompts;
    if (patch.leaderboardVisible !== undefined)
      updates.leaderboard_visible = patch.leaderboardVisible;
    if (patch.awardsVotingOpen !== undefined) {
      updates.awards_voting_open = patch.awardsVotingOpen;
      await this.logActivity(
        event.id,
        "admin",
        adminName,
        patch.awardsVotingOpen ? "awards_voting_opened" : "awards_voting_closed"
      );
    }
    if (patch.regenerateGateCode) {
      updates.venue_gate_code = generateGateCode();
      await this.logActivity(
        event.id,
        "admin",
        adminName,
        "venue_gate_code_regenerated"
      );
    }

    if (Object.keys(updates).length > 0) {
      await this.db.from("events").update(updates).eq("id", event.id);
    }

    if (patch.stageUpdate) {
      const stageUpdates: Record<string, unknown> = {};
      if (patch.stageUpdate.title !== undefined)
        stageUpdates.title = patch.stageUpdate.title.trim();
      if (patch.stageUpdate.subtitle !== undefined)
        stageUpdates.subtitle = patch.stageUpdate.subtitle.trim();
      if (patch.stageUpdate.instructions !== undefined)
        stageUpdates.instructions = patch.stageUpdate.instructions.trim();
      if (patch.stageUpdate.scheduledTime !== undefined)
        stageUpdates.scheduled_time = patch.stageUpdate.scheduledTime.trim();

      if (Object.keys(stageUpdates).length > 0) {
        await this.db
          .from("event_stages")
          .update(stageUpdates)
          .eq("event_id", event.id)
          .eq("stage_key", patch.stageUpdate.stageKey);
        this.stagesCache = null;
        await this.bumpSyncVersion(event.id);
      }
    }

    return this.getPrimaryEvent();
  }

  async createAnnouncement(
    adminName: string,
    input: { title: string; body: string; isPinned: boolean }
  ): Promise<Announcement> {
    const event = await this.getPrimaryEvent();
    const { data, error } = await this.db
      .from("announcements")
      .insert({
        event_id: event.id,
        title: input.title.trim(),
        body: input.body.trim(),
        is_pinned: input.isPinned,
        created_by: adminName,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error("Failed to create announcement");
    await this.bumpSyncVersion(event.id);
    await this.logActivity(event.id, "admin", adminName, "announcement_posted", {
      title: input.title.trim(),
    });
    return mapAnnouncement(data);
  }

  async togglePinAnnouncement(adminName: string, id: string): Promise<void> {
    const { data } = await this.db
      .from("announcements")
      .select("event_id, is_pinned")
      .eq("id", id)
      .single();
    if (!data) throw new Error("Announcement not found");
    await this.db
      .from("announcements")
      .update({ is_pinned: !data.is_pinned })
      .eq("id", id);
    await this.bumpSyncVersion(data.event_id);
    await this.logActivity(
      data.event_id,
      "admin",
      adminName,
      "announcement_pin_toggled",
      { id }
    );
  }

  async deleteAnnouncement(adminName: string, id: string): Promise<void> {
    const event = await this.getPrimaryEvent();
    await this.db.from("announcements").delete().eq("id", id);
    await this.bumpSyncVersion(event.id);
    await this.logActivity(event.id, "admin", adminName, "announcement_deleted", {
      id,
    });
  }

  async createGuest(
    adminName: string,
    input: CreateGuestInput
  ): Promise<{ guest: GuestAdminDTO; oneTimePin: string }> {
    const event = await this.getPrimaryEvent();
    const { data: existingRows } = await this.db
      .from("event_guests")
      .select("*")
      .eq("event_id", event.id);
    const allGuests = (existingRows ?? []).map(mapGuest);
    const existingCodes = new Set(allGuests.map((g) => g.inviteCode));
    const oneTimePin = generatePin();
    const inviteCode = generateInviteCode(input.displayName, existingCodes);

    const { data: inserted, error } = await this.db
      .from("event_guests")
      .insert({
        event_id: event.id,
        display_name: input.displayName.trim(),
        normalized_name: normalizeGuestName(input.displayName),
        invite_code: inviteCode,
        pin_hash: hashPin(oneTimePin),
        rsvp_status: input.rsvpStatus ?? "pending",
        contribution_status:
          input.contributionStatus ??
          ((input.contributionAmount ?? 0) > 0 ? "paid" : "unpaid"),
        contribution_amount: input.contributionAmount ?? 0,
        contribution_note: (input.contributionNote ?? "").trim(),
      })
      .select("*")
      .single();

    if (error || !inserted) throw new Error("Failed to add guest");
    const created = mapGuest(inserted);
    await this.bumpSyncVersion(event.id);
    await this.logActivity(event.id, "admin", adminName, "guest_added", {
      name: created.displayName,
    });
    return {
      guest: toGuestAdminDTO(created, [...allGuests, created]),
      oneTimePin,
    };
  }

  async updateGuestAdmin(
    adminName: string,
    guestId: string,
    input: UpdateGuestAdminInput
  ): Promise<{ guest: GuestAdminDTO; oneTimePin?: string }> {
    const existing = await this.getGuestById(guestId);
    if (!existing) throw new Error("Guest not found");

    const updates: Record<string, unknown> = {};
    let oneTimePin: string | undefined;

    if (input.displayName !== undefined) {
      updates.display_name = input.displayName.trim();
      updates.normalized_name = normalizeGuestName(input.displayName);
    }
    if (input.rsvpStatus !== undefined) updates.rsvp_status = input.rsvpStatus;
    if (input.contributionStatus !== undefined)
      updates.contribution_status = input.contributionStatus;
    if (input.contributionAmount !== undefined)
      updates.contribution_amount = Math.max(0, input.contributionAmount);
    if (input.contributionNote !== undefined)
      updates.contribution_note = input.contributionNote.trim();
    if (input.nicknameDraft !== undefined)
      updates.nickname_draft = input.nicknameDraft.trim();
    if (input.nickname !== undefined) {
      updates.nickname = input.nickname.trim();
      updates.nickname_draft = input.nickname.trim();
    }
    if (input.secretMissionDraft !== undefined)
      updates.secret_mission_draft = input.secretMissionDraft.trim();
    if (input.secretMission !== undefined) {
      updates.secret_mission = input.secretMission.trim();
      updates.secret_mission_draft = input.secretMission.trim();
    }
    if (input.missionLocked !== undefined)
      updates.mission_locked = input.missionLocked;
    if (input.checkedIn !== undefined) {
      if (input.checkedIn && !existing.checkedInAt) {
        updates.checked_in_at = new Date().toISOString();
        if (!existing.nickname)
          updates.nickname = existing.nicknameDraft || "Flux Baby";
        if (!existing.secretMission)
          updates.secret_mission =
            existing.secretMissionDraft ||
            "Spark a conversation with someone new.";
      } else if (!input.checkedIn) {
        updates.checked_in_at = null;
      }
    }
    if (input.regeneratePin) {
      oneTimePin = generatePin();
      updates.pin_hash = hashPin(oneTimePin);
      updates.session_version = existing.sessionVersion + 1;
    }

    const { data: updated } = await this.db
      .from("event_guests")
      .update(updates)
      .eq("id", guestId)
      .select("*")
      .single();

    const { data: allRows } = await this.db
      .from("event_guests")
      .select("*")
      .eq("event_id", existing.eventId);

    await this.bumpSyncVersion(existing.eventId);
    await this.logActivity(
      existing.eventId,
      "admin",
      adminName,
      "guest_updated",
      { name: updated?.display_name ?? existing.displayName }
    );
    return {
      guest: toGuestAdminDTO(
        mapGuest(updated),
        (allRows ?? []).map(mapGuest)
      ),
      oneTimePin,
    };
  }

  async deleteGuest(adminName: string, guestId: string): Promise<void> {
    const guest = await this.getGuestById(guestId);
    if (!guest) return;
    await this.db.from("event_guests").delete().eq("id", guestId);
    await this.bumpSyncVersion(guest.eventId);
    await this.logActivity(guest.eventId, "admin", adminName, "guest_deleted", {
      name: guest.displayName,
    });
  }

  async mergeGuests(
    adminName: string,
    sourceGuestId: string,
    targetGuestId: string
  ): Promise<GuestAdminDTO> {
    if (sourceGuestId === targetGuestId) {
      throw new Error("Cannot merge a guest with themselves.");
    }
    const source = await this.getGuestById(sourceGuestId);
    const target = await this.getGuestById(targetGuestId);
    if (!source || !target) throw new Error("Guest not found.");

    const rsvpRank: Record<RsvpStatus, number> = {
      going: 3,
      pending: 2,
      not_going: 1,
    };
    const nextRsvp =
      rsvpRank[source.rsvpStatus] > rsvpRank[target.rsvpStatus]
        ? source.rsvpStatus
        : target.rsvpStatus;
    const contribRank = { paid: 3, partial: 2, unpaid: 1 };
    const nextContribStatus =
      contribRank[source.contributionStatus] >
      contribRank[target.contributionStatus]
        ? source.contributionStatus
        : target.contributionStatus;

    const checkedInAt =
      source.checkedInAt &&
      (!target.checkedInAt || source.checkedInAt < target.checkedInAt)
        ? source.checkedInAt
        : target.checkedInAt;

    await this.db
      .from("song_submissions")
      .update({ guest_id: targetGuestId })
      .eq("guest_id", sourceGuestId);

    const { data: tgtTeam } = await this.db
      .from("team_members")
      .select("id")
      .eq("guest_id", targetGuestId)
      .maybeSingle();
    if (!tgtTeam) {
      await this.db
        .from("team_members")
        .update({ guest_id: targetGuestId })
        .eq("guest_id", sourceGuestId);
    }

    // Preserve game_scores, pairing_members, poll votes, and award_votes before deleting source
    await this.db
      .from("game_scores")
      .update({ guest_id: targetGuestId })
      .eq("guest_id", sourceGuestId);

    const [{ data: srcPairs }, { data: tgtPairs }] = await Promise.all([
      this.db.from("pairing_members").select("*").eq("guest_id", sourceGuestId),
      this.db.from("pairing_members").select("*").eq("guest_id", targetGuestId),
    ]);
    const tgtRoundIds = new Set((tgtPairs ?? []).map((p) => p.round_id));
    for (const pm of srcPairs ?? []) {
      if (!tgtRoundIds.has(pm.round_id)) {
        await this.db
          .from("pairing_members")
          .update({ guest_id: targetGuestId })
          .eq("id", pm.id);
      }
    }

    const [{ data: srcPollVotes }, { data: tgtPollVotes }] = await Promise.all([
      this.db.from("votes").select("*").eq("guest_id", sourceGuestId),
      this.db.from("votes").select("*").eq("guest_id", targetGuestId),
    ]);
    const tgtPollIds = new Set((tgtPollVotes ?? []).map((v) => v.poll_id));
    for (const pv of srcPollVotes ?? []) {
      if (!tgtPollIds.has(pv.poll_id)) {
        await this.db
          .from("votes")
          .update({ guest_id: targetGuestId })
          .eq("id", pv.id);
      }
    }

    const [{ data: srcAwardCast }, { data: tgtAwardCast }] = await Promise.all([
      this.db.from("award_votes").select("*").eq("voter_guest_id", sourceGuestId),
      this.db.from("award_votes").select("*").eq("voter_guest_id", targetGuestId),
    ]);
    const tgtCastAwardIds = new Set((tgtAwardCast ?? []).map((v) => v.award_id));
    for (const av of srcAwardCast ?? []) {
      if (!tgtCastAwardIds.has(av.award_id)) {
        await this.db
          .from("award_votes")
          .update({ voter_guest_id: targetGuestId })
          .eq("id", av.id);
      }
    }
    await this.db
      .from("award_votes")
      .update({ nominee_guest_id: targetGuestId })
      .eq("nominee_guest_id", sourceGuestId);

    const { data: updatedTarget } = await this.db
      .from("event_guests")
      .update({
        rsvp_status: nextRsvp,
        fun_fact: target.funFact || source.funFact,
        checked_in_at: checkedInAt,
        nickname: target.nickname || source.nickname,
        nickname_draft: target.nicknameDraft || source.nicknameDraft,
        secret_mission: target.secretMission || source.secretMission,
        secret_mission_draft: target.secretMissionDraft || source.secretMissionDraft,
        mission_completed: target.missionCompleted || source.missionCompleted,
        contribution_status: nextContribStatus,
        contribution_amount: Math.max(
          target.contributionAmount,
          source.contributionAmount
        ),
        contribution_note: target.contributionNote || source.contributionNote,
        session_version: target.sessionVersion + 1,
      })
      .eq("id", targetGuestId)
      .select("*")
      .single();

    await this.db.from("event_guests").delete().eq("id", sourceGuestId);
    await this.bumpSyncVersion(target.eventId);
    await this.logActivity(target.eventId, "admin", adminName, "guests_merged", {
      removedName: source.displayName,
      keptName: target.displayName,
    });

    const { data: allRows } = await this.db
      .from("event_guests")
      .select("*")
      .eq("event_id", target.eventId);
    return toGuestAdminDTO(
      mapGuest(updatedTarget),
      (allRows ?? []).map(mapGuest)
    );
  }

  async mutateTeams(adminName: string, input: TeamActionInput): Promise<void> {
    const bundle = await this.loadFullBundle();
    const eventId = bundle.event.id;

    if (input.action === "generate_draft") {
      const count = Math.max(2, Math.min(4, input.teamCount));
      const generated = generateBalancedTeams(
        bundle.guests,
        count,
        new Map(),
        bundle.teams.map((t) => t.name),
        bundle.teams.map((t) => t.color)
      );

      await this.db.from("teams").delete().eq("event_id", eventId);
      const { data: insertedTeams } = await this.db
        .from("teams")
        .insert(
          generated.map((g, idx) => ({
            event_id: eventId,
            name: g.teamName,
            color: g.color,
            is_revealed: false,
            sort_order: idx,
          }))
        )
        .select("*")
        .order("sort_order", { ascending: true });

      const memberInserts = (insertedTeams ?? []).flatMap((t, idx) =>
        generated[idx].members.map((m) => ({
          event_id: eventId,
          team_id: t.id,
          guest_id: m.guestId,
          is_locked: m.isLocked,
        }))
      );
      if (memberInserts.length > 0) {
        await this.db.from("team_members").insert(memberInserts);
      }
      await this.logActivity(eventId, "admin", adminName, "teams_draft_generated", {
        teamCount: count,
      });
    } else if (input.action === "reroll_unlocked") {
      if (bundle.teams.length === 0) throw new Error("Generate draft teams first.");
      const teamIndexById = new Map(bundle.teams.map((t, idx) => [t.id, idx]));
      const lockedMap = new Map<string, number>();
      for (const m of bundle.teamMembersRaw) {
        if (m.isLocked && teamIndexById.has(m.teamId)) {
          lockedMap.set(m.guestId, teamIndexById.get(m.teamId)!);
        }
      }
      const generated = generateBalancedTeams(
        bundle.guests,
        bundle.teams.length,
        lockedMap,
        bundle.teams.map((t) => t.name),
        bundle.teams.map((t) => t.color)
      );
      await this.db.from("team_members").delete().eq("event_id", eventId);
      const memberInserts = bundle.teams.flatMap((t, idx) =>
        generated[idx].members.map((m) => ({
          event_id: eventId,
          team_id: t.id,
          guest_id: m.guestId,
          is_locked: m.isLocked,
        }))
      );
      if (memberInserts.length > 0) {
        await this.db.from("team_members").insert(memberInserts);
      }
      await this.logActivity(eventId, "admin", adminName, "teams_rerolled");
    } else if (input.action === "toggle_lock") {
      const member = bundle.teamMembersRaw.find(
        (m) => m.guestId === input.guestId
      );
      if (member) {
        await this.db
          .from("team_members")
          .update({ is_locked: !member.isLocked })
          .eq("id", member.id);
      }
    } else if (input.action === "rename_team") {
      await this.db
        .from("teams")
        .update({ name: input.name.trim().slice(0, 40) })
        .eq("id", input.teamId);
    } else if (input.action === "drop_latecomer") {
      if (bundle.teams.length === 0) {
        throw new Error("Generate teams before dropping in a latecomer.");
      }
      const guest = bundle.guests.find((g) => g.id === input.guestId);
      if (!guest || !guest.checkedInAt) {
        throw new Error("Guest must be checked in at the park first.");
      }
      const alreadyAssigned = bundle.teamMembersRaw.some(
        (m) => m.guestId === input.guestId
      );
      if (alreadyAssigned) {
        throw new Error("Guest is already assigned to a team.");
      }
      const smallestTeamId = findSmallestTeamId(
        bundle.teams,
        bundle.teamMembersRaw
      );
      if (!smallestTeamId) throw new Error("No target team found.");
      await this.db.from("team_members").insert({
        event_id: eventId,
        team_id: smallestTeamId,
        guest_id: guest.id,
        is_locked: false,
      });
      const teamName =
        bundle.teams.find((t) => t.id === smallestTeamId)?.name ?? "Team";
      await this.logActivity(
        eventId,
        "admin",
        adminName,
        "latecomer_dropped_in_team",
        { guest: guest.displayName, team: teamName }
      );
    } else if (input.action === "reveal") {
      await this.db
        .from("teams")
        .update({ is_revealed: true })
        .eq("event_id", eventId);
      await this.db.from("assignment_history").insert({
        event_id: eventId,
        assignment_type: "teams",
        snapshot: bundle.teams.map((t) => ({ ...t, isRevealed: true })),
        created_by: adminName,
      });
      await this.logActivity(eventId, "admin", adminName, "teams_revealed");
    } else if (input.action === "hide") {
      await this.db
        .from("teams")
        .update({ is_revealed: false })
        .eq("event_id", eventId);
      await this.logActivity(eventId, "admin", adminName, "teams_hidden");
    }
    await this.bumpSyncVersion(eventId);
  }

  async mutatePairings(
    adminName: string,
    input: PairingActionInput
  ): Promise<void> {
    const bundle = await this.loadFullBundle();
    const eventId = bundle.event.id;

    if (input.action === "generate_draft") {
      const roundNumber =
        bundle.pairingRounds.reduce(
          (max, r) => Math.max(max, r.roundNumber),
          0
        ) + 1;
      const size = Math.max(2, Math.min(6, input.groupSize));
      const { groups, repeatCount } = generateSmartPairings(
        bundle.guests,
        size,
        bundle.pairingMembersRaw
      );
      const { data: round } = await this.db
        .from("pairing_rounds")
        .insert({
          event_id: eventId,
          round_number: roundNumber,
          label:
            input.label?.trim() ||
            `Round ${roundNumber} (${size === 2 ? "Pairs" : `Groups of ${size}`})`,
          group_size: size,
          is_revealed: false,
        })
        .select("*")
        .single();

      if (round && groups.length > 0) {
        const memberRows = groups.flatMap((g) =>
          g.guestIds.map((guestId) => ({
            event_id: eventId,
            round_id: round.id,
            group_index: g.groupIndex,
            guest_id: guestId,
            is_locked: false,
          }))
        );
        await this.db.from("pairing_members").insert(memberRows);
      }
      await this.logActivity(
        eventId,
        "admin",
        adminName,
        "pairing_draft_generated",
        { roundNumber, repeatCount }
      );
    } else if (input.action === "reroll") {
      const latest = bundle.pairingRounds[0];
      if (!latest) throw new Error("Generate a pairing round first.");
      const olderMembers = bundle.pairingMembersRaw.filter(
        (m) => m.roundId !== latest.id
      );
      const { groups, repeatCount } = generateSmartPairings(
        bundle.guests,
        latest.groupSize,
        olderMembers
      );
      await this.db.from("pairing_members").delete().eq("round_id", latest.id);
      if (groups.length > 0) {
        const memberRows = groups.flatMap((g) =>
          g.guestIds.map((guestId) => ({
            event_id: eventId,
            round_id: latest.id,
            group_index: g.groupIndex,
            guest_id: guestId,
            is_locked: false,
          }))
        );
        await this.db.from("pairing_members").insert(memberRows);
      }
      await this.logActivity(
        eventId,
        "admin",
        adminName,
        "pairing_round_rerolled",
        { roundNumber: latest.roundNumber, repeatCount }
      );
    } else if (input.action === "reveal") {
      const target = input.roundId
        ? bundle.pairingRounds.find((r) => r.id === input.roundId)
        : bundle.pairingRounds[0];
      if (target) {
        await this.db
          .from("pairing_rounds")
          .update({ is_revealed: true })
          .eq("id", target.id);
        await this.db.from("assignment_history").insert({
          event_id: eventId,
          assignment_type: "pairings",
          snapshot: { ...target, isRevealed: true },
          created_by: adminName,
        });
        await this.logActivity(
          eventId,
          "admin",
          adminName,
          "pairing_round_revealed",
          { label: target.label }
        );
      }
    } else if (input.action === "hide") {
      const target = input.roundId
        ? bundle.pairingRounds.find((r) => r.id === input.roundId)
        : bundle.pairingRounds[0];
      if (target) {
        await this.db
          .from("pairing_rounds")
          .update({ is_revealed: false })
          .eq("id", target.id);
      }
    }
    await this.bumpSyncVersion(eventId);
  }

  async mutateMissions(
    adminName: string,
    input: MissionActionInput
  ): Promise<void> {
    const bundle = await this.loadFullBundle();
    const eventId = bundle.event.id;

    if (
      input.action === "generate_drafts" ||
      input.action === "reroll_unlocked_drafts"
    ) {
      const force = input.action === "reroll_unlocked_drafts";
      const mDrafts = assignUniquePoolDrafts(
        bundle.guests,
        bundle.missionPool,
        "secretMissionDraft",
        force
      );
      const nDrafts = assignUniquePoolDrafts(
        bundle.guests,
        bundle.nicknamePool,
        "nicknameDraft",
        force
      );
      for (const g of bundle.guests) {
        await this.db
          .from("event_guests")
          .update({
            secret_mission_draft: mDrafts.get(g.id) ?? g.secretMissionDraft,
            nickname_draft: nDrafts.get(g.id) ?? g.nicknameDraft,
          })
          .eq("id", g.id);
      }
      await this.logActivity(eventId, "admin", adminName, input.action);
    } else if (input.action === "toggle_lock") {
      const guest = bundle.guests.find((g) => g.id === input.guestId);
      if (guest) {
        await this.db
          .from("event_guests")
          .update({ mission_locked: !guest.missionLocked })
          .eq("id", guest.id);
      }
    } else if (input.action === "reveal_drafts") {
      const snapshot = [];
      for (const g of bundle.guests) {
        if (g.checkedInAt) {
          const nick = g.nicknameDraft || g.nickname;
          const miss = g.secretMissionDraft || g.secretMission;
          await this.db
            .from("event_guests")
            .update({ nickname: nick, secret_mission: miss })
            .eq("id", g.id);
          snapshot.push({
            guestId: g.id,
            displayName: g.displayName,
            nickname: nick,
            secretMission: miss,
          });
        }
      }
      await this.db.from("assignment_history").insert({
        event_id: eventId,
        assignment_type: "missions",
        snapshot,
        created_by: adminName,
      });
      await this.logActivity(
        eventId,
        "admin",
        adminName,
        "missions_drafts_revealed"
      );
    } else if (input.action === "add_pool_item") {
      const table = input.pool === "mission" ? "mission_pool" : "nickname_pool";
      await this.db.from(table).insert({
        event_id: eventId,
        text: input.text.trim(),
        is_active: true,
      });
    } else if (input.action === "delete_pool_item") {
      const table = input.pool === "mission" ? "mission_pool" : "nickname_pool";
      await this.db.from(table).delete().eq("id", input.itemId);
    }
    await this.bumpSyncVersion(eventId);
  }

  async createSurprise(
    adminName: string,
    input: CreateSurpriseInput
  ): Promise<SurpriseRecord> {
    const event = await this.getPrimaryEvent();
    const { data, error } = await this.db
      .from("surprises")
      .insert({
        event_id: event.id,
        title: input.title.trim(),
        prompt: input.prompt.trim(),
        category: input.category,
        target_type: input.targetType,
        status: input.scheduledFor ? "scheduled" : "draft",
        scheduled_for: input.scheduledFor ?? null,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error("Failed to create surprise");
    await this.logActivity(event.id, "admin", adminName, "surprise_created", {
      title: input.title.trim(),
    });
    return mapSurprise(data);
  }

  async mutateSurprise(
    adminName: string,
    surpriseId: string,
    input: SurpriseActionInput
  ): Promise<SurpriseRecord> {
    const bundle = await this.loadFullBundle();
    const surprise = bundle.surprises.find((s) => s.id === surpriseId);
    if (!surprise) throw new Error("Surprise not found");
    const now = new Date().toISOString();
    const updates: Record<string, unknown> = {};

    if (input.action === "trigger") {
      await this.db
        .from("surprises")
        .update({ status: "completed", ended_at: now })
        .eq("event_id", bundle.event.id)
        .eq("status", "active");

      const checkedIn = bundle.guests.filter((g) => Boolean(g.checkedInAt));
      const pool = checkedIn.length > 0 ? checkedIn : bundle.guests;
      let targetIds: string[] = [];
      if (surprise.targetType === "random_guest" && pool.length > 0) {
        targetIds = [shuffleArray(pool)[0].id];
      } else if (surprise.targetType === "random_pair" && pool.length > 0) {
        targetIds = shuffleArray(pool)
          .slice(0, Math.min(2, pool.length))
          .map((g) => g.id);
      }
      updates.status = "active";
      updates.target_guest_ids = targetIds;
      updates.triggered_at = now;
      updates.ended_at = null;
      await this.logActivity(
        bundle.event.id,
        "admin",
        adminName,
        "surprise_triggered",
        { title: surprise.title }
      );
    } else if (input.action === "complete") {
      updates.status = "completed";
      updates.ended_at = now;
      await this.logActivity(
        bundle.event.id,
        "admin",
        adminName,
        "surprise_completed",
        { title: surprise.title }
      );
    } else if (input.action === "cancel") {
      updates.status = "cancelled";
      updates.ended_at = now;
    } else if (input.action === "schedule") {
      updates.status = "scheduled";
      updates.scheduled_for = input.scheduledFor;
    } else if (input.action === "edit") {
      if (input.title !== undefined) updates.title = input.title.trim();
      if (input.prompt !== undefined) updates.prompt = input.prompt.trim();
      if (input.category !== undefined) updates.category = input.category;
      if (input.targetType !== undefined) updates.target_type = input.targetType;
    }

    const { data: updated } = await this.db
      .from("surprises")
      .update(updates)
      .eq("id", surpriseId)
      .select("*")
      .single();
    await this.bumpSyncVersion(bundle.event.id);
    return mapSurprise(updated);
  }

  async deleteSurprise(adminName: string, surpriseId: string): Promise<void> {
    const event = await this.getPrimaryEvent();
    await this.db.from("surprises").delete().eq("id", surpriseId);
    await this.bumpSyncVersion(event.id);
    await this.logActivity(event.id, "admin", adminName, "surprise_deleted", {
      surpriseId,
    });
  }

  async moderateSong(
    adminName: string,
    songId: string,
    status: SongStatus
  ): Promise<void> {
    const { data } = await this.db
      .from("song_submissions")
      .select("event_id, title")
      .eq("id", songId)
      .single();
    if (!data) throw new Error("Song not found");
    await this.db
      .from("song_submissions")
      .update({ status })
      .eq("id", songId);
    await this.bumpSyncVersion(data.event_id);
    await this.logActivity(data.event_id, "admin", adminName, "song_moderated", {
      title: data.title,
      status,
    });
  }

  async deleteSong(adminName: string, songId: string): Promise<void> {
    const event = await this.getPrimaryEvent();
    await this.db.from("song_submissions").delete().eq("id", songId);
    await this.bumpSyncVersion(event.id);
    await this.logActivity(event.id, "admin", adminName, "song_deleted", {
      songId,
    });
  }

  async getApprovedSpotifySyncPayload(): Promise<{
    playlistUrl: string;
    trackIds: string[];
  }> {
    const event = await this.getPrimaryEvent();
    const { data: rows } = await this.db
      .from("song_submissions")
      .select("spotify_track_id, spotify_url, status")
      .eq("event_id", event.id)
      .eq("status", "approved");
    const trackIds = (rows ?? [])
      .map((s) => s.spotify_track_id || parseSpotifyTrackId(s.spotify_url ?? "") || "")
      .filter((id): id is string => Boolean(id));
    return { playlistUrl: event.spotifyPlaylistUrl, trackIds };
  }

  private async casUpdateRoundState(
    sessionId: string,
    prevState: GameRoundState,
    nextState: GameRoundState
  ): Promise<boolean> {
    const prevVersion = prevState.stateVersion ?? 0;
    const stampedNext: GameRoundState = {
      ...nextState,
      stateVersion: prevVersion + 1,
    };
    let query = this.db
      .from("game_sessions")
      .update({ round_state: stampedNext })
      .eq("id", sessionId);
    if (prevVersion === 0) {
      query = query.is("round_state->>stateVersion", null);
    } else {
      query = query.eq("round_state->>stateVersion", String(prevVersion));
    }
    const { data, error } = await query.select("id");
    if (error) {
      throw new Error(error.message);
    }
    return Array.isArray(data) && data.length > 0;
  }

  async submitGameResponse(
    guestId: string,
    choice: string,
    expectedSessionVersion?: number
  ): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
    const eventId = await this.getEventIdFast();
    const cachedGames = this.getCachedGames(eventId);
    const [eventRes, guestsRes, gamesRes, initialSessionRes] = await Promise.all([
      this.db.from("events").select("*").eq("id", eventId).single(),
      this.db.from("event_guests").select("*").eq("event_id", eventId),
      cachedGames
        ? Promise.resolve({ data: null })
        : this.db.from("games").select("*").eq("event_id", eventId),
      this.db
        .from("game_sessions")
        .select("*")
        .eq("event_id", eventId)
        .eq("status", "active")
        .maybeSingle(),
    ]);
    if (!eventRes.data) {
      return { ok: false, error: "Event not found.", status: 404 };
    }
    const event = mapEvent(eventRes.data);
    const guests = (guestsRes.data ?? []).map(mapGuest);
    const guest = guests.find((g) => g.id === guestId);
    if (!guest) {
      return { ok: false, error: "Guest record not found.", status: 404 };
    }
    if (
      expectedSessionVersion !== undefined &&
      guest.sessionVersion !== expectedSessionVersion
    ) {
      return {
        ok: false,
        error: "Session expired. Please sign in again.",
        status: 401,
      };
    }
    const games = cachedGames ?? (gamesRes.data ?? []).map(mapGame);
    if (!cachedGames) this.setCachedGames(eventId, games);
    const trimmedChoice = choice.trim();

    if (!initialSessionRes.data) {
      return { ok: false, error: "No active game round right now.", status: 404 };
    }
    const initialSession = mapGameSession(initialSessionRes.data);
    const initialGame = games.find((g) => g.id === initialSession.gameId);
    if (!initialGame) {
      return { ok: false, error: "Game not found.", status: 404 };
    }
    const preloadedTeams =
      initialGame.slug === "charades" || initialGame.slug === "lagos_trivia"
        ? await this.loadTeamsForEvent(eventId, guests)
        : [];

    const MAX_CAS_RETRIES = 4;
    for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt += 1) {
      let session = initialSession;
      let game = initialGame;
      if (attempt > 0) {
        const { data: sessionRow } = await this.db
          .from("game_sessions")
          .select("*")
          .eq("event_id", eventId)
          .eq("status", "active")
          .maybeSingle();
        if (!sessionRow) {
          return {
            ok: false,
            error: "No active game round right now.",
            status: 404,
          };
        }
        session = mapGameSession(sessionRow);
        const foundGame = games.find((g) => g.id === session.gameId);
        if (!foundGame) {
          return { ok: false, error: "Game not found.", status: 404 };
        }
        game = foundGame;
      }
      const teams =
        game.slug === "charades" || game.slug === "lagos_trivia"
          ? preloadedTeams.length > 0
            ? preloadedTeams
            : await this.loadTeamsForEvent(eventId, guests)
          : [];
      const bundle = { event, guests, teams };

      const insertAwards = async (
        awards: Array<{ guestId?: string | null; teamId?: string | null; points: number; note: string }>
      ) => {
        if (awards.length === 0) return;
        await this.db.from("game_scores").insert(
          awards.map((a) => ({
            event_id: eventId,
            session_id: session.id,
            team_id: a.teamId ?? null,
            guest_id: a.guestId ?? null,
            points: a.points,
            note: a.note,
          }))
        );
      };

      const commit = async (
        nextState: GameRoundState,
        awards: Array<{ guestId?: string | null; teamId?: string | null; points: number; note: string }> = [],
        logAutoReveal = false
      ): Promise<{ ok: true } | "retry"> => {
        const won = await this.casUpdateRoundState(
          session.id,
          session.roundState,
          nextState
        );
        if (!won) return "retry";
        await Promise.all([
          insertAwards(awards),
          this.bumpSyncVersion(eventId),
        ]);
        if (logAutoReveal) {
          void this.logActivity(
            eventId,
            "system",
            "Auto-Pilot",
            "game_round_auto_revealed",
            {
              game: game.name,
              roundNumber: nextState.roundNumber ?? 1,
            }
          ).catch(() => {});
        }
        return { ok: true };
      };

      if (game.slug === "mafia" && session.roundState.mafia) {
        const mRes = submitMafiaAction({
          roundState: session.roundState,
          guestId,
          choice: trimmedChoice,
          guests: bundle.guests,
        });
        if (!mRes.ok) return mRes;
        const done = await commit(mRes.nextRoundState, mRes.scoreAwards);
        if (done === "retry") continue;
        return done;
      }

      if (game.slug === "charades" && session.roundState.charades) {
        const revealedTeams = bundle.teams.filter((t) => t.isRevealed);
        const cRes = handleCharadesAction({
          game,
          roundState: session.roundState,
          guestId,
          choice: trimmedChoice,
          teams: revealedTeams,
          guests: bundle.guests,
          includeSpicyPrompts: bundle.event.includeSpicyPrompts,
        });
        if (!cRes.ok) return cRes;
        const done = await commit(cRes.nextRoundState, cRes.scoreAwards);
        if (done === "retry") continue;
        return done;
      }

      if (trimmedChoice === "round:ready_next") {
        if (!usesManualReadyNext(game.slug)) {
          return {
            ok: false,
            error: "This game does not use Ready for Next Round.",
            status: 400,
          };
        }
        if (!session.roundState.isRevealed) {
          return { ok: true };
        }
        const nextReady = Array.from(
          new Set([...(session.roundState.nextRoundReadyIds ?? []), guestId])
        );
        const eligible = getEligibleVoters(bundle.guests);
        const eligibleIds = new Set(eligible.map((g) => g.id));
        const readyCount = nextReady.filter((id) => eligibleIds.has(id)).length;
        const needed = getNextRoundReadyThreshold(eligible.length);

        let nextState: GameRoundState;
        if (readyCount >= needed) {
          const songs =
            game.slug === "who_dropped_track"
              ? await this.db
                  .from("song_submissions")
                  .select("*")
                  .eq("event_id", eventId)
                  .then((r) => (r.data ?? []).map(mapSong))
              : [];
          nextState = buildNextPromptRoundState({
            game,
            currentRoundState: session.roundState,
            guests: bundle.guests,
            songs,
            includeSpicyPrompts: bundle.event.includeSpicyPrompts,
            delta: 1,
          });
        } else {
          nextState = {
            ...session.roundState,
            nextRoundReadyIds: nextReady,
          };
        }
        const done = await commit(nextState);
        if (done === "retry") continue;
        return done;
      }

      if (trimmedChoice === "round:force_reveal") {
        if (session.roundState.isRevealed) {
          return { ok: true };
        }
        if (!canForceRevealRound(game.slug, session.roundState, bundle.guests)) {
          return {
            ok: false,
            error: "Wait for at least 70% of the crew to vote first.",
            status: 409,
          };
        }
        if (game.slug === "impostor") {
          const res = resolveImpostorVotePhase({
            gameName: game.name,
            roundState: session.roundState,
          });
          const done = await commit(res.nextRoundState, res.scoreAwards);
          if (done === "retry") continue;
          return done;
        }
        const res = applyRoundReveal({
          gameSlug: game.slug,
          gameName: game.name,
          roundState: session.roundState,
          autoAwardPoints: true,
        });
        const done = await commit(res.nextRoundState, res.scoreAwards);
        if (done === "retry") continue;
        return done;
      }

      // Knowledge Rival (4-Min, 30-Q Captain Huddle Race)
      if (game.slug === "lagos_trivia") {
        if (
          trimmedChoice === "trivia:claim_captain" ||
          session.roundState.trivia?.status !== undefined
        ) {
          const revealedTeams = bundle.teams.filter((t) => t.isRevealed);
          const tRes = handleTriviaRaceAction({
            game,
            roundState: session.roundState,
            guestId,
            choice: trimmedChoice,
            teams: revealedTeams,
            guests: bundle.guests,
            includeSpicyPrompts: bundle.event.includeSpicyPrompts,
          });
          if (!tRes.ok) return tRes;
          const done = await commit(tRes.nextRoundState, tRes.scoreAwards);
          if (done === "retry") continue;
          return done;
        }
      }

      if (session.roundState.isRevealed) {
        return { ok: false, error: "Round results are already revealed!", status: 409 };
      }

      if (
        game.slug === "impostor" &&
        session.roundState.impostorPhase === "last_shot"
      ) {
        if (trimmedChoice !== "last_shot:yes" && trimmedChoice !== "last_shot:no") {
          return {
            ok: false,
            error: "Confirm whether the Impostor guessed the word!",
            status: 400,
          };
        }
        const impostorIds = session.roundState.impostorIds ?? [];
        if (impostorIds.includes(guestId)) {
          return {
            ok: false,
            error: "Shout your word guess out loud — Civilians are voting!",
            status: 403,
          };
        }
        const voteVal: "yes" | "no" =
          trimmedChoice === "last_shot:yes" ? "yes" : "no";
        const nextVotes: Record<string, "yes" | "no"> = {
          ...(session.roundState.impostorLastShotVotes ?? {}),
          [guestId]: voteVal,
        };
        let nextState: GameRoundState = {
          ...session.roundState,
          impostorLastShotVotes: nextVotes,
        };
        let awards: Array<{ guestId?: string | null; teamId?: string | null; points: number; note: string }> = [];
        const nonImpostors = getEligibleVoters(bundle.guests).filter(
          (g) => !impostorIds.includes(g.id)
        );
        if (
          nonImpostors.length > 0 &&
          nonImpostors.every((g) => Boolean(nextVotes[g.id]))
        ) {
          const res = resolveImpostorLastShotPhase({
            gameName: game.name,
            roundState: nextState,
          });
          nextState = res.nextRoundState;
          awards = res.scoreAwards;
        }
        const done = await commit(nextState, awards);
        if (done === "retry") continue;
        return done;
      }

      if (
        game.slug === "two_truths" &&
        session.roundState.spotlightGuestId === guestId
      ) {
        if (!["1", "2", "3"].includes(trimmedChoice)) {
          return {
            ok: false,
            error: "Pick statement #1, #2, or #3 as your lie.",
            status: 400,
          };
        }
        let nextState: GameRoundState = {
          ...session.roundState,
          speakerLieChoice: trimmedChoice,
        };
        let awards: Array<{ guestId?: string | null; teamId?: string | null; points: number; note: string }> = [];
        if (
          shouldAutoRevealRound({
            gameSlug: game.slug,
            roundState: nextState,
            guests: bundle.guests,
          })
        ) {
          const res = applyRoundReveal({
            gameSlug: game.slug,
            gameName: game.name,
            roundState: nextState,
            autoAwardPoints: true,
          });
          nextState = res.nextRoundState;
          awards = res.scoreAwards;
        }
        const done = await commit(nextState, awards);
        if (done === "retry") continue;
        return done;
      }

      if (game.slug === "lagos_trivia") {
        const letter = trimmedChoice.toUpperCase();
        if (!["A", "B", "C", "D"].includes(letter)) {
          return { ok: false, error: "Pick A, B, C, or D.", status: 400 };
        }
        const revealedTeams = bundle.teams.filter((t) => t.isRevealed);
        const myTeam = revealedTeams.find((t) =>
          t.members.some((m) => m.guestId === guestId)
        );
        if (myTeam) {
          const existingMap = session.roundState.trivia?.teamAnswers ?? {};
          let nextState: GameRoundState = session.roundState;
          let awards: Array<{ guestId?: string | null; teamId?: string | null; points: number; note: string }> = [];
          if (!existingMap[myTeam.id]) {
            nextState = {
              ...session.roundState,
              trivia: {
                teamAnswers: {
                  ...existingMap,
                  [myTeam.id]: {
                    choice: letter as "A" | "B" | "C" | "D",
                    byGuestId: guestId,
                    byGuestName: guest.displayName,
                  },
                },
              },
            };
          }
          const allLocked = revealedTeams.every((t) =>
            Boolean(nextState.trivia?.teamAnswers?.[t.id])
          );
          if (allLocked) {
            awards = computeTriviaAwards({
              game,
              roundState: nextState,
              teams: revealedTeams,
              includeSpicyPrompts: bundle.event.includeSpicyPrompts,
            });
            const visiblePrompts = game.prompts.filter(
              (p) => bundle.event.includeSpicyPrompts || p.tag !== "spicy"
            );
            const ans =
              visiblePrompts[
                nextState.promptIndex % Math.max(1, visiblePrompts.length)
              ]?.answer;
            nextState = {
              ...nextState,
              isRevealed: true,
              correctChoice: ans,
              pointsAwarded:
                Boolean(nextState.pointsAwarded) || awards.length > 0,
              roundEndsAt: null,
              autoAdvanceAt: nextState.autoPilot
                ? new Date(
                    Date.now() + AUTO_PILOT_REVEAL_PAUSE_SECONDS * 1000
                  ).toISOString()
                : null,
            };
          }
          const done = await commit(nextState, awards);
          if (done === "retry") continue;
          return done;
        }
      }

      let nextState: GameRoundState = {
        ...session.roundState,
        responses: {
          ...session.roundState.responses,
          [guestId]: trimmedChoice,
        },
      };
      let awards: Array<{ guestId?: string | null; teamId?: string | null; points: number; note: string }> = [];
      let revealedNow = false;

      if (
        shouldAutoRevealRound({
          gameSlug: game.slug,
          roundState: nextState,
          guests: bundle.guests,
        })
      ) {
        revealedNow = true;
        if (game.slug === "impostor") {
          const res = resolveImpostorVotePhase({
            gameName: game.name,
            roundState: nextState,
          });
          nextState = res.nextRoundState;
          awards = res.scoreAwards;
        } else if (game.slug === "lagos_trivia") {
          const revealedTeams = bundle.teams.filter((t) => t.isRevealed);
          awards = computeTriviaAwards({
            game,
            roundState: nextState,
            teams: revealedTeams,
            includeSpicyPrompts: bundle.event.includeSpicyPrompts,
          });
          const visiblePrompts = game.prompts.filter(
            (p) => bundle.event.includeSpicyPrompts || p.tag !== "spicy"
          );
          const ans =
            visiblePrompts[
              nextState.promptIndex % Math.max(1, visiblePrompts.length)
            ]?.answer;
          nextState = {
            ...nextState,
            isRevealed: true,
            correctChoice: ans,
            pointsAwarded:
              Boolean(nextState.pointsAwarded) || awards.length > 0,
            roundEndsAt: null,
            autoAdvanceAt: nextState.autoPilot
              ? new Date(
                  Date.now() + AUTO_PILOT_REVEAL_PAUSE_SECONDS * 1000
                ).toISOString()
              : null,
          };
        } else {
          const res = applyRoundReveal({
            gameSlug: game.slug,
            gameName: game.name,
            roundState: nextState,
            autoAwardPoints: true,
          });
          nextState = res.nextRoundState;
          awards = res.scoreAwards;
        }
      }

      const done = await commit(nextState, awards, revealedNow);
      if (done === "retry") continue;
      return done;
    }

    return {
      ok: false,
      error: "Busy right now — please tap once more!",
      status: 409,
    };
  }

  async advanceGameRound(
    guestId: string,
    input: {
      sessionId: string;
      roundNumber: number;
      phase: "voting" | "revealed" | "last_shot" | "mafia" | "charades" | "trivia";
      manual?: boolean;
    },
    expectedSessionVersion?: number
  ): Promise<
    | { ok: true; noop?: boolean; actionTaken?: "revealed" | "advanced" }
    | { ok: false; error: string; status: number }
  > {
    const eventId = await this.getEventIdFast();
    const cachedGames = this.getCachedGames(eventId);
    const [eventRes, sessionRes, guestsRes, gamesRes] = await Promise.all([
      this.db.from("events").select("*").eq("id", eventId).single(),
      this.db
        .from("game_sessions")
        .select("*")
        .eq("event_id", eventId)
        .eq("status", "active")
        .maybeSingle(),
      this.db.from("event_guests").select("*").eq("event_id", eventId),
      cachedGames
        ? Promise.resolve({ data: null })
        : this.db.from("games").select("*").eq("event_id", eventId),
    ]);
    if (!eventRes.data) {
      return { ok: false, error: "Event not found.", status: 404 };
    }
    const event = mapEvent(eventRes.data);
    const guests = (guestsRes.data ?? []).map(mapGuest);
    const guest = guests.find((g) => g.id === guestId);
    if (!guest) {
      return { ok: false, error: "Guest record not found.", status: 404 };
    }
    if (
      expectedSessionVersion !== undefined &&
      guest.sessionVersion !== expectedSessionVersion
    ) {
      return {
        ok: false,
        error: "Session expired. Please sign in again.",
        status: 401,
      };
    }
    if (!sessionRes.data) {
      return { ok: false, error: "No active game round right now.", status: 404 };
    }
    const session = mapGameSession(sessionRes.data);
    const currentRoundNumber = session.roundState.roundNumber ?? 1;
    if (session.id !== input.sessionId || currentRoundNumber !== input.roundNumber) {
      return { ok: true, noop: true };
    }
    const gamesList = cachedGames ?? (gamesRes.data ?? []).map(mapGame);
    if (!cachedGames) this.setCachedGames(eventId, gamesList);
    const game = gamesList.find((g) => g.id === session.gameId);
    if (!game) {
      return { ok: false, error: "Game not found.", status: 404 };
    }
    const [teams, songs] = await Promise.all([
      game.slug === "charades" || game.slug === "lagos_trivia"
        ? this.loadTeamsForEvent(eventId, guests)
        : Promise.resolve([]),
      game.slug === "who_dropped_track" && input.phase === "revealed"
        ? this.db
            .from("song_submissions")
            .select("*")
            .eq("event_id", eventId)
            .then((r) => (r.data ?? []).map(mapSong))
        : Promise.resolve([]),
    ]);
    const bundle = { event, guests, teams, songs };

    const insertAwards = async (
      awards: Array<{ guestId?: string | null; teamId?: string | null; points: number; note: string }>
    ) => {
      if (awards.length === 0) return;
      await this.db.from("game_scores").insert(
        awards.map((a) => ({
          event_id: eventId,
          session_id: session.id,
          team_id: a.teamId ?? null,
          guest_id: a.guestId ?? null,
          points: a.points,
          note: a.note,
        }))
      );
    };

    if (input.phase === "mafia" && game.slug === "mafia") {
      const mRes = advanceMafiaPhase({
        roundState: session.roundState,
        guests: bundle.guests,
      });
      if (!mRes.changed) return { ok: true, noop: true };
      const won = await this.casUpdateRoundState(
        session.id,
        session.roundState,
        mRes.nextRoundState
      );
      if (!won) return { ok: true, noop: true };
      await Promise.all([
        insertAwards(mRes.scoreAwards),
        this.bumpSyncVersion(eventId),
      ]);
      return { ok: true, actionTaken: "advanced" };
    }

    if (input.phase === "charades" && game.slug === "charades") {
      if (
        !session.roundState.charades?.turnEndsAt ||
        Date.now() + 1500 < Date.parse(session.roundState.charades.turnEndsAt)
      ) {
        return { ok: true, noop: true };
      }
      const revealedTeams = bundle.teams.filter((t) => t.isRevealed);
      const cRes = handleCharadesAction({
        game,
        roundState: session.roundState,
        guestId,
        choice: "charades:timeout",
        teams: revealedTeams,
        guests: bundle.guests,
        includeSpicyPrompts: bundle.event.includeSpicyPrompts,
        fromTimerAdvance: true,
      });
      if (!cRes.ok) return { ok: true, noop: true };
      const won = await this.casUpdateRoundState(
        session.id,
        session.roundState,
        cRes.nextRoundState
      );
      if (!won) return { ok: true, noop: true };
      await this.bumpSyncVersion(eventId);
      return { ok: true, actionTaken: "revealed" };
    }

    if (input.phase === "trivia" && game.slug === "lagos_trivia") {
      const trivia = session.roundState.trivia;
      if (!trivia || trivia.status !== "racing" || !trivia.raceEndsAt) {
        return { ok: true, noop: true };
      }
      if (Date.now() + 1500 < Date.parse(trivia.raceEndsAt)) {
        return { ok: true, noop: true };
      }
      const revealedTeams = bundle.teams.filter((t) => t.isRevealed);
      const fin = finalizeTriviaRace({
        roundState: session.roundState,
        teams: revealedTeams,
      });
      const won = await this.casUpdateRoundState(
        session.id,
        session.roundState,
        fin.nextRoundState
      );
      if (!won) return { ok: true, noop: true };
      await Promise.all([
        insertAwards(fin.scoreAwards),
        this.bumpSyncVersion(eventId),
      ]);
      return { ok: true, actionTaken: "revealed" };
    }

    if (!isAutoPilotVotingGame(game.slug)) {
      return {
        ok: false,
        error: "This game does not use Auto-Pilot rounds.",
        status: 400,
      };
    }

    if (input.phase === "last_shot" && game.slug === "impostor") {
      if (session.roundState.impostorPhase !== "last_shot") {
        return { ok: true, noop: true };
      }
      const endsMs = session.roundState.roundEndsAt
        ? Date.parse(session.roundState.roundEndsAt)
        : NaN;
      if (!Number.isNaN(endsMs) && Date.now() + 1500 < endsMs) {
        return { ok: false, error: "Last-Shot timer is still active.", status: 409 };
      }
      const res = resolveImpostorLastShotPhase({
        gameName: game.name,
        roundState: session.roundState,
      });
      const won = await this.casUpdateRoundState(
        session.id,
        session.roundState,
        res.nextRoundState
      );
      if (!won) return { ok: true, noop: true };
      await Promise.all([
        insertAwards(res.scoreAwards),
        this.bumpSyncVersion(eventId),
      ]);
      return { ok: true, actionTaken: "revealed" };
    }

    if (input.phase === "voting") {
      if (
        session.roundState.isRevealed ||
        session.roundState.impostorPhase === "last_shot"
      ) {
        return { ok: true, noop: true };
      }
      if (
        !shouldAutoRevealRound({
          gameSlug: game.slug,
          roundState: session.roundState,
          guests: bundle.guests,
          nowMs: Date.now() + 1500,
        })
      ) {
        return { ok: false, error: "Voting round is still active.", status: 409 };
      }

      let nextRoundState = session.roundState;
      let awardsToInsert: Array<{ guestId?: string | null; teamId?: string | null; points: number; note: string }> = [];
      if (game.slug === "impostor") {
        const res = resolveImpostorVotePhase({
          gameName: game.name,
          roundState: session.roundState,
        });
        nextRoundState = res.nextRoundState;
        awardsToInsert = res.scoreAwards;
      } else if (game.slug === "lagos_trivia") {
        const revealedTeams = bundle.teams.filter((t) => t.isRevealed);
        const awards = computeTriviaAwards({
          game,
          roundState: session.roundState,
          teams: revealedTeams,
          includeSpicyPrompts: bundle.event.includeSpicyPrompts,
        });
        const visiblePrompts = game.prompts.filter(
          (p) => bundle.event.includeSpicyPrompts || p.tag !== "spicy"
        );
        const ans =
          visiblePrompts[
            session.roundState.promptIndex % Math.max(1, visiblePrompts.length)
          ]?.answer;
        nextRoundState = {
          ...session.roundState,
          isRevealed: true,
          correctChoice: ans,
          pointsAwarded:
            Boolean(session.roundState.pointsAwarded) || awards.length > 0,
          roundEndsAt: null,
          autoAdvanceAt: session.roundState.autoPilot
            ? new Date(
                Date.now() + AUTO_PILOT_REVEAL_PAUSE_SECONDS * 1000
              ).toISOString()
            : null,
        };
        awardsToInsert = awards;
      } else {
        const res = applyRoundReveal({
          gameSlug: game.slug,
          gameName: game.name,
          roundState: session.roundState,
          autoAwardPoints: true,
        });
        nextRoundState = res.nextRoundState;
        awardsToInsert = res.scoreAwards;
      }

      const won = await this.casUpdateRoundState(
        session.id,
        session.roundState,
        nextRoundState
      );
      if (!won) return { ok: true, noop: true };
      await Promise.all([
        insertAwards(awardsToInsert),
        this.bumpSyncVersion(eventId),
      ]);
      void this.logActivity(
        eventId,
        "system",
        "Auto-Pilot",
        "game_round_auto_revealed",
        {
          game: game.name,
          roundNumber: nextRoundState.roundNumber ?? 1,
        }
      ).catch(() => {});
      return { ok: true, actionTaken: "revealed" };
    }

    if (!session.roundState.isRevealed) {
      return {
        ok: false,
        error: "Round results must be revealed before advancing.",
        status: 409,
      };
    }
    if (!session.roundState.autoPilot) {
      return {
        ok: false,
        error: "Auto-Pilot is paused — waiting for host.",
        status: 409,
      };
    }
    if (!canAutoAdvanceRevealedRound(session.roundState)) {
      return {
        ok: false,
        error: "Hold on — next round starts when the countdown finishes.",
        status: 409,
      };
    }

    const nextState = buildNextPromptRoundState({
      game,
      currentRoundState: session.roundState,
      guests: bundle.guests,
      songs: bundle.songs,
      includeSpicyPrompts: bundle.event.includeSpicyPrompts,
      delta: 1,
    });

    const won = await this.casUpdateRoundState(
      session.id,
      session.roundState,
      nextState
    );
    if (!won) return { ok: true, noop: true };
    await this.bumpSyncVersion(eventId);
    void this.logActivity(
      eventId,
      "guest",
      guest.displayName,
      "game_round_advanced",
      {
        game: game.name,
        roundNumber: nextState.roundNumber ?? 1,
        manual: Boolean(input.manual),
      }
    ).catch(() => {});
    return { ok: true, actionTaken: "advanced" };
  }

  async startGameAsGuest(
    guestId: string,
    gameId: string
  ): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
    const event = await this.getPrimaryEvent();
    const [guestRes, activeRes, gameRes] = await Promise.all([
      this.db
        .from("event_guests")
        .select("*")
        .eq("id", guestId)
        .eq("event_id", event.id)
        .maybeSingle(),
      this.db
        .from("game_sessions")
        .select("id")
        .eq("event_id", event.id)
        .eq("status", "active")
        .maybeSingle(),
      this.db
        .from("games")
        .select("*")
        .eq("id", gameId)
        .eq("event_id", event.id)
        .maybeSingle(),
    ]);
    if (!guestRes.data) {
      return { ok: false, error: "Guest record not found.", status: 404 };
    }
    if (event.activeStageKey === "before_arrival") {
      return {
        ok: false,
        error: "Games unlock live on Dec 23!",
        status: 403,
      };
    }
    if (activeRes.data) {
      return {
        ok: false,
        error: "A game is already live right now.",
        status: 409,
      };
    }
    if (!gameRes.data) {
      return { ok: false, error: "Game not found.", status: 404 };
    }
    const guest = mapGuest(guestRes.data);
    if (!guest.checkedInAt) {
      return {
        ok: false,
        error: "Check in at Ndubuisi Kanu Park first to start a game!",
        status: 403,
      };
    }
    const game = mapGame(gameRes.data);
    if (game.slug === "charades" || game.slug === "lagos_trivia") {
      const [allGuestsRes] = await Promise.all([
        this.db.from("event_guests").select("*").eq("event_id", event.id),
      ]);
      const allGuests = (allGuestsRes.data ?? []).map(mapGuest);
      const activeRevealedTeams = (
        await this.loadTeamsForEvent(event.id, allGuests)
      ).filter((t) => t.isRevealed && t.members.length > 0);
      if (activeRevealedTeams.length === 0) {
        return {
          ok: false,
          error: "Reveal permanent Teams first before starting a team game!",
          status: 409,
        };
      }
    }
    await this.mutateGameSession(guest.displayName, {
      action: "start",
      gameId,
      autoPilot: isAutoPilotVotingGame(game.slug),
    });
    return { ok: true };
  }

  async mutateGameSession(
    adminName: string,
    input: GameSessionActionInput
  ): Promise<void> {
    const event = await this.getPrimaryEvent();
    const eventId = event.id;
    const now = new Date().toISOString();

    if (input.action === "start") {
      const [gameRes, guestsRes] = await Promise.all([
        this.db
          .from("games")
          .select("*")
          .eq("id", input.gameId)
          .eq("event_id", eventId)
          .maybeSingle(),
        this.db.from("event_guests").select("*").eq("event_id", eventId),
      ]);
      if (!gameRes.data) throw new Error("Game not found");
      const game = mapGame(gameRes.data);
      const guests = (guestsRes.data ?? []).map(mapGuest);
      const songs =
        game.slug === "who_dropped_track"
          ? await this.db
              .from("song_submissions")
              .select("*")
              .eq("event_id", eventId)
              .then((r) => (r.data ?? []).map(mapSong))
          : [];

      const checkedIn = guests.filter((g) => Boolean(g.checkedInAt));
      const defaultSpotlight = (checkedIn[0] ?? guests[0])?.id;
      const wsi =
        game.slug === "who_said_it"
          ? pickWhoSaidItFact(guests, undefined, game.prompts)
          : null;
      const checkedInIds = new Set(checkedIn.map((g) => g.id));
      const wdt =
        game.slug === "who_dropped_track"
          ? pickWhoDroppedTrack(
              songs,
              undefined,
              undefined,
              checkedInIds.size > 0 ? checkedInIds : undefined
            )
          : null;
      const roles =
        game.slug === "mafia" ? dealMafiaRoles(guests) : undefined;
      const mafia =
        game.slug === "mafia" && roles
          ? initMafiaState(guests, roles)
          : undefined;
      const startVisiblePrompts = game.prompts.filter(
        (p) => event.includeSpicyPrompts || p.tag !== "spicy"
      );
      const impostorPrompt =
        game.slug === "impostor"
          ? startVisiblePrompts[0] ?? game.prompts[0]
          : undefined;
      const impostorTopic = impostorPrompt?.text;
      const impostorCategoryHint = impostorPrompt?.categoryHint;
      const impostorIds =
        game.slug === "impostor" ? dealImpostors(guests) : undefined;

      const autoPilot = input.autoPilot ?? isAutoPilotVotingGame(game.slug);
      const timers = buildNextRoundTimers(game.slug, autoPilot);
      const revealedTeams =
        game.slug === "charades"
          ? (await this.loadTeamsForEvent(eventId, guests)).filter(
              (t) => t.isRevealed
            )
          : [];
      const charadesInit =
        game.slug === "charades"
          ? initCharadesState(startVisiblePrompts.length, revealedTeams)
          : undefined;
      const firstCharadesTeam = revealedTeams.find((t) => t.members.length > 0);
      const initialPromptIdx = charadesInit
        ? getCharadesCurrentPromptIndex(
            charadesInit,
            firstCharadesTeam?.id ?? null,
            0
          )
        : 0;

      const roundState: GameRoundState = {
        roundNumber: 1,
        promptIndex: initialPromptIdx,
        spotlightGuestId:
          game.slug === "two_truths" ? defaultSpotlight : undefined,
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
        isRevealed: false,
        pointsAwarded: false,
        responses: {},
        rolesByGuestId: roles,
        mafia,
        charades: charadesInit,
        trivia:
          game.slug === "lagos_trivia" ? initTriviaRaceState() : undefined,
        impostorTopic,
        impostorCategoryHint,
        impostorIds,
        impostorPhase: game.slug === "impostor" ? "voting" : undefined,
        nextRoundReadyIds: [],
        usedQuotes: wsi ? [wsi.quote] : undefined,
        usedSongIds: wdt ? [wdt.songId] : undefined,
        ...timers,
      };

      await this.db
        .from("game_sessions")
        .update({ status: "completed", ended_at: now })
        .eq("event_id", eventId)
        .eq("status", "active");
      await this.db.from("game_sessions").insert({
        event_id: eventId,
        game_id: game.id,
        status: "active",
        winner_summary: "",
        round_state: roundState,
        started_at: now,
      });
      await this.bumpSyncVersion(eventId);
      void this.logActivity(eventId, "admin", adminName, "game_started", {
        game: game.name,
        autoPilot: timers.autoPilot,
      }).catch(() => {});
      return;
    }

    const [sessionRes, guestsRes] = await Promise.all([
      this.db
        .from("game_sessions")
        .select("*")
        .eq("event_id", eventId)
        .eq("status", "active")
        .maybeSingle(),
      this.db.from("event_guests").select("*").eq("event_id", eventId),
    ]);
    if (!sessionRes.data) throw new Error("No active game session.");
    const session = mapGameSession(sessionRes.data);
    const guests = (guestsRes.data ?? []).map(mapGuest);
    const { data: gameRow } = await this.db
      .from("games")
      .select("*")
      .eq("id", session.gameId)
      .maybeSingle();
    const game = gameRow ? mapGame(gameRow) : null;
    const songs =
      game?.slug === "who_dropped_track"
        ? await this.db
            .from("song_submissions")
            .select("*")
            .eq("event_id", eventId)
            .then((r) => (r.data ?? []).map(mapSong))
        : [];
    const bundle = { event, guests, songs };

    let nextState = { ...session.roundState };

    if (input.action === "next_prompt" || input.action === "prev_prompt") {
      if (!game) throw new Error("Game not found.");
      nextState = buildNextPromptRoundState({
        game,
        currentRoundState: session.roundState,
        guests: bundle.guests,
        songs: bundle.songs,
        includeSpicyPrompts: bundle.event.includeSpicyPrompts,
        delta: input.action === "next_prompt" ? 1 : -1,
      });
    } else if (input.action === "edit_prompt") {
      if (game?.slug === "impostor") {
        nextState.impostorTopic = input.customPromptText.trim();
      } else {
        nextState.customPromptText = input.customPromptText.trim();
      }
      if (input.customOptionA !== undefined)
        nextState.customOptionA = input.customOptionA.trim();
      if (input.customOptionB !== undefined)
        nextState.customOptionB = input.customOptionB.trim();
    } else if (input.action === "set_spotlight") {
      const timers = buildNextRoundTimers(
        game?.slug ?? "",
        Boolean(session.roundState.autoPilot)
      );
      nextState = {
        ...nextState,
        roundNumber: (session.roundState.roundNumber ?? 1) + 1,
        spotlightGuestId: input.guestId,
        speakerLieChoice: undefined,
        isRevealed: false,
        pointsAwarded: false,
        correctChoice: undefined,
        responses: {},
        nextRoundReadyIds: [],
        ...timers,
      };
    } else if (input.action === "reveal_round") {
      if (game?.slug === "lagos_trivia") {
        const revealedTeams = (
          await this.loadTeamsForEvent(eventId, bundle.guests)
        ).filter((t) => t.isRevealed);
        if (session.roundState.trivia?.status !== undefined) {
          const fin = finalizeTriviaRace({
            roundState: session.roundState,
            teams: revealedTeams,
          });
          nextState = fin.nextRoundState;
          if (fin.scoreAwards.length > 0) {
            await this.db.from("game_scores").insert(
              fin.scoreAwards.map((a) => ({
                event_id: eventId,
                session_id: session.id,
                team_id: a.teamId ?? null,
                guest_id: a.guestId ?? null,
                points: a.points,
                note: a.note,
              }))
            );
          }
        } else {
          const visiblePrompts = game.prompts.filter(
            (p) => bundle.event.includeSpicyPrompts || p.tag !== "spicy"
          );
          const ans =
            input.correctChoice ??
            visiblePrompts[
              session.roundState.promptIndex % Math.max(1, visiblePrompts.length)
            ]?.answer;
          const awards = input.autoAwardPoints
            ? computeTriviaAwards({
                game,
                roundState: session.roundState,
                teams: revealedTeams,
                includeSpicyPrompts: bundle.event.includeSpicyPrompts,
              })
            : [];
          nextState = {
            ...session.roundState,
            isRevealed: true,
            correctChoice: ans,
            pointsAwarded:
              Boolean(session.roundState.pointsAwarded) || awards.length > 0,
            roundEndsAt: null,
            autoAdvanceAt: session.roundState.autoPilot
              ? new Date(
                  Date.now() + getRevealPauseSeconds(game.slug) * 1000
                ).toISOString()
              : null,
          };
          if (awards.length > 0) {
            await this.db.from("game_scores").insert(
              awards.map((a) => ({
                event_id: eventId,
                session_id: session.id,
                team_id: a.teamId ?? null,
                guest_id: a.guestId ?? null,
                points: a.points,
                note: a.note,
              }))
            );
          }
        }
      } else {
        const { nextRoundState, scoreAwards } = applyRoundReveal({
          gameSlug: game?.slug ?? "",
          gameName: game?.name ?? "Game",
          roundState: session.roundState,
          correctChoiceOverride: input.correctChoice,
          autoAwardPoints: Boolean(input.autoAwardPoints),
        });
        nextState = nextRoundState;
        if (scoreAwards.length > 0) {
          await this.db.from("game_scores").insert(
            scoreAwards.map((a) => ({
              event_id: eventId,
              session_id: session.id,
              guest_id: a.guestId,
              points: a.points,
              note: a.note,
            }))
          );
        }
      }
      void this.logActivity(
        eventId,
        "admin",
        adminName,
        "game_round_revealed",
        { game: game?.name ?? "" }
      ).catch(() => {});
    } else if (input.action === "hide_round") {
      nextState.isRevealed = false;
      nextState.roundEndsAt = null;
      nextState.autoAdvanceAt = null;
      nextState.nextRoundReadyIds = [];
    } else if (input.action === "deal_roles") {
      if (game?.slug === "impostor") {
        const timers = buildNextRoundTimers(
          "impostor",
          Boolean(session.roundState.autoPilot)
        );
        nextState = {
          ...nextState,
          roundNumber: (session.roundState.roundNumber ?? 1) + 1,
          impostorIds: dealImpostors(bundle.guests),
          impostorPhase: "voting",
          impostorCaughtIds: undefined,
          impostorLastShotVotes: undefined,
          responses: {},
          nextRoundReadyIds: [],
          isRevealed: false,
          pointsAwarded: false,
          ...timers,
        };
        await this.logActivity(eventId, "admin", adminName, "impostors_dealt");
      } else {
        const newRoles = dealMafiaRoles(bundle.guests);
        nextState.roundNumber = (session.roundState.roundNumber ?? 1) + 1;
        nextState.rolesByGuestId = newRoles;
        nextState.mafia = initMafiaState(bundle.guests, newRoles);
        nextState.responses = {};
        nextState.nextRoundReadyIds = [];
        nextState.isRevealed = false;
        nextState.pointsAwarded = false;
        await this.logActivity(eventId, "admin", adminName, "mafia_roles_dealt");
      }
    } else if (input.action === "set_autopilot") {
      const isVoting = Boolean(game && isAutoPilotVotingGame(game.slug));
      nextState.autoPilot = input.autoPilot;
      if (input.autoPilot && isVoting) {
        if (!session.roundState.isRevealed) {
          nextState.roundEndsAt = new Date(
            Date.now() + getVoteDurationSeconds(game?.slug ?? "") * 1000
          ).toISOString();
          nextState.autoAdvanceAt = null;
        } else {
          nextState.roundEndsAt = null;
          nextState.autoAdvanceAt = usesManualReadyNext(game?.slug ?? "")
            ? null
            : new Date(
                Date.now() + getRevealPauseSeconds(game?.slug ?? "") * 1000
              ).toISOString();
        }
      } else {
        nextState.roundEndsAt = null;
        nextState.autoAdvanceAt = null;
      }
      await this.logActivity(
        eventId,
        "admin",
        adminName,
        "game_autopilot_toggled",
        { game: game?.name ?? "", autoPilot: input.autoPilot }
      );
    } else if (input.action === "complete") {
      await this.db
        .from("game_sessions")
        .update({
          status: "completed",
          ended_at: now,
          winner_summary: input.winnerSummary?.trim() ?? "",
        })
        .eq("id", session.id);
      await this.logActivity(eventId, "admin", adminName, "game_completed", {
        game: game?.name ?? "",
      });
      await this.bumpSyncVersion(eventId);
      return;
    }

    await this.db
      .from("game_sessions")
      .update({ round_state: nextState })
      .eq("id", session.id);
    await this.bumpSyncVersion(eventId);
  }

  async createPoll(
    adminName: string,
    input: { question: string; options: string[]; hideResultsUntilClosed: boolean }
  ): Promise<void> {
    const event = await this.getPrimaryEvent();
    const { data: poll } = await this.db
      .from("polls")
      .insert({
        event_id: event.id,
        question: input.question.trim(),
        status: "open",
        hide_results_until_closed: input.hideResultsUntilClosed,
        results_revealed: false,
      })
      .select("*")
      .single();
    if (poll) {
      await this.db.from("poll_options").insert(
        input.options.map((label, idx) => ({
          event_id: event.id,
          poll_id: poll.id,
          label: label.trim(),
          sort_order: idx + 1,
        }))
      );
    }
    await this.logActivity(event.id, "admin", adminName, "poll_created", {
      question: input.question.trim(),
    });
    await this.bumpSyncVersion(event.id);
  }

  async mutatePoll(
    adminName: string,
    pollId: string,
    input: PollActionInput
  ): Promise<void> {
    const { data: poll } = await this.db
      .from("polls")
      .select("*")
      .eq("id", pollId)
      .single();
    if (!poll) throw new Error("Poll not found");
    const updates: Record<string, unknown> = {};
    if (input.action === "open" || input.action === "reopen")
      updates.status = "open";
    else if (input.action === "close") updates.status = "closed";
    else if (input.action === "cancel") updates.status = "cancelled";
    else if (input.action === "reveal_results") updates.results_revealed = true;
    else if (input.action === "hide_results") updates.results_revealed = false;

    await this.db.from("polls").update(updates).eq("id", pollId);
    await this.logActivity(
      poll.event_id,
      "admin",
      adminName,
      `poll_${input.action}`,
      { question: poll.question }
    );
    await this.bumpSyncVersion(poll.event_id);
  }

  async deletePoll(adminName: string, pollId: string): Promise<void> {
    const event = await this.getPrimaryEvent();
    await this.db.from("polls").delete().eq("id", pollId);
    await this.logActivity(event.id, "admin", adminName, "poll_deleted", {
      pollId,
    });
    await this.bumpSyncVersion(event.id);
  }

  async submitPollVote(
    guestId: string,
    pollId: string,
    optionId: string
  ): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
    const { data: poll } = await this.db
      .from("polls")
      .select("*")
      .eq("id", pollId)
      .maybeSingle();
    if (!poll || poll.status !== "open") {
      return { ok: false, error: "This poll is not open for voting.", status: 403 };
    }
    const { data: option } = await this.db
      .from("poll_options")
      .select("id")
      .eq("id", optionId)
      .eq("poll_id", pollId)
      .maybeSingle();
    if (!option) {
      return { ok: false, error: "Invalid poll option.", status: 400 };
    }
    const { error } = await this.db.from("votes").insert({
      event_id: poll.event_id,
      poll_id: pollId,
      option_id: optionId,
      guest_id: guestId,
    });
    if (error) {
      return {
        ok: false,
        error: "You already locked in your vote for this poll.",
        status: 409,
      };
    }
    await this.bumpSyncVersion(poll.event_id);
    return { ok: true };
  }

  async awardScore(
    adminName: string,
    input: {
      teamId?: string;
      guestId?: string;
      points: number;
      note: string;
      sessionId?: string;
    }
  ): Promise<void> {
    const event = await this.getPrimaryEvent();
    await this.db.from("game_scores").insert({
      event_id: event.id,
      session_id: input.sessionId ?? null,
      team_id: input.teamId ?? null,
      guest_id: input.guestId ?? null,
      points: input.points,
      note: input.note.trim(),
    });
    await this.logActivity(event.id, "admin", adminName, "score_awarded", {
      points: input.points,
      note: input.note.trim(),
    });
    await this.bumpSyncVersion(event.id);
  }

  async deleteScore(adminName: string, scoreId: string): Promise<void> {
    const event = await this.getPrimaryEvent();
    await this.db.from("game_scores").delete().eq("id", scoreId);
    await this.logActivity(event.id, "admin", adminName, "score_deleted", {
      scoreId,
    });
    await this.bumpSyncVersion(event.id);
  }

  async createAward(
    adminName: string,
    input: { title: string; description: string }
  ): Promise<void> {
    const event = await this.getPrimaryEvent();
    const { data: existing } = await this.db
      .from("awards")
      .select("sort_order")
      .eq("event_id", event.id);
    const maxOrder = (existing ?? []).reduce(
      (max, a) => Math.max(max, Number(a.sort_order ?? 0)),
      0
    );
    await this.db.from("awards").insert({
      event_id: event.id,
      title: input.title.trim(),
      description: input.description.trim(),
      sort_order: maxOrder + 1,
    });
    await this.logActivity(event.id, "admin", adminName, "award_created", {
      title: input.title.trim(),
    });
    await this.bumpSyncVersion(event.id);
  }

  async mutateAward(
    adminName: string,
    awardId: string,
    input: AwardActionInput
  ): Promise<void> {
    const bundle = await this.loadFullBundle();
    const eventId = bundle.event.id;

    const pickTopNominee = (id: string): string | null => {
      const tally = new Map<string, number>();
      for (const v of bundle.awardVotes) {
        if (v.awardId === id) {
          tally.set(v.nomineeGuestId, (tally.get(v.nomineeGuestId) ?? 0) + 1);
        }
      }
      return [...tally.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
    };

    if (input.action === "reveal_all") {
      for (const a of bundle.awards) {
        const winnerId = a.winnerGuestId ?? pickTopNominee(a.id);
        await this.db
          .from("awards")
          .update({ winner_guest_id: winnerId, is_revealed: true })
          .eq("id", a.id);
      }
      await this.logActivity(eventId, "admin", adminName, "all_awards_revealed");
      await this.bumpSyncVersion(eventId);
      return;
    }

    const award = bundle.awards.find((a) => a.id === awardId);
    if (!award) throw new Error("Award not found");

    const updates: Record<string, unknown> = {};
    if (input.action === "set_winner") updates.winner_guest_id = input.guestId;
    else if (input.action === "reveal") {
      updates.winner_guest_id = award.winnerGuestId ?? pickTopNominee(award.id);
      updates.is_revealed = true;
      await this.logActivity(eventId, "admin", adminName, "award_revealed", {
        title: award.title,
      });
    } else if (input.action === "hide") updates.is_revealed = false;
    else if (input.action === "edit") {
      updates.title = input.title.trim();
      updates.description = input.description.trim();
    }
    await this.db.from("awards").update(updates).eq("id", awardId);
    await this.bumpSyncVersion(eventId);
  }

  async deleteAward(adminName: string, awardId: string): Promise<void> {
    const event = await this.getPrimaryEvent();
    await this.db.from("awards").delete().eq("id", awardId);
    await this.logActivity(event.id, "admin", adminName, "award_deleted", {
      awardId,
    });
    await this.bumpSyncVersion(event.id);
  }

  async submitAwardVote(
    guestId: string,
    awardId: string,
    nomineeGuestId: string
  ): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
    const event = await this.getPrimaryEvent();
    if (!event.awardsVotingOpen) {
      return {
        ok: false,
        error: "Awards voting has not been opened by the organiser.",
        status: 403,
      };
    }
    await this.db.from("award_votes").upsert(
      {
        event_id: event.id,
        award_id: awardId,
        voter_guest_id: guestId,
        nominee_guest_id: nomineeGuestId,
      },
      { onConflict: "award_id,voter_guest_id" }
    );
    await this.bumpSyncVersion(event.id);
    return { ok: true };
  }
}
