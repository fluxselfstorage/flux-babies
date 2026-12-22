export type StageKey =
  | "before_arrival"
  | "check_in"
  | "introductions"
  | "food"
  | "team_reveal"
  | "games"
  | "awards"
  | "closing";

export type RsvpStatus = "pending" | "going" | "maybe" | "not_going";
export type ContributionStatus = "unpaid" | "partial" | "paid";
export type SongCategory =
  | "arrival"
  | "food"
  | "games"
  | "throwbacks"
  | "wind_down";
export type SongStatus = "pending" | "approved" | "rejected";
export type SurpriseCategory =
  | "icebreaker"
  | "swap"
  | "mystery"
  | "music"
  | "challenge";
export type SurpriseTargetType = "all" | "random_guest" | "random_pair";
export type SurpriseStatus =
  | "draft"
  | "scheduled"
  | "active"
  | "completed"
  | "cancelled";

export interface EventConfig {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  eventDate: string;
  venueName: string;
  venueAddress: string;
  venueMapsUrl: string;
  venueGateCode: string;
  parkSpotNote: string;
  parkSpotMapUrl: string;
  bringChecklist: string[];
  sharedAlbumUrl: string;
  activeStageKey: StageKey;
  checkInOpen: boolean;
  includeSpicyPrompts: boolean;
  leaderboardVisible: boolean;
  awardsVotingOpen: boolean;
  screenDownActive: boolean;
  screenDownTitle: string;
  screenDownInstructions: string;
  screenDownStartedAt: string | null;
  playlistSubmissionsOpen: boolean;
  maxSongsPerGuest: number;
  spotifyPlaylistUrl: string;
  dressCode: string;
  contributionBankName: string;
  contributionAccountNumber: string;
  contributionAccountName: string;
  contributionAmountNote: string;
  createdAt: string;
}

export interface EventStage {
  id: string;
  eventId: string;
  stageKey: StageKey;
  title: string;
  subtitle: string;
  instructions: string;
  scheduledTime: string;
  sortOrder: number;
}

/** Internal database record — NEVER serialize directly to guest endpoints. */
export interface GuestRecord {
  id: string;
  eventId: string;
  displayName: string;
  normalizedName: string;
  inviteCode: string;
  pinHash: string;
  rsvpStatus: RsvpStatus;
  dietaryNote: string;
  funFact: string;
  contributionStatus: ContributionStatus;
  contributionAmount: number;
  contributionNote: string;
  checkedInAt: string | null;
  nickname: string;
  nicknameDraft: string;
  secretMission: string;
  secretMissionDraft: string;
  missionLocked: boolean;
  missionCompleted: boolean;
  sessionVersion: number;
  createdAt: string;
}

/** Public attendee view — zero sensitive fields. */
export interface GuestPublicDTO {
  id: string;
  displayName: string;
  rsvpStatus: RsvpStatus;
  checkedInAt: string | null;
  nickname: string; // empty string if not checked in or before_arrival
}

/** Authenticated guest's own profile view — excludes pinHash, inviteCode, contribution fields, and hides mission before park check-in. */
export interface GuestSelfDTO {
  id: string;
  passNumber: number;
  displayName: string;
  rsvpStatus: RsvpStatus;
  funFact: string;
  checkedInAt: string | null;
  nickname: string;
  secretMission: string;
  missionCompleted: boolean;
  missionsUnlocked: boolean;
}

/** Admin-only view of a guest (never includes plaintext PIN or pinHash). */
export interface GuestAdminDTO {
  id: string;
  eventId: string;
  displayName: string;
  normalizedName: string;
  inviteCode: string;
  rsvpStatus: RsvpStatus;
  dietaryNote: string;
  funFact: string;
  contributionStatus: ContributionStatus;
  contributionAmount: number;
  contributionNote: string;
  checkedInAt: string | null;
  nickname: string;
  nicknameDraft: string;
  secretMission: string;
  secretMissionDraft: string;
  missionLocked: boolean;
  missionCompleted: boolean;
  sessionVersion: number;
  createdAt: string;
  isPotentialDuplicate?: boolean;
}

export interface Announcement {
  id: string;
  eventId: string;
  title: string;
  body: string;
  isPinned: boolean;
  createdBy: string;
  createdAt: string;
}

export interface TeamMemberRecord {
  id: string;
  eventId: string;
  teamId: string;
  guestId: string;
  isLocked: boolean;
}

export interface TeamRecord {
  id: string;
  eventId: string;
  name: string;
  color: string;
  isRevealed: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface TeamWithMembersDTO {
  id: string;
  name: string;
  color: string;
  isRevealed: boolean;
  sortOrder: number;
  members: Array<{
    guestId: string;
    displayName: string;
    nickname: string;
    isLocked: boolean;
  }>;
}

export interface PairingMemberRecord {
  id: string;
  eventId: string;
  roundId: string;
  groupIndex: number;
  guestId: string;
  isLocked: boolean;
}

export interface PairingRoundRecord {
  id: string;
  eventId: string;
  roundNumber: number;
  label: string;
  groupSize: number;
  isRevealed: boolean;
  createdAt: string;
}

export interface PairingRoundDTO {
  id: string;
  roundNumber: number;
  label: string;
  groupSize: number;
  isRevealed: boolean;
  createdAt: string;
  repeatCount?: number;
  groups: Array<{
    groupIndex: number;
    members: Array<{
      guestId: string;
      displayName: string;
      nickname: string;
      isLocked: boolean;
    }>;
  }>;
}

export interface AssignmentHistoryRecord {
  id: string;
  eventId: string;
  assignmentType: "teams" | "pairings" | "missions";
  snapshot: unknown;
  createdBy: string;
  createdAt: string;
}

export interface PoolItem {
  id: string;
  eventId: string;
  text: string;
  isActive: boolean;
  createdAt: string;
}

export interface SurpriseRecord {
  id: string;
  eventId: string;
  title: string;
  prompt: string;
  category: SurpriseCategory;
  targetType: SurpriseTargetType;
  targetGuestIds: string[];
  status: SurpriseStatus;
  scheduledFor: string | null;
  triggeredAt: string | null;
  endedAt: string | null;
  createdAt: string;
}

export interface SurprisePublicDTO {
  id: string;
  title: string;
  prompt: string;
  category: SurpriseCategory;
  targetType: SurpriseTargetType;
  targetGuestNames: string[];
  isForCurrentGuest: boolean;
  triggeredAt: string | null;
}

export interface SongSubmissionRecord {
  id: string;
  eventId: string;
  guestId: string;
  title: string;
  artist: string;
  normalizedKey: string;
  spotifyUrl: string;
  spotifyTrackId: string;
  artworkUrl: string;
  category: SongCategory;
  status: SongStatus;
  createdAt: string;
}

export interface SongVoteRecord {
  id: string;
  eventId: string;
  songId: string;
  guestId: string;
  createdAt: string;
}

/** Guest-facing track DTO — strictly anonymous (never exposes submitter ID or name). */
export interface SongPublicDTO {
  id: string;
  title: string;
  artist: string;
  spotifyUrl: string;
  spotifyTrackId: string;
  artworkUrl: string;
  category: SongCategory;
  status: SongStatus;
  isMine: boolean;
  createdAt: string;
}

/** Admin-facing track DTO — includes submitter attribution for moderation & game prep. */
export interface SongAdminDTO {
  id: string;
  title: string;
  artist: string;
  spotifyUrl: string;
  spotifyTrackId: string;
  artworkUrl: string;
  category: SongCategory;
  status: SongStatus;
  submittedByGuestId: string;
  submittedByName: string;
  createdAt: string;
}

export interface ActivityLogRecord {
  id: string;
  eventId: string;
  actorType: "admin" | "guest" | "system";
  actorName: string;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface ParkQuoteRecord {
  id: string;
  eventId: string;
  quoteText: string;
  saidBy: string;
  submittedByGuestId: string;
  isHidden: boolean;
  createdAt: string;
}

export interface ParkQuotePublicDTO {
  id: string;
  quoteText: string;
  saidBy: string;
  submittedByName: string;
  createdAt: string;
}

export interface ParkQuoteAdminDTO extends ParkQuotePublicDTO {
  isHidden: boolean;
}

// ----------------------------------------------------------------------------
// Pass 2: Games Engine, Polls, Leaderboard & Awards
// ----------------------------------------------------------------------------
export type VibeTag = "fun" | "connection" | "spicy";
export type GameEngineType = "offline" | "digital_assisted";
export type MafiaRole = "Mafia" | "Doctor" | "Detective" | "Villager";

export interface GamePrompt {
  id: string;
  text: string;
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  categoryHint?: string; // Server-only Impostor hint — NEVER sent in gamesLibrary DTO
  authorName?: string; // Server-only group chat quote author — NEVER sent in guest DTO
  answer?: string; // Admin-only (Trivia key) — NEVER sent in guest DTO
  tag: VibeTag;
}

export interface MafiaGameState {
  phase: "peek" | "night" | "day_vote" | "game_over";
  dayNumber: number;
  aliveGuestIds: string[];
  eliminated: Array<{
    guestId: string;
    displayName: string;
    role: MafiaRole;
    reason: "mafia" | "voted_out";
    dayNumber: number;
  }>;
  nightActions: Record<string, string>;
  detectiveClues: Record<
    string,
    Array<{
      targetGuestId: string;
      targetName: string;
      isMafia: boolean;
      dayNumber: number;
    }>
  >;
  dayVotes: Record<string, string>;
  lastDawnSummary: string;
  winner: "town" | "mafia" | null;
  doctorSaveGuestIds: string[];
  detectiveHitGuestIds: string[];
  phaseEndsAt: string | null;
  readyGuestIds?: string[];
  villagerInstinctHits?: Record<string, number>;
}

export interface CharadesFeedItem {
  promptText: string;
  outcome: "guessed" | "skipped";
  actorName: string;
  teamId: string;
}

export interface CharadesRoundState {
  activeTeamIndex: number;
  actorGuestId: string | null;
  nextActorGuestId?: string | null;
  actorWordsCompleted?: number;
  turnEndsAt: string | null;
  status: "picking_actor" | "acting" | "turn_result" | "match_over";
  deckOrder?: number[];
  deckCursor?: number;
  teamDecks?: Record<string, number[]>;
  teamCursors?: Record<string, number>;
  teamScores?: Record<string, number>;
  teamWordsGuessed?: Record<string, number>;
  actedGuestIdsByTeam?: Record<string, string[]>;
  completedTeamIds?: string[];
  turnFeed?: CharadesFeedItem[];
  lastOutcome?: "completed_turn" | "timeout" | "guessed" | "skipped";
  lastActorName?: string;
  lastTeamName?: string;
  lastPromptText?: string;
  lastTurnPoints?: number;
  lastTurnGuessedCount?: number;
  winnerTeamIds?: string[];
  pointsAwarded?: boolean;
}

export interface TriviaTeamProgress {
  currentIndex: number;
  answers: Record<string, "A" | "B" | "C" | "D">;
  correctCount: number;
  finishedAt: string | null;
  speedBonus?: boolean;
}

export interface TriviaRoundState {
  status?: "picking_captains" | "racing" | "match_over";
  raceDurationSeconds?: number;
  raceStartedAt?: string | null;
  raceEndsAt?: string | null;
  captainsByTeamId?: Record<string, { guestId: string; displayName: string }>;
  teamProgress?: Record<string, TriviaTeamProgress>;
  winnerTeamIds?: string[];
  pointsAwarded?: boolean;
  // Legacy fallback for any in-flight pre-race session
  teamAnswers?: Record<
    string,
    {
      choice: "A" | "B" | "C" | "D";
      byGuestId: string;
      byGuestName: string;
    }
  >;
}

export interface GameRecord {
  id: string;
  eventId: string;
  slug: string;
  name: string;
  category: string;
  engineType: GameEngineType;
  vibeTag: VibeTag;
  description: string;
  format: string;
  phoneInvolvement: string;
  participantCount: string;
  durationMinutes: number;
  instructions: string;
  scoringRules: string;
  requiredMaterials: string;
  prompts: GamePrompt[];
  createdAt: string;
}

export interface GameRoundState {
  roundNumber?: number;
  promptIndex: number;
  customPromptText?: string;
  customOptionA?: string;
  customOptionB?: string;
  spotlightGuestId?: string;
  whoSaidItAuthorId?: string;
  whoSaidItQuote?: string;
  whoSaidItSource?: "rsvp" | "group_chat";
  speakerLieChoice?: string;
  trackSongId?: string;
  trackTitle?: string;
  trackArtist?: string;
  trackSpotifyUrl?: string;
  trackSpotifyTrackId?: string;
  trackArtworkUrl?: string;
  trackSubmitterId?: string;
  correctChoice?: string;
  isRevealed: boolean;
  pointsAwarded?: boolean;
  responses: Record<string, string>; // guestId -> choice
  rolesByGuestId?: Record<string, MafiaRole>;
  impostorTopic?: string;
  impostorCategoryHint?: string;
  impostorIds?: string[];
  impostorPhase?: "voting" | "last_shot" | "revealed";
  impostorCaughtIds?: string[];
  impostorLastShotVotes?: Record<string, "yes" | "no">;
  mafia?: MafiaGameState;
  charades?: CharadesRoundState;
  trivia?: TriviaRoundState;
  autoPilot?: boolean;
  roundEndsAt?: string | null;
  autoAdvanceAt?: string | null;
  nextRoundReadyIds?: string[];
  usedQuotes?: string[];
  usedSongIds?: string[];
  stateVersion?: number;
}

export interface GameSessionRecord {
  id: string;
  eventId: string;
  gameId: string;
  status: "pending" | "active" | "completed";
  winnerSummary: string;
  roundState: GameRoundState;
  startedAt: string | null;
  endedAt: string | null;
}

export interface GameScoreRecord {
  id: string;
  eventId: string;
  sessionId: string | null;
  teamId: string | null;
  guestId: string | null;
  points: number;
  note: string;
  createdAt: string;
}

export interface PollOptionRecord {
  id: string;
  eventId: string;
  pollId: string;
  label: string;
  sortOrder: number;
}

export interface PollRecord {
  id: string;
  eventId: string;
  question: string;
  status: "draft" | "open" | "closed" | "cancelled";
  hideResultsUntilClosed: boolean;
  resultsRevealed: boolean;
  createdAt: string;
}

export interface PollVoteRecord {
  id: string;
  eventId: string;
  pollId: string;
  optionId: string;
  guestId: string;
  createdAt: string;
}

export interface AwardRecord {
  id: string;
  eventId: string;
  title: string;
  description: string;
  winnerGuestId: string | null;
  isRevealed: boolean;
  sortOrder: number;
}

export interface AwardVoteRecord {
  id: string;
  eventId: string;
  awardId: string;
  voterGuestId: string;
  nomineeGuestId: string;
  createdAt: string;
}

export interface GamePublicDTO {
  id: string;
  slug: string;
  name: string;
  category: string;
  engineType: GameEngineType;
  vibeTag: VibeTag;
  description: string;
  format: string;
  phoneInvolvement: string;
  participantCount: string;
  durationMinutes: number;
  instructions: string;
  scoringRules: string;
  prompts: Array<Omit<GamePrompt, "answer">>;
}

export interface ActiveGamePublicDTO {
  sessionId: string;
  game: GamePublicDTO;
  status: "active" | "completed";
  roundNumber: number;
  promptIndex: number;
  totalPrompts: number;
  currentPrompt: Omit<GamePrompt, "answer"> | null;
  currentTrack?: {
    title: string;
    artist: string;
    spotifyUrl: string;
    spotifyTrackId: string;
    artworkUrl: string;
  } | null;
  spotlightGuestId: string | null;
  spotlightGuestName: string | null;
  isRevealed: boolean;
  myChoice: string | null;
  totalResponses: number;
  eligibleVoters: number;
  autoPilot: boolean;
  roundEndsAt: string | null;
  autoAdvanceAt: string | null;
  nextRoundReadyCount?: number;
  nextRoundReadyNeeded?: number;
  myReadyForNext?: boolean;
  canForceReveal?: boolean;
  waitingOnNames?: string[];
  // Revealed-only fields (strictly undefined/null until isRevealed === true):
  tally?: Array<{
    key: string;
    label: string;
    count: number;
    voterNames?: string[];
  }>;
  revealedAuthorName?: string | null;
  whoSaidItSource?: "rsvp" | "group_chat";
  revealedCorrectChoice?: string | null;
  revealedImpostorNames?: string[];
  revealedImpostorTopic?: string;
  // Two Truths zero-host speaker view:
  isSpotlightMe?: boolean;
  speakerLieLocked?: boolean;
  // Private Mafia role ONLY for the current guest:
  mySecretRole?: MafiaRole | null;
  mafiaState?: {
    phase: MafiaGameState["phase"];
    dayNumber: number;
    aliveGuestIds: string[];
    eliminated: MafiaGameState["eliminated"];
    lastDawnSummary: string;
    winner: "town" | "mafia" | null;
    myMafiaPartnerNames: string[];
    myMafiaPartnerIds?: string[];
    myDetectiveClues: Array<{
      targetGuestId: string;
      targetName: string;
      isMafia: boolean;
      dayNumber: number;
    }>;
    myActionSubmitted: boolean;
    submittedCount: number;
    totalNeeded: number;
    phaseEndsAt: string | null;
    isAlive: boolean;
    partnerNightHint?: { partnerName: string; targetName: string } | null;
    sharpestVillager?: { displayName: string; hits: number } | null;
    waitingOnNames?: string[];
  };
  // Private Impostor card ONLY for the current guest:
  impostorCard?: {
    isImpostor: boolean;
    word: string | null;
    categoryHint?: string | null;
  } | null;
  impostorPhase?: "voting" | "last_shot" | "revealed";
  caughtImpostorNames?: string[];
  myLastShotVote?: "yes" | "no" | null;
  lastShotCounts?: {
    yes: number;
    no: number;
    totalNonImpostors: number;
  };
  // Zero-Host Charades (45s Relay + Opposing Referees):
  charadesState?: {
    activeTeamIndex: number;
    activeTeamId: string | null;
    activeTeamName: string;
    actorGuestId: string | null;
    actorName: string | null;
    nextActorGuestId: string | null;
    nextActorName: string | null;
    isNextActorMe: boolean;
    isMyTeamActive: boolean;
    isActorMe: boolean;
    isOpposingTeam: boolean;
    isUnassigned: boolean;
    status: CharadesRoundState["status"];
    turnEndsAt: string | null;
    actorWordsCompleted: number;
    wordsPerActor: number;
    teamProgress: Array<{
      teamId: string;
      teamName: string;
      color: string;
      score: number;
      actedCount: number;
      totalMembers: number;
      wordsCompleted: number;
      targetWords: number;
    }>;
    // STRICTLY null for active-team guessers! Only populated for Actor & Opposing Team Referees.
    secretPrompt: string | null;
    // STRICTLY undefined for active-team guessers! Only populated for Opposing Team Referees.
    opposingLiveFeed?: CharadesFeedItem[];
    lastOutcome?: CharadesRoundState["lastOutcome"];
    lastActorName?: string;
    lastTeamName?: string;
    lastPromptText?: string;
    lastTurnPoints?: number;
    lastTurnGuessedCount?: number;
    winnerTeamIds?: string[];
  };
  // Zero-Host Knowledge Rival (4-Min, 30-Q Huddle Race):
  triviaState?: {
    status: "picking_captains" | "racing" | "match_over";
    myTeamId: string | null;
    myTeamName: string | null;
    isUnassigned: boolean;
    isMyTeamCaptain: boolean;
    myTeamCaptainName: string | null;
    raceEndsAt: string | null;
    raceDurationSeconds: number;
    totalQuestions: number;
    myCurrentQuestionIndex: number;
    myCurrentPrompt: Omit<GamePrompt, "answer"> | null;
    myTeamFinished: boolean;
    myTeamFinishedAt: string | null;
    teams: Array<{
      teamId: string;
      teamName: string;
      color: string;
      captainName: string | null;
      answeredCount: number;
      finished: boolean;
      finishedAt: string | null;
      correctCount?: number;
      totalPoints?: number;
      speedBonus?: boolean;
    }>;
    winnerTeamIds?: string[];
  };
}

export interface PollPublicDTO {
  id: string;
  question: string;
  status: "open" | "closed";
  resultsVisible: boolean;
  myOptionId: string | null;
  totalVotes: number;
  options: Array<{
    id: string;
    label: string;
    voteCount?: number;
  }>;
}

export interface PollAdminDTO {
  id: string;
  question: string;
  status: PollRecord["status"];
  hideResultsUntilClosed: boolean;
  resultsRevealed: boolean;
  totalVotes: number;
  createdAt: string;
  options: Array<{
    id: string;
    label: string;
    voteCount: number;
  }>;
}

export interface LeaderboardDTO {
  visible: boolean;
  teams: Array<{
    teamId: string;
    name: string;
    color: string;
    points: number;
  }>;
  individuals: Array<{
    guestId: string;
    displayName: string;
    nickname: string;
    points: number;
  }>;
}

export interface AwardPublicDTO {
  id: string;
  title: string;
  description: string;
  isRevealed: boolean;
  winnerName: string | null;
  myNomineeGuestId: string | null;
  sortOrder: number;
}

export interface AwardAdminDTO {
  id: string;
  title: string;
  description: string;
  winnerGuestId: string | null;
  winnerName: string | null;
  isRevealed: boolean;
  sortOrder: number;
  totalVotes: number;
  topNominees: Array<{
    guestId: string;
    displayName: string;
    votes: number;
  }>;
}

export interface GameScoreAdminDTO {
  id: string;
  targetType: "team" | "guest";
  targetName: string;
  points: number;
  note: string;
  createdAt: string;
}

export interface PublicEventOverviewDTO {
  mode: "demo" | "supabase";
  event: {
    id: string;
    name: string;
    tagline: string;
    eventDate: string;
    venueName: string;
    venueAddress: string;
    venueMapsUrl: string;
    dressCode: string;
    activeStageKey: StageKey;
    checkInOpen: boolean;
    maxSongsPerGuest: number;
  };
  activeStage: EventStage;
  checkedInCount: number;
  totalGuestsCount: number;
  guests: Array<{
    id: string;
    displayName: string;
    checkedIn: boolean;
  }>;
}

/** Strict sanitized preview DTO for /join/[code] SSR & WhatsApp link previews — zero secrets. */
export interface InvitePreviewDTO {
  inviteCode: string;
  firstName: string;
  displayName: string;
  passNumber: number;
  totalGuests: number;
  eventName: string;
  eventDate: string;
  venueName: string;
  venueAddress: string;
  dressCode: string;
  maxSongsPerGuest: number;
  rsvpStatus: RsvpStatus;
  activeStageKey: StageKey;
}

export interface GuestDashboardDTO {
  mode: "demo" | "supabase";
  event: {
    id: string;
    name: string;
    tagline: string;
    eventDate: string;
    venueName: string;
    venueAddress: string;
    venueMapsUrl: string;
    parkSpotNote: string;
    parkSpotMapUrl: string;
    bringChecklist: string[];
    sharedAlbumUrl: string;
    activeStageKey: StageKey;
    checkInOpen: boolean;
    includeSpicyPrompts: boolean;
    leaderboardVisible: boolean;
    awardsVotingOpen: boolean;
    screenDownActive: boolean;
    screenDownTitle: string;
    screenDownInstructions: string;
    screenDownStartedAt: string | null;
    playlistSubmissionsOpen: boolean;
    maxSongsPerGuest: number;
    spotifyPlaylistUrl: string;
    dressCode: string;
    contributionBankName: string;
    contributionAccountNumber: string;
    contributionAccountName: string;
    contributionAmountNote: string;
  };
  stages: EventStage[];
  activeStage: EventStage;
  nextStage: EventStage | null;
  self: GuestSelfDTO;
  announcements: Announcement[];
  activeSurprise: SurprisePublicDTO | null;
  attendees: GuestPublicDTO[];
  revealedTeams: TeamWithMembersDTO[];
  teamRevealKey: string;
  revealedPairingRound: PairingRoundDTO | null;
  parkQuotes: ParkQuotePublicDTO[];
  gamesLibrary: GamePublicDTO[];
  activeGame: ActiveGamePublicDTO | null;
  polls: PollPublicDTO[];
  leaderboard: LeaderboardDTO;
  awards: AwardPublicDTO[];
  playlist: {
    approvedSongs: SongPublicDTO[];
    mySubmissions: SongPublicDTO[];
    remainingQuota: number;
  };
  missionProgress?: {
    completed: number;
    total: number;
  };
  syncedAt: string;
}

export interface AdminDashboardDTO {
  mode: "demo" | "supabase";
  admin: {
    email: string;
    displayName: string;
  };
  event: EventConfig;
  stages: EventStage[];
  guests: GuestAdminDTO[];
  announcements: Announcement[];
  teams: TeamWithMembersDTO[];
  pairingRounds: PairingRoundDTO[];
  assignmentHistory: AssignmentHistoryRecord[];
  missionPool: PoolItem[];
  nicknamePool: PoolItem[];
  surprises: SurpriseRecord[];
  songs: SongAdminDTO[];
  parkQuotes: ParkQuoteAdminDTO[];
  games: GameRecord[];
  gameSessions: GameSessionRecord[];
  scores: GameScoreAdminDTO[];
  leaderboard: LeaderboardDTO;
  polls: PollAdminDTO[];
  awards: AwardAdminDTO[];
  activityLogs: ActivityLogRecord[];
  spotifyApiConfigured: boolean;
  syncedAt: string;
}
