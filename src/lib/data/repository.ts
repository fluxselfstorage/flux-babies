import type {
  AdminDashboardDTO,
  Announcement,
  ContributionStatus,
  EventConfig,
  GuestAdminDTO,
  GuestDashboardDTO,
  GuestRecord,
  InvitePreviewDTO,
  PublicEventOverviewDTO,
  RsvpStatus,
  SongCategory,
  SongStatus,
  StageKey,
  SurpriseCategory,
  SurpriseRecord,
  SurpriseTargetType,
} from "@/lib/types";

export interface EventUpdatePatch {
  activeStageKey?: StageKey;
  checkInOpen?: boolean;
  screenDownActive?: boolean;
  screenDownTitle?: string;
  screenDownInstructions?: string;
  playlistSubmissionsOpen?: boolean;
  maxSongsPerGuest?: number;
  spotifyPlaylistUrl?: string;
  dressCode?: string;
  contributionBankName?: string;
  contributionAccountNumber?: string;
  contributionAccountName?: string;
  contributionAmountNote?: string;
  parkSpotNote?: string;
  parkSpotMapUrl?: string;
  bringChecklist?: string[];
  sharedAlbumUrl?: string;
  includeSpicyPrompts?: boolean;
  leaderboardVisible?: boolean;
  awardsVotingOpen?: boolean;
  regenerateGateCode?: boolean;
  stageUpdate?: {
    stageKey: StageKey;
    title?: string;
    subtitle?: string;
    instructions?: string;
    scheduledTime?: string;
  };
}

export interface CreateGuestInput {
  displayName: string;
  rsvpStatus?: RsvpStatus;
  contributionStatus?: ContributionStatus;
  contributionAmount?: number;
  contributionNote?: string;
}

export interface UpdateGuestAdminInput {
  displayName?: string;
  rsvpStatus?: RsvpStatus;
  contributionStatus?: ContributionStatus;
  contributionAmount?: number;
  contributionNote?: string;
  checkedIn?: boolean;
  nickname?: string;
  nicknameDraft?: string;
  secretMission?: string;
  secretMissionDraft?: string;
  missionLocked?: boolean;
  regeneratePin?: boolean;
}

export type TeamActionInput =
  | { action: "generate_draft"; teamCount: number }
  | { action: "reroll_unlocked" }
  | { action: "toggle_lock"; guestId: string }
  | { action: "rename_team"; teamId: string; name: string }
  | { action: "drop_latecomer"; guestId: string }
  | { action: "reveal" }
  | { action: "hide" };

export type PairingActionInput =
  | { action: "generate_draft"; groupSize: number; label?: string }
  | { action: "reroll" }
  | { action: "reveal"; roundId?: string }
  | { action: "hide"; roundId?: string };

export type MissionActionInput =
  | { action: "generate_drafts" }
  | { action: "reroll_unlocked_drafts" }
  | { action: "toggle_lock"; guestId: string }
  | { action: "reveal_drafts" }
  | { action: "add_pool_item"; pool: "mission" | "nickname"; text: string }
  | { action: "delete_pool_item"; pool: "mission" | "nickname"; itemId: string };

export interface CreateSurpriseInput {
  title: string;
  prompt: string;
  category: SurpriseCategory;
  targetType: SurpriseTargetType;
  scheduledFor?: string | null;
}

export type SurpriseActionInput =
  | { action: "trigger" }
  | { action: "complete" }
  | { action: "cancel" }
  | { action: "schedule"; scheduledFor: string }
  | {
      action: "edit";
      title?: string;
      prompt?: string;
      category?: SurpriseCategory;
      targetType?: SurpriseTargetType;
    };

export type GameSessionActionInput =
  | { action: "start"; gameId: string; autoPilot?: boolean }
  | { action: "next_prompt" }
  | { action: "prev_prompt" }
  | {
      action: "edit_prompt";
      customPromptText: string;
      customOptionA?: string;
      customOptionB?: string;
    }
  | { action: "set_spotlight"; guestId: string }
  | {
      action: "reveal_round";
      correctChoice?: string;
      autoAwardPoints?: boolean;
    }
  | { action: "hide_round" }
  | { action: "deal_roles" }
  | { action: "set_autopilot"; autoPilot: boolean }
  | { action: "complete"; winnerSummary?: string };

export type PollActionInput =
  | { action: "open" }
  | { action: "close" }
  | { action: "reopen" }
  | { action: "cancel" }
  | { action: "reveal_results" }
  | { action: "hide_results" };

export type AwardActionInput =
  | { action: "set_winner"; guestId: string | null }
  | { action: "reveal" }
  | { action: "hide" }
  | { action: "reveal_all" }
  | { action: "edit"; title: string; description: string };

export interface EventRepository {
  readonly mode: "demo" | "supabase";

  getPublicOverview(): Promise<PublicEventOverviewDTO>;

  getInvitePreview(inviteCode: string): Promise<InvitePreviewDTO | null>;

  getInvitePreviewByGuestId(guestId: string): Promise<InvitePreviewDTO | null>;

  verifyVenueGate(
    gateCode: string
  ): Promise<
    | {
        ok: true;
        uncheckedGuests: Array<{ id: string; displayName: string }>;
      }
    | { ok: false; error: string; status: number }
  >;

  authenticateGuestByInviteCode(
    inviteCode: string
  ): Promise<{ guest: GuestRecord; event: EventConfig } | null>;

  authenticateGuestByPin(
    guestId: string,
    pinCode: string
  ): Promise<{ guest: GuestRecord; event: EventConfig } | null>;

  getGuestById(guestId: string): Promise<GuestRecord | null>;

  getGuestDashboard(guestId: string): Promise<GuestDashboardDTO | null>;

  getGuestDashboardForSession(params: {
    guestId: string;
    sessionVersion: number;
    ifNoneMatchSyncVersion?: number;
    isBackgroundPoll?: boolean;
  }): Promise<
    | { status: "ok"; dashboard: GuestDashboardDTO; syncVersion: number }
    | { status: "not_modified"; syncVersion: number }
    | { status: "unauthorized" }
  >;

  updateGuestRsvp(
    guestId: string,
    rsvpStatus: RsvpStatus,
    funFact?: string
  ): Promise<void>;

  checkinGuestAtVenue(
    guestId: string,
    gateCode: string
  ): Promise<{ ok: true; guest: GuestRecord } | { ok: false; error: string; status: number }>;

  toggleGuestMission(guestId: string): Promise<boolean>;

  submitSong(
    guestId: string,
    input: {
      title: string;
      artist: string;
      spotifyUrl: string;
      spotifyTrackId?: string;
      artworkUrl?: string;
      category: SongCategory;
    }
  ): Promise<{ ok: true; id: string } | { ok: false; error: string; status: number }>;

  getAdminDashboard(admin: {
    email: string;
    displayName: string;
  }): Promise<AdminDashboardDTO>;

  updateEvent(adminName: string, patch: EventUpdatePatch): Promise<EventConfig>;

  createAnnouncement(
    adminName: string,
    input: { title: string; body: string; isPinned: boolean }
  ): Promise<Announcement>;

  togglePinAnnouncement(adminName: string, id: string): Promise<void>;

  deleteAnnouncement(adminName: string, id: string): Promise<void>;

  createGuest(
    adminName: string,
    input: CreateGuestInput
  ): Promise<{ guest: GuestAdminDTO; oneTimePin: string }>;

  updateGuestAdmin(
    adminName: string,
    guestId: string,
    input: UpdateGuestAdminInput
  ): Promise<{ guest: GuestAdminDTO; oneTimePin?: string }>;

  deleteGuest(adminName: string, guestId: string): Promise<void>;

  mergeGuests(
    adminName: string,
    sourceGuestId: string,
    targetGuestId: string
  ): Promise<GuestAdminDTO>;

  mutateTeams(adminName: string, input: TeamActionInput): Promise<void>;

  mutatePairings(adminName: string, input: PairingActionInput): Promise<void>;

  mutateMissions(adminName: string, input: MissionActionInput): Promise<void>;

  createSurprise(
    adminName: string,
    input: CreateSurpriseInput
  ): Promise<SurpriseRecord>;

  mutateSurprise(
    adminName: string,
    surpriseId: string,
    input: SurpriseActionInput
  ): Promise<SurpriseRecord>;

  deleteSurprise(adminName: string, surpriseId: string): Promise<void>;

  moderateSong(
    adminName: string,
    songId: string,
    status: SongStatus
  ): Promise<void>;

  deleteSong(adminName: string, songId: string): Promise<void>;

  getApprovedSpotifySyncPayload(): Promise<{
    playlistUrl: string;
    trackIds: string[];
  }>;

  submitGameResponse(
    guestId: string,
    choice: string,
    expectedSessionVersion?: number
  ): Promise<{ ok: true } | { ok: false; error: string; status: number }>;

  advanceGameRound(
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
  >;

  startGameAsGuest(
    guestId: string,
    gameId: string
  ): Promise<{ ok: true } | { ok: false; error: string; status: number }>;

  mutateGameSession(
    adminName: string,
    input: GameSessionActionInput
  ): Promise<void>;

  createPoll(
    adminName: string,
    input: { question: string; options: string[]; hideResultsUntilClosed: boolean }
  ): Promise<void>;

  mutatePoll(
    adminName: string,
    pollId: string,
    input: PollActionInput
  ): Promise<void>;

  deletePoll(adminName: string, pollId: string): Promise<void>;

  submitPollVote(
    guestId: string,
    pollId: string,
    optionId: string
  ): Promise<{ ok: true } | { ok: false; error: string; status: number }>;

  awardScore(
    adminName: string,
    input: {
      teamId?: string;
      guestId?: string;
      points: number;
      note: string;
      sessionId?: string;
    }
  ): Promise<void>;

  deleteScore(adminName: string, scoreId: string): Promise<void>;

  createAward(
    adminName: string,
    input: { title: string; description: string }
  ): Promise<void>;

  mutateAward(
    adminName: string,
    awardId: string,
    input: AwardActionInput
  ): Promise<void>;

  deleteAward(adminName: string, awardId: string): Promise<void>;

  submitAwardVote(
    guestId: string,
    awardId: string,
    nomineeGuestId: string
  ): Promise<{ ok: true } | { ok: false; error: string; status: number }>;

  resetDemo?(): Promise<void>;
}
