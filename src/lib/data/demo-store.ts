import fs from "fs";
import path from "path";
import crypto from "crypto";
import { EventEmitter } from "events";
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
  DEFAULT_TEAM_COLORS,
  DEFAULT_TEAM_NAMES,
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
  buildParkQuoteAdminDTOs,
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
  DEFAULT_AWARDS_LIBRARY,
  isLegacySeededGame,
} from "@/lib/data/games-library";
import { createDemoSeedState, type DemoState } from "@/lib/data/demo-seed";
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
import type {
  AdminDashboardDTO,
  Announcement,
  EventConfig,
  GuestAdminDTO,
  GuestDashboardDTO,
  GuestRecord,
  InvitePreviewDTO,
  PairingRoundDTO,
  PublicEventOverviewDTO,
  RsvpStatus,
  SongCategory,
  SongStatus,
  SurpriseRecord,
  TeamWithMembersDTO,
} from "@/lib/types";

const globalForDemo = globalThis as unknown as {
  __fbDemoState?: DemoState;
  __fbDemoEmitter?: EventEmitter;
  __fbDemoStoragePath?: string | null;
};

function getEmitter(): EventEmitter {
  if (!globalForDemo.__fbDemoEmitter) {
    globalForDemo.__fbDemoEmitter = new EventEmitter();
    globalForDemo.__fbDemoEmitter.setMaxListeners(100);
  }
  return globalForDemo.__fbDemoEmitter;
}

export function subscribeDemoUpdates(
  listener: (payload: { version: number; updatedAt: string }) => void
): () => void {
  const emitter = getEmitter();
  emitter.on("update", listener);
  return () => {
    emitter.off("update", listener);
  };
}

function resolveWritableFilePath(): string | null {
  if (globalForDemo.__fbDemoStoragePath !== undefined) {
    return globalForDemo.__fbDemoStoragePath;
  }

  const candidates = [
    path.join(process.cwd(), ".data", "demo-state.json"),
    path.join("/tmp", "flux-babies-demo.json"),
  ];

  for (const candidate of candidates) {
    try {
      const dir = path.dirname(candidate);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const probe = path.join(dir, ".write-probe");
      fs.writeFileSync(probe, "ok", "utf8");
      fs.unlinkSync(probe);
      globalForDemo.__fbDemoStoragePath = candidate;
      return candidate;
    } catch {
      // Read-only filesystem (e.g. Vercel serverless); try next fallback
    }
  }

  globalForDemo.__fbDemoStoragePath = null;
  return null;
}

function loadState(): DemoState {
  if (globalForDemo.__fbDemoState) {
    return globalForDemo.__fbDemoState;
  }

  const filePath = resolveWritableFilePath();
  if (filePath && fs.existsSync(/*turbopackIgnore: true*/ filePath)) {
    try {
      const raw = fs.readFileSync(/*turbopackIgnore: true*/ filePath, "utf8");
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed && parsed.event && Array.isArray(parsed.guests)) {
        // Hydrate newly added Park-Day fields gracefully if loading an older demo-state.json
        parsed.event.parkSpotNote ??= "";
        parsed.event.parkSpotMapUrl ??= "";
        parsed.event.bringChecklist ??= [];
        parsed.event.sharedAlbumUrl ??= "";
        parsed.event.includeSpicyPrompts ??= true;
        parsed.event.leaderboardVisible ??= true;
        parsed.event.awardsVotingOpen ??= false;
        parsed.event.dressCode ??=
          "Earth tones or casual chic — grass & camera friendly";
        parsed.event.contributionBankName ??= "GTBank";
        parsed.event.contributionAccountNumber ??= "0123456789";
        parsed.event.contributionAccountName ??= "Ayomide Aderotoye";
        parsed.event.contributionAmountNote ??=
          "Token: ₦6k–₦15k · DM receipt to Ayomide";
        parsed.parkQuotes ??= [];
        parsed.games ??= CURATED_GAMES_LIBRARY.map((g) => ({
          ...g,
          eventId: parsed.event.id,
          createdAt: new Date().toISOString(),
        }));
        const curatedBySlug = new Map(
          CURATED_GAMES_LIBRARY.map((g) => [g.slug, g])
        );
        parsed.games = parsed.games.map((existing) => {
          const updated = curatedBySlug.get(existing.slug);
          if (updated && isLegacySeededGame(existing)) {
            return {
              ...updated,
              id: existing.id,
              eventId: existing.eventId,
              createdAt: existing.createdAt,
            };
          }
          return existing;
        });
        const existingSlugs = new Set(parsed.games.map((g) => g.slug));
        for (const libGame of CURATED_GAMES_LIBRARY) {
          if (!existingSlugs.has(libGame.slug)) {
            parsed.games.push({
              ...libGame,
              eventId: parsed.event.id,
              createdAt: new Date().toISOString(),
            });
          }
        }
        for (const s of parsed.songs ?? []) {
          s.spotifyTrackId ??= parseSpotifyTrackId(s.spotifyUrl ?? "") ?? "";
          s.artworkUrl ??= "";
        }
        parsed.gameSessions ??= [];
        parsed.gameScores ??= [];
        parsed.polls ??= [];
        parsed.pollOptions ??= [];
        parsed.pollVotes ??= [];
        parsed.awards ??= DEFAULT_AWARDS_LIBRARY.map((a) => ({
          id: a.id,
          eventId: parsed.event.id,
          title: a.title,
          description: a.description,
          winnerGuestId: null,
          isRevealed: false,
          sortOrder: a.sortOrder,
        }));
        parsed.awardVotes ??= [];
        for (const g of parsed.guests) {
          g.funFact ??= "";
        }
        globalForDemo.__fbDemoState = parsed;
        return parsed;
      }
    } catch {
      // Fall back to fresh seed
    }
  }

  const seeded = createDemoSeedState();
  globalForDemo.__fbDemoState = seeded;
  persistState(seeded, false);
  return seeded;
}

function persistState(state: DemoState, emit = true): void {
  state.version += 1;
  globalForDemo.__fbDemoState = state;
  const filePath = resolveWritableFilePath();
  if (filePath) {
    try {
      const tmpPath = `${filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), "utf8");
      fs.renameSync(tmpPath, filePath);
    } catch {
      // Safe fallback: continue with in-memory state
    }
  }
  if (emit) {
    getEmitter().emit("update", {
      version: state.version,
      updatedAt: new Date().toISOString(),
    });
  }
}

function logActivity(
  state: DemoState,
  actorType: "admin" | "guest" | "system",
  actorName: string,
  action: string,
  metadata: Record<string, unknown> = {}
): void {
  state.activityLogs.unshift({
    id: crypto.randomUUID(),
    eventId: state.event.id,
    actorType,
    actorName,
    action,
    metadata,
    createdAt: new Date().toISOString(),
  });
  if (state.activityLogs.length > 150) {
    state.activityLogs = state.activityLogs.slice(0, 150);
  }
}

function buildTeamDTOs(state: DemoState): TeamWithMembersDTO[] {
  const guestsById = new Map(state.guests.map((g) => [g.id, g]));
  return [...state.teams]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((team) => ({
      id: team.id,
      name: team.name,
      color: team.color,
      isRevealed: team.isRevealed,
      sortOrder: team.sortOrder,
      members: state.teamMembers
        .filter((m) => m.teamId === team.id)
        .map((m) => {
          const guest = guestsById.get(m.guestId);
          return {
            guestId: m.guestId,
            displayName: guest?.displayName ?? "Guest",
            nickname: guest?.nickname ?? "",
            isLocked: m.isLocked,
          };
        }),
    }));
}

function buildPairingRoundDTOs(state: DemoState): PairingRoundDTO[] {
  const guestsById = new Map(state.guests.map((g) => [g.id, g]));
  return [...state.pairingRounds]
    .sort((a, b) => b.roundNumber - a.roundNumber)
    .map((round) => {
      const members = state.pairingMembers.filter(
        (m) => m.roundId === round.id
      );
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
        const guest = guestsById.get(m.guestId);
        const list = groupMap.get(m.groupIndex) ?? [];
        list.push({
          guestId: m.guestId,
          displayName: guest?.displayName ?? "Guest",
          nickname: guest?.nickname ?? "",
          isLocked: m.isLocked,
        });
        groupMap.set(m.groupIndex, list);
      }

      const groups = [...groupMap.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([groupIndex, groupMembers]) => ({
          groupIndex,
          members: groupMembers,
        }));

      return {
        id: round.id,
        roundNumber: round.roundNumber,
        label: round.label,
        groupSize: round.groupSize,
        isRevealed: round.isRevealed,
        createdAt: round.createdAt,
        groups,
      };
    });
}

export class DemoFileRepository implements EventRepository {
  readonly mode = "demo" as const;

  async getPublicOverview(): Promise<PublicEventOverviewDTO> {
    const state = loadState();
    return sanitizePublicOverview(
      "demo",
      state.event,
      state.stages,
      state.guests
    );
  }

  async getInvitePreview(inviteCode: string): Promise<InvitePreviewDTO | null> {
    const state = loadState();
    return lookupInvitePreview(state.event, state.guests, inviteCode);
  }

  async getInvitePreviewByGuestId(
    guestId: string
  ): Promise<InvitePreviewDTO | null> {
    const state = loadState();
    const matched = state.guests.find((guest) => guest.id === guestId);
    return matched
      ? {
          ...buildInvitePreviewDTO(state.event, matched, state.guests),
          inviteCode: "",
        }
      : null;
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
    const state = loadState();
    if (
      gateCode.trim().toUpperCase() !==
      state.event.venueGateCode.trim().toUpperCase()
    ) {
      return {
        ok: false,
        error:
          "Invalid venue gate QR code. Scan the physical QR code at Ndubuisi Kanu Park.",
        status: 403,
      };
    }
    if (
      !state.event.checkInOpen &&
      state.event.activeStageKey === "before_arrival"
    ) {
      return {
        ok: false,
        error: "Park check-in has not been opened by the organiser yet.",
        status: 403,
      };
    }
    return {
      ok: true,
      uncheckedGuests: state.guests
        .filter((guest) => !guest.checkedInAt)
        .sort((a, b) => a.displayName.localeCompare(b.displayName))
        .map(({ id, displayName }) => ({ id, displayName })),
    };
  }

  async authenticateGuestByInviteCode(
    inviteCode: string
  ): Promise<{ guest: GuestRecord; event: EventConfig } | null> {
    const state = loadState();
    const clean = inviteCode.trim().toUpperCase();
    const guest = state.guests.find(
      (g) => g.inviteCode.toUpperCase() === clean
    );
    if (!guest) return null;
    return { guest, event: state.event };
  }

  async authenticateGuestByPin(
    guestId: string,
    pinCode: string
  ): Promise<{ guest: GuestRecord; event: EventConfig } | null> {
    const state = loadState();
    const guest = state.guests.find((g) => g.id === guestId);
    if (!guest) return null;
    if (!verifyPin(pinCode.trim(), guest.pinHash)) return null;
    return { guest, event: state.event };
  }

  async getGuestById(guestId: string): Promise<GuestRecord | null> {
    const state = loadState();
    return state.guests.find((g) => g.id === guestId) ?? null;
  }

  async getGuestDashboard(guestId: string): Promise<GuestDashboardDTO | null> {
    const state = loadState();
    const guest = state.guests.find((g) => g.id === guestId);
    if (!guest) return null;

    return sanitizeGuestDashboard({
      mode: "demo",
      event: state.event,
      stages: state.stages,
      currentGuest: guest,
      allGuests: state.guests,
      announcements: state.announcements,
      teams: buildTeamDTOs(state),
      pairingRounds: buildPairingRoundDTOs(state),
      surprises: state.surprises,
      songs: state.songs,
      songVotes: state.songVotes,
      parkQuotes: state.parkQuotes,
      games: state.games,
      gameSessions: state.gameSessions,
      gameScores: state.gameScores,
      polls: state.polls,
      pollOptions: state.pollOptions,
      pollVotes: state.pollVotes,
      awards: state.awards,
      awardVotes: state.awardVotes,
    });
  }

  async updateGuestRsvp(
    guestId: string,
    rsvpStatus: RsvpStatus,
    funFact?: string
  ): Promise<void> {
    const state = loadState();
    const guest = state.guests.find((g) => g.id === guestId);
    if (!guest) throw new Error("Guest not found");
    guest.rsvpStatus = rsvpStatus;
    if (funFact !== undefined) {
      guest.funFact = funFact.trim().slice(0, 280);
    }
    logActivity(state, "guest", guest.displayName, "rsvp_updated", {
      rsvpStatus,
    });
    persistState(state);
  }

  async checkinGuestAtVenue(
    guestId: string,
    gateCode: string
  ): Promise<
    { ok: true; guest: GuestRecord } | { ok: false; error: string; status: number }
  > {
    const state = loadState();
    const guest = state.guests.find((g) => g.id === guestId);
    if (!guest) {
      return { ok: false, error: "Guest record not found.", status: 404 };
    }
    if (
      gateCode.trim().toUpperCase() !==
      state.event.venueGateCode.trim().toUpperCase()
    ) {
      return {
        ok: false,
        error:
          "Invalid venue gate QR code. Scan the physical QR code at Ndubuisi Kanu Park.",
        status: 403,
      };
    }
    if (!state.event.checkInOpen && state.event.activeStageKey === "before_arrival") {
      return {
        ok: false,
        error:
          "Park check-in has not been opened by the organiser yet.",
        status: 403,
      };
    }

    if (!guest.checkedInAt) {
      guest.checkedInAt = new Date().toISOString();
      if (guest.rsvpStatus === "pending" || guest.rsvpStatus === "maybe") {
        guest.rsvpStatus = "going";
      }
      // Promote drafted mission/nickname or auto-assign from active pool
      if (!guest.nickname) {
        if (guest.nicknameDraft) {
          guest.nickname = guest.nicknameDraft;
        } else {
          const used = new Set(state.guests.map((g) => g.nickname).filter(Boolean));
          const avail = state.nicknamePool.find((p) => p.isActive && !used.has(p.text));
          guest.nickname = avail?.text ?? "Flux Baby VIP";
          guest.nicknameDraft = guest.nickname;
        }
      }
      if (!guest.secretMission) {
        if (guest.secretMissionDraft) {
          guest.secretMission = guest.secretMissionDraft;
        } else {
          const used = new Set(state.guests.map((g) => g.secretMission).filter(Boolean));
          const avail = state.missionPool.find((p) => p.isActive && !used.has(p.text));
          guest.secretMission =
            avail?.text ??
            "Introduce yourself to someone you haven't spoken with today.";
          guest.secretMissionDraft = guest.secretMission;
        }
      }
      logActivity(state, "guest", guest.displayName, "checked_in_at_park");
      // Auto-drop latecomers cleanly into the smallest revealed team
      const hasRevealedTeam = state.teams.some((t) => t.isRevealed);
      const alreadyInTeam = state.teamMembers.some((m) => m.guestId === guest.id);
      if (hasRevealedTeam && !alreadyInTeam) {
        const smallestTeamId = findSmallestTeamId(
          state.teams.filter((t) => t.isRevealed),
          state.teamMembers
        );
        if (smallestTeamId) {
          state.teamMembers.push({
            id: crypto.randomUUID(),
            eventId: state.event.id,
            teamId: smallestTeamId,
            guestId: guest.id,
            isLocked: false,
          });
          const teamName =
            state.teams.find((t) => t.id === smallestTeamId)?.name ?? "Team";
          logActivity(state, "system", "Auto-Pilot", "latecomer_auto_dropped_in_team", {
            guest: guest.displayName,
            team: teamName,
          });
        }
      }
      persistState(state);
    }
    return { ok: true, guest };
  }

  async toggleGuestMission(guestId: string): Promise<boolean> {
    const state = loadState();
    const guest = state.guests.find((g) => g.id === guestId);
    if (!guest || !guest.checkedInAt) {
      throw new Error("Check in at the park first.");
    }
    guest.missionCompleted = !guest.missionCompleted;
    logActivity(state, "guest", guest.displayName, "mission_toggled", {
      completed: guest.missionCompleted,
    });
    persistState(state);
    return guest.missionCompleted;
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
    const state = loadState();
    const guest = state.guests.find((g) => g.id === guestId);
    if (!guest) {
      return { ok: false, error: "Guest not found.", status: 404 };
    }
    if (!state.event.playlistSubmissionsOpen) {
      return {
        ok: false,
        error: "Playlist submissions are currently closed.",
        status: 403,
      };
    }

    const activeCount = state.songs.filter(
      (s) => s.guestId === guestId && s.status !== "rejected"
    ).length;
    if (activeCount >= state.event.maxSongsPerGuest) {
      return {
        ok: false,
        error: `Song limit reached (${state.event.maxSongsPerGuest} secret drops per guest).`,
        status: 400,
      };
    }

    const normalizedKey = normalizeSongKey(input.artist, input.title);
    const derivedTrackId =
      input.spotifyTrackId?.trim() ||
      parseSpotifyTrackId(input.spotifyUrl) ||
      "";
    const duplicate = state.songs.find(
      (s) =>
        s.status !== "rejected" &&
        (s.normalizedKey === normalizedKey ||
          (derivedTrackId && s.spotifyTrackId === derivedTrackId))
    );
    if (duplicate) {
      return {
        ok: false,
        error: "That track is already in the playlist or pending review.",
        status: 409,
      };
    }

    const id = crypto.randomUUID();
    state.songs.unshift({
      id,
      eventId: state.event.id,
      guestId,
      title: input.title.trim(),
      artist: input.artist.trim(),
      normalizedKey,
      spotifyUrl: input.spotifyUrl.trim(),
      spotifyTrackId: derivedTrackId,
      artworkUrl: (input.artworkUrl ?? "").trim(),
      category: input.category,
      status: "approved",
      createdAt: new Date().toISOString(),
    });
    logActivity(state, "guest", guest.displayName, "song_submitted", {
      title: input.title.trim(),
      artist: input.artist.trim(),
    });
    persistState(state);
    return { ok: true, id };
  }

  async getAdminDashboard(admin: {
    email: string;
    displayName: string;
  }): Promise<AdminDashboardDTO> {
    const state = loadState();
    const guestsById = new Map(state.guests.map((g) => [g.id, g]));
    const teams = buildTeamDTOs(state);
    return {
      mode: "demo",
      admin,
      event: state.event,
      stages: [...state.stages].sort((a, b) => a.sortOrder - b.sortOrder),
      guests: state.guests
        .slice()
        .sort((a, b) => a.displayName.localeCompare(b.displayName))
        .map((g) => toGuestAdminDTO(g, state.guests)),
      announcements: [...state.announcements].sort(
        (a, b) =>
          Number(b.isPinned) - Number(a.isPinned) ||
          b.createdAt.localeCompare(a.createdAt)
      ),
      teams,
      pairingRounds: buildPairingRoundDTOs(state),
      assignmentHistory: state.assignmentHistory.slice(0, 30),
      missionPool: state.missionPool,
      nicknamePool: state.nicknamePool,
      surprises: [...state.surprises].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      ),
      songs: buildSongAdminDTOs(state.songs, guestsById).sort(
        (a, b) => b.createdAt.localeCompare(a.createdAt)
      ),
      parkQuotes: buildParkQuoteAdminDTOs(state.parkQuotes, guestsById),
      games: state.games,
      gameSessions: [...state.gameSessions].sort((a, b) =>
        (b.startedAt ?? "").localeCompare(a.startedAt ?? "")
      ),
      scores: buildGameScoreAdminDTOs(state.gameScores, teams, guestsById),
      leaderboard: buildLeaderboardDTO(
        teams,
        state.guests,
        state.gameScores,
        true,
        state.event.activeStageKey
      ),
      polls: buildPollAdminDTOs(state.polls, state.pollOptions, state.pollVotes),
      awards: buildAwardAdminDTOs(state.awards, state.awardVotes, guestsById),
      activityLogs: state.activityLogs.slice(0, 50),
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
    const state = loadState();
    if (patch.activeStageKey !== undefined) {
      state.event.activeStageKey = patch.activeStageKey;
      // Auto-open check-in if switching into check_in stage
      if (patch.activeStageKey === "check_in" && patch.checkInOpen === undefined) {
        state.event.checkInOpen = true;
      }
      logActivity(state, "admin", adminName, "stage_changed", {
        stage: patch.activeStageKey,
      });
    }
    if (patch.checkInOpen !== undefined) {
      state.event.checkInOpen = patch.checkInOpen;
    }
    if (patch.screenDownActive !== undefined) {
      state.event.screenDownActive = patch.screenDownActive;
      state.event.screenDownStartedAt = patch.screenDownActive
        ? new Date().toISOString()
        : null;
      logActivity(
        state,
        "admin",
        adminName,
        patch.screenDownActive ? "screen_down_started" : "screen_down_ended"
      );
    }
    if (patch.screenDownTitle !== undefined) {
      state.event.screenDownTitle = patch.screenDownTitle.trim();
    }
    if (patch.screenDownInstructions !== undefined) {
      state.event.screenDownInstructions = patch.screenDownInstructions.trim();
    }
    if (patch.playlistSubmissionsOpen !== undefined) {
      state.event.playlistSubmissionsOpen = patch.playlistSubmissionsOpen;
    }
    if (patch.maxSongsPerGuest !== undefined) {
      state.event.maxSongsPerGuest = Math.max(
        1,
        Math.min(25, patch.maxSongsPerGuest)
      );
    }
    if (patch.spotifyPlaylistUrl !== undefined) {
      state.event.spotifyPlaylistUrl = patch.spotifyPlaylistUrl.trim();
    }
    if (patch.dressCode !== undefined) {
      state.event.dressCode = patch.dressCode.trim().slice(0, 200);
    }
    if (patch.contributionBankName !== undefined) {
      state.event.contributionBankName = patch.contributionBankName
        .trim()
        .slice(0, 80);
    }
    if (patch.contributionAccountNumber !== undefined) {
      state.event.contributionAccountNumber = patch.contributionAccountNumber
        .trim()
        .slice(0, 30);
    }
    if (patch.contributionAccountName !== undefined) {
      state.event.contributionAccountName = patch.contributionAccountName
        .trim()
        .slice(0, 100);
    }
    if (patch.contributionAmountNote !== undefined) {
      state.event.contributionAmountNote = patch.contributionAmountNote
        .trim()
        .slice(0, 160);
    }
    if (patch.parkSpotNote !== undefined) {
      state.event.parkSpotNote = patch.parkSpotNote.trim().slice(0, 300);
    }
    if (patch.parkSpotMapUrl !== undefined) {
      state.event.parkSpotMapUrl = patch.parkSpotMapUrl.trim().slice(0, 300);
    }
    if (patch.bringChecklist !== undefined) {
      state.event.bringChecklist = patch.bringChecklist
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 12);
    }
    if (patch.sharedAlbumUrl !== undefined) {
      state.event.sharedAlbumUrl = patch.sharedAlbumUrl.trim().slice(0, 300);
    }
    if (patch.includeSpicyPrompts !== undefined) {
      state.event.includeSpicyPrompts = patch.includeSpicyPrompts;
    }
    if (patch.leaderboardVisible !== undefined) {
      state.event.leaderboardVisible = patch.leaderboardVisible;
    }
    if (patch.awardsVotingOpen !== undefined) {
      state.event.awardsVotingOpen = patch.awardsVotingOpen;
      logActivity(
        state,
        "admin",
        adminName,
        patch.awardsVotingOpen ? "awards_voting_opened" : "awards_voting_closed"
      );
    }
    if (patch.regenerateGateCode) {
      state.event.venueGateCode = generateGateCode();
      logActivity(state, "admin", adminName, "venue_gate_code_regenerated");
    }
    if (patch.stageUpdate) {
      const stage = state.stages.find(
        (s) => s.stageKey === patch.stageUpdate!.stageKey
      );
      if (stage) {
        if (patch.stageUpdate.title !== undefined) {
          stage.title = patch.stageUpdate.title.trim();
        }
        if (patch.stageUpdate.subtitle !== undefined) {
          stage.subtitle = patch.stageUpdate.subtitle.trim();
        }
        if (patch.stageUpdate.instructions !== undefined) {
          stage.instructions = patch.stageUpdate.instructions.trim();
        }
        if (patch.stageUpdate.scheduledTime !== undefined) {
          stage.scheduledTime = patch.stageUpdate.scheduledTime.trim();
        }
        logActivity(state, "admin", adminName, "stage_updated", {
          stageKey: stage.stageKey,
        });
      }
    }
    persistState(state);
    return state.event;
  }

  async createAnnouncement(
    adminName: string,
    input: { title: string; body: string; isPinned: boolean }
  ): Promise<Announcement> {
    const state = loadState();
    const ann: Announcement = {
      id: crypto.randomUUID(),
      eventId: state.event.id,
      title: input.title.trim(),
      body: input.body.trim(),
      isPinned: input.isPinned,
      createdBy: adminName,
      createdAt: new Date().toISOString(),
    };
    state.announcements.unshift(ann);
    logActivity(state, "admin", adminName, "announcement_posted", {
      title: ann.title,
    });
    persistState(state);
    return ann;
  }

  async togglePinAnnouncement(adminName: string, id: string): Promise<void> {
    const state = loadState();
    const ann = state.announcements.find((a) => a.id === id);
    if (!ann) throw new Error("Announcement not found");
    ann.isPinned = !ann.isPinned;
    logActivity(state, "admin", adminName, "announcement_pin_toggled", {
      id,
      isPinned: ann.isPinned,
    });
    persistState(state);
  }

  async deleteAnnouncement(adminName: string, id: string): Promise<void> {
    const state = loadState();
    state.announcements = state.announcements.filter((a) => a.id !== id);
    logActivity(state, "admin", adminName, "announcement_deleted", { id });
    persistState(state);
  }

  async createGuest(
    adminName: string,
    input: CreateGuestInput
  ): Promise<{ guest: GuestAdminDTO; oneTimePin: string }> {
    const state = loadState();
    const existingCodes = new Set(state.guests.map((g) => g.inviteCode));
    const oneTimePin = generatePin();
    const inviteCode = generateInviteCode(input.displayName, existingCodes);

    const usedNicknames = new Set(
      state.guests.map((g) => g.nicknameDraft || g.nickname).filter(Boolean)
    );
    const usedMissions = new Set(
      state.guests
        .map((g) => g.secretMissionDraft || g.secretMission)
        .filter(Boolean)
    );
    const draftNickname =
      state.nicknamePool.find((p) => p.isActive && !usedNicknames.has(p.text))
        ?.text ?? "Flux Baby";
    const draftMission =
      state.missionPool.find((p) => p.isActive && !usedMissions.has(p.text))
        ?.text ?? "Make two new friends today.";

    const guest: GuestRecord = {
      id: crypto.randomUUID(),
      eventId: state.event.id,
      displayName: input.displayName.trim(),
      normalizedName: normalizeGuestName(input.displayName),
      inviteCode,
      pinHash: hashPin(oneTimePin),
      rsvpStatus: input.rsvpStatus ?? "pending",
      dietaryNote: (input.dietaryNote ?? "").trim(),
      funFact: "",
      contributionStatus:
        input.contributionStatus ??
        ((input.contributionAmount ?? 0) > 0 ? "paid" : "unpaid"),
      contributionAmount: input.contributionAmount ?? 0,
      contributionNote: (input.contributionNote ?? "").trim(),
      checkedInAt: null,
      nickname: "",
      nicknameDraft: draftNickname,
      secretMission: "",
      secretMissionDraft: draftMission,
      missionLocked: false,
      missionCompleted: false,
      sessionVersion: 1,
      createdAt: new Date().toISOString(),
    };
    state.guests.push(guest);
    logActivity(state, "admin", adminName, "guest_added", {
      name: guest.displayName,
    });
    persistState(state);
    return { guest: toGuestAdminDTO(guest, state.guests), oneTimePin };
  }

  async updateGuestAdmin(
    adminName: string,
    guestId: string,
    input: UpdateGuestAdminInput
  ): Promise<{ guest: GuestAdminDTO; oneTimePin?: string }> {
    const state = loadState();
    const guest = state.guests.find((g) => g.id === guestId);
    if (!guest) throw new Error("Guest not found");

    let oneTimePin: string | undefined;

    if (input.displayName !== undefined) {
      guest.displayName = input.displayName.trim();
      guest.normalizedName = normalizeGuestName(guest.displayName);
    }
    if (input.rsvpStatus !== undefined) guest.rsvpStatus = input.rsvpStatus;
    if (input.dietaryNote !== undefined)
      guest.dietaryNote = input.dietaryNote.trim();
    if (input.contributionStatus !== undefined)
      guest.contributionStatus = input.contributionStatus;
    if (input.contributionAmount !== undefined)
      guest.contributionAmount = Math.max(0, input.contributionAmount);
    if (input.contributionNote !== undefined)
      guest.contributionNote = input.contributionNote.trim();
    if (input.nicknameDraft !== undefined)
      guest.nicknameDraft = input.nicknameDraft.trim();
    if (input.nickname !== undefined) {
      guest.nickname = input.nickname.trim();
      guest.nicknameDraft = guest.nickname;
    }
    if (input.secretMissionDraft !== undefined)
      guest.secretMissionDraft = input.secretMissionDraft.trim();
    if (input.secretMission !== undefined) {
      guest.secretMission = input.secretMission.trim();
      guest.secretMissionDraft = guest.secretMission;
    }
    if (input.missionLocked !== undefined)
      guest.missionLocked = input.missionLocked;
    if (input.checkedIn !== undefined) {
      if (input.checkedIn && !guest.checkedInAt) {
        guest.checkedInAt = new Date().toISOString();
        if (!guest.nickname) guest.nickname = guest.nicknameDraft || "Flux Baby";
        if (!guest.secretMission)
          guest.secretMission =
            guest.secretMissionDraft || "Spark a conversation with someone new.";
      } else if (!input.checkedIn) {
        guest.checkedInAt = null;
      }
    }
    if (input.regeneratePin) {
      oneTimePin = generatePin();
      guest.pinHash = hashPin(oneTimePin);
      guest.sessionVersion += 1;
    }

    logActivity(state, "admin", adminName, "guest_updated", {
      name: guest.displayName,
    });
    persistState(state);
    return { guest: toGuestAdminDTO(guest, state.guests), oneTimePin };
  }

  async deleteGuest(adminName: string, guestId: string): Promise<void> {
    const state = loadState();
    const guest = state.guests.find((g) => g.id === guestId);
    if (!guest) return;
    state.guests = state.guests.filter((g) => g.id !== guestId);
    state.teamMembers = state.teamMembers.filter((m) => m.guestId !== guestId);
    state.pairingMembers = state.pairingMembers.filter(
      (m) => m.guestId !== guestId
    );
    state.songs = state.songs.filter((s) => s.guestId !== guestId);
    state.songVotes = state.songVotes.filter((v) => v.guestId !== guestId);
    state.parkQuotes = state.parkQuotes.filter(
      (q) => q.submittedByGuestId !== guestId
    );
    state.pollVotes = state.pollVotes.filter((v) => v.guestId !== guestId);
    state.awardVotes = state.awardVotes.filter(
      (v) => v.voterGuestId !== guestId && v.nomineeGuestId !== guestId
    );
    state.gameScores = state.gameScores.filter((s) => s.guestId !== guestId);
    logActivity(state, "admin", adminName, "guest_deleted", {
      name: guest.displayName,
    });
    persistState(state);
  }

  async mergeGuests(
    adminName: string,
    sourceGuestId: string,
    targetGuestId: string
  ): Promise<GuestAdminDTO> {
    if (sourceGuestId === targetGuestId) {
      throw new Error("Cannot merge a guest with themselves.");
    }
    const state = loadState();
    const source = state.guests.find((g) => g.id === sourceGuestId);
    const target = state.guests.find((g) => g.id === targetGuestId);
    if (!source || !target) throw new Error("Source or target guest not found.");

    // Merge RSVP (prefer going > maybe > pending > not_going)
    const rsvpRank: Record<RsvpStatus, number> = {
      going: 4,
      maybe: 3,
      pending: 2,
      not_going: 1,
    };
    if (rsvpRank[source.rsvpStatus] > rsvpRank[target.rsvpStatus]) {
      target.rsvpStatus = source.rsvpStatus;
    }
    if (!target.dietaryNote && source.dietaryNote) {
      target.dietaryNote = source.dietaryNote;
    } else if (
      source.dietaryNote &&
      target.dietaryNote &&
      source.dietaryNote !== target.dietaryNote
    ) {
      target.dietaryNote = `${target.dietaryNote}; ${source.dietaryNote}`;
    }

    if (!target.funFact && source.funFact) {
      target.funFact = source.funFact;
    } else if (
      source.funFact &&
      target.funFact &&
      source.funFact !== target.funFact
    ) {
      target.funFact = `${target.funFact} | ${source.funFact}`;
    }

    for (const q of state.parkQuotes) {
      if (q.submittedByGuestId === sourceGuestId) {
        q.submittedByGuestId = targetGuestId;
      }
    }
    for (const sc of state.gameScores) {
      if (sc.guestId === sourceGuestId) sc.guestId = targetGuestId;
    }
    const targetPolls = new Set(
      state.pollVotes
        .filter((v) => v.guestId === targetGuestId)
        .map((v) => v.pollId)
    );
    state.pollVotes = state.pollVotes.filter((v) => {
      if (v.guestId === sourceGuestId) {
        if (!targetPolls.has(v.pollId)) {
          v.guestId = targetGuestId;
          targetPolls.add(v.pollId);
          return true;
        }
        return false;
      }
      return true;
    });
    const targetAwardVotes = new Set(
      state.awardVotes
        .filter((v) => v.voterGuestId === targetGuestId)
        .map((v) => v.awardId)
    );
    state.awardVotes = state.awardVotes.filter((v) => {
      if (v.nomineeGuestId === sourceGuestId) {
        v.nomineeGuestId = targetGuestId;
      }
      if (v.voterGuestId === sourceGuestId) {
        if (!targetAwardVotes.has(v.awardId)) {
          v.voterGuestId = targetGuestId;
          targetAwardVotes.add(v.awardId);
          return true;
        }
        return false;
      }
      return true;
    });

    // Merge earliest check-in
    if (
      source.checkedInAt &&
      (!target.checkedInAt || source.checkedInAt < target.checkedInAt)
    ) {
      target.checkedInAt = source.checkedInAt;
    }

    // Merge contribution
    const contribRank = { paid: 3, partial: 2, unpaid: 1 };
    if (
      contribRank[source.contributionStatus] >
      contribRank[target.contributionStatus]
    ) {
      target.contributionStatus = source.contributionStatus;
    }
    target.contributionAmount = Math.max(
      target.contributionAmount,
      source.contributionAmount
    );
    if (!target.contributionNote && source.contributionNote) {
      target.contributionNote = source.contributionNote;
    }

    // Reassign songs & deduplicate votes
    for (const song of state.songs) {
      if (song.guestId === sourceGuestId) {
        song.guestId = targetGuestId;
      }
    }
    const targetVotedSongs = new Set(
      state.songVotes
        .filter((v) => v.guestId === targetGuestId)
        .map((v) => v.songId)
    );
    const nextVotes = [];
    for (const v of state.songVotes) {
      if (v.guestId === sourceGuestId) {
        if (!targetVotedSongs.has(v.songId)) {
          v.guestId = targetGuestId;
          targetVotedSongs.add(v.songId);
          nextVotes.push(v);
        }
      } else {
        nextVotes.push(v);
      }
    }
    state.songVotes = nextVotes;

    // Reassign team membership if target doesn't already have one
    const targetHasTeam = state.teamMembers.some(
      (m) => m.guestId === targetGuestId
    );
    state.teamMembers = state.teamMembers.filter((m) => {
      if (m.guestId === sourceGuestId) {
        if (!targetHasTeam) {
          m.guestId = targetGuestId;
          return true;
        }
        return false;
      }
      return true;
    });

    // Reassign pairing membership per round if target isn't in that round
    const targetRounds = new Set(
      state.pairingMembers
        .filter((m) => m.guestId === targetGuestId)
        .map((m) => m.roundId)
    );
    state.pairingMembers = state.pairingMembers.filter((m) => {
      if (m.guestId === sourceGuestId) {
        if (!targetRounds.has(m.roundId)) {
          m.guestId = targetGuestId;
          targetRounds.add(m.roundId);
          return true;
        }
        return false;
      }
      return true;
    });

    target.sessionVersion += 1;
    state.guests = state.guests.filter((g) => g.id !== sourceGuestId);

    logActivity(state, "admin", adminName, "guests_merged", {
      removedName: source.displayName,
      keptName: target.displayName,
    });
    persistState(state);
    return toGuestAdminDTO(target, state.guests);
  }

  async mutateTeams(adminName: string, input: TeamActionInput): Promise<void> {
    const state = loadState();
    const now = new Date().toISOString();

    if (input.action === "generate_draft") {
      const count = Math.max(2, Math.min(4, input.teamCount));
      const existingNames = state.teams.map((t) => t.name);
      const existingColors = state.teams.map((t) => t.color);
      const generated = generateBalancedTeams(
        state.guests,
        count,
        new Map(),
        existingNames.length ? existingNames : DEFAULT_TEAM_NAMES,
        existingColors.length ? existingColors : DEFAULT_TEAM_COLORS
      );

      state.teams = generated.map((g, idx) => ({
        id: crypto.randomUUID(),
        eventId: state.event.id,
        name: g.teamName,
        color: g.color,
        isRevealed: false,
        sortOrder: idx,
        createdAt: now,
      }));
      state.teamMembers = generated.flatMap((g, idx) =>
        g.members.map((m) => ({
          id: crypto.randomUUID(),
          eventId: state.event.id,
          teamId: state.teams[idx].id,
          guestId: m.guestId,
          isLocked: m.isLocked,
        }))
      );
      logActivity(state, "admin", adminName, "teams_draft_generated", {
        teamCount: count,
      });
    } else if (input.action === "reroll_unlocked") {
      if (state.teams.length === 0) {
        throw new Error("Generate draft teams first.");
      }
      const teamIndexById = new Map(
        state.teams.map((t, idx) => [t.id, idx])
      );
      const lockedMap = new Map<string, number>();
      for (const m of state.teamMembers) {
        if (m.isLocked && teamIndexById.has(m.teamId)) {
          lockedMap.set(m.guestId, teamIndexById.get(m.teamId)!);
        }
      }
      const generated = generateBalancedTeams(
        state.guests,
        state.teams.length,
        lockedMap,
        state.teams.map((t) => t.name),
        state.teams.map((t) => t.color)
      );
      state.teamMembers = generated.flatMap((g, idx) =>
        g.members.map((m) => ({
          id: crypto.randomUUID(),
          eventId: state.event.id,
          teamId: state.teams[idx].id,
          guestId: m.guestId,
          isLocked: m.isLocked,
        }))
      );
      logActivity(state, "admin", adminName, "teams_rerolled");
    } else if (input.action === "toggle_lock") {
      const member = state.teamMembers.find((m) => m.guestId === input.guestId);
      if (member) {
        member.isLocked = !member.isLocked;
      }
    } else if (input.action === "rename_team") {
      const team = state.teams.find((t) => t.id === input.teamId);
      if (team) team.name = input.name.trim().slice(0, 40);
    } else if (input.action === "drop_latecomer") {
      if (state.teams.length === 0) {
        throw new Error("Generate teams before dropping in a latecomer.");
      }
      const guest = state.guests.find((g) => g.id === input.guestId);
      if (!guest || !guest.checkedInAt) {
        throw new Error("Guest must be checked in at the park first.");
      }
      const alreadyAssigned = state.teamMembers.some(
        (m) => m.guestId === input.guestId
      );
      if (alreadyAssigned) {
        throw new Error("Guest is already assigned to a team.");
      }
      const smallestTeamId = findSmallestTeamId(state.teams, state.teamMembers);
      if (!smallestTeamId) {
        throw new Error("No target team found.");
      }
      state.teamMembers.push({
        id: crypto.randomUUID(),
        eventId: state.event.id,
        teamId: smallestTeamId,
        guestId: guest.id,
        isLocked: false,
      });
      const teamName =
        state.teams.find((t) => t.id === smallestTeamId)?.name ?? "Team";
      logActivity(state, "admin", adminName, "latecomer_dropped_in_team", {
        guest: guest.displayName,
        team: teamName,
      });
    } else if (input.action === "reveal") {
      for (const t of state.teams) t.isRevealed = true;
      state.assignmentHistory.unshift({
        id: crypto.randomUUID(),
        eventId: state.event.id,
        assignmentType: "teams",
        snapshot: buildTeamDTOs(state),
        createdBy: adminName,
        createdAt: now,
      });
      logActivity(state, "admin", adminName, "teams_revealed");
    } else if (input.action === "hide") {
      for (const t of state.teams) t.isRevealed = false;
      logActivity(state, "admin", adminName, "teams_hidden");
    }

    persistState(state);
  }

  async mutatePairings(
    adminName: string,
    input: PairingActionInput
  ): Promise<void> {
    const state = loadState();
    const now = new Date().toISOString();

    if (input.action === "generate_draft") {
      const roundNumber =
        state.pairingRounds.reduce(
          (max, r) => Math.max(max, r.roundNumber),
          0
        ) + 1;
      const size = Math.max(2, Math.min(6, input.groupSize));
      const { groups, repeatCount } = generateSmartPairings(
        state.guests,
        size,
        state.pairingMembers
      );
      const roundId = crypto.randomUUID();
      state.pairingRounds.unshift({
        id: roundId,
        eventId: state.event.id,
        roundNumber,
        label:
          input.label?.trim() ||
          `Round ${roundNumber} (${size === 2 ? "Pairs" : `Groups of ${size}`})`,
        groupSize: size,
        isRevealed: false,
        createdAt: now,
      });
      for (const g of groups) {
        for (const guestId of g.guestIds) {
          state.pairingMembers.push({
            id: crypto.randomUUID(),
            eventId: state.event.id,
            roundId,
            groupIndex: g.groupIndex,
            guestId,
            isLocked: false,
          });
        }
      }
      logActivity(state, "admin", adminName, "pairing_draft_generated", {
        roundNumber,
        repeatCount,
      });
    } else if (input.action === "reroll") {
      const latest = state.pairingRounds[0];
      if (!latest) throw new Error("Generate a pairing round first.");
      const olderMembers = state.pairingMembers.filter(
        (m) => m.roundId !== latest.id
      );
      const { groups, repeatCount } = generateSmartPairings(
        state.guests,
        latest.groupSize,
        olderMembers
      );
      state.pairingMembers = olderMembers;
      for (const g of groups) {
        for (const guestId of g.guestIds) {
          state.pairingMembers.push({
            id: crypto.randomUUID(),
            eventId: state.event.id,
            roundId: latest.id,
            groupIndex: g.groupIndex,
            guestId,
            isLocked: false,
          });
        }
      }
      logActivity(state, "admin", adminName, "pairing_round_rerolled", {
        roundNumber: latest.roundNumber,
        repeatCount,
      });
    } else if (input.action === "reveal") {
      const target = input.roundId
        ? state.pairingRounds.find((r) => r.id === input.roundId)
        : state.pairingRounds[0];
      if (target) {
        target.isRevealed = true;
        const dto = buildPairingRoundDTOs(state).find(
          (r) => r.id === target.id
        );
        state.assignmentHistory.unshift({
          id: crypto.randomUUID(),
          eventId: state.event.id,
          assignmentType: "pairings",
          snapshot: dto,
          createdBy: adminName,
          createdAt: now,
        });
        logActivity(state, "admin", adminName, "pairing_round_revealed", {
          label: target.label,
        });
      }
    } else if (input.action === "hide") {
      const target = input.roundId
        ? state.pairingRounds.find((r) => r.id === input.roundId)
        : state.pairingRounds[0];
      if (target) {
        target.isRevealed = false;
        logActivity(state, "admin", adminName, "pairing_round_hidden", {
          label: target.label,
        });
      }
    }

    persistState(state);
  }

  async mutateMissions(
    adminName: string,
    input: MissionActionInput
  ): Promise<void> {
    const state = loadState();
    const now = new Date().toISOString();

    if (
      input.action === "generate_drafts" ||
      input.action === "reroll_unlocked_drafts"
    ) {
      const force = input.action === "reroll_unlocked_drafts";
      const missionDrafts = assignUniquePoolDrafts(
        state.guests,
        state.missionPool,
        "secretMissionDraft",
        force
      );
      const nicknameDrafts = assignUniquePoolDrafts(
        state.guests,
        state.nicknamePool,
        "nicknameDraft",
        force
      );
      for (const g of state.guests) {
        if (missionDrafts.has(g.id)) {
          g.secretMissionDraft = missionDrafts.get(g.id)!;
        }
        if (nicknameDrafts.has(g.id)) {
          g.nicknameDraft = nicknameDrafts.get(g.id)!;
        }
      }
      logActivity(state, "admin", adminName, input.action);
    } else if (input.action === "toggle_lock") {
      const guest = state.guests.find((g) => g.id === input.guestId);
      if (guest) guest.missionLocked = !guest.missionLocked;
    } else if (input.action === "reveal_drafts") {
      const snapshot: Array<{
        guestId: string;
        displayName: string;
        nickname: string;
        secretMission: string;
      }> = [];
      for (const g of state.guests) {
        if (g.checkedInAt) {
          if (g.nicknameDraft) g.nickname = g.nicknameDraft;
          if (g.secretMissionDraft) g.secretMission = g.secretMissionDraft;
          snapshot.push({
            guestId: g.id,
            displayName: g.displayName,
            nickname: g.nickname,
            secretMission: g.secretMission,
          });
        }
      }
      state.assignmentHistory.unshift({
        id: crypto.randomUUID(),
        eventId: state.event.id,
        assignmentType: "missions",
        snapshot,
        createdBy: adminName,
        createdAt: now,
      });
      logActivity(state, "admin", adminName, "missions_drafts_revealed");
    } else if (input.action === "add_pool_item") {
      const item = {
        id: crypto.randomUUID(),
        eventId: state.event.id,
        text: input.text.trim(),
        isActive: true,
        createdAt: now,
      };
      if (input.pool === "mission") {
        state.missionPool.unshift(item);
      } else {
        state.nicknamePool.unshift(item);
      }
      logActivity(state, "admin", adminName, "pool_item_added", {
        pool: input.pool,
      });
    } else if (input.action === "delete_pool_item") {
      if (input.pool === "mission") {
        state.missionPool = state.missionPool.filter(
          (i) => i.id !== input.itemId
        );
      } else {
        state.nicknamePool = state.nicknamePool.filter(
          (i) => i.id !== input.itemId
        );
      }
    }

    persistState(state);
  }

  async createSurprise(
    adminName: string,
    input: CreateSurpriseInput
  ): Promise<SurpriseRecord> {
    const state = loadState();
    const surprise: SurpriseRecord = {
      id: crypto.randomUUID(),
      eventId: state.event.id,
      title: input.title.trim(),
      prompt: input.prompt.trim(),
      category: input.category,
      targetType: input.targetType,
      targetGuestIds: [],
      status: input.scheduledFor ? "scheduled" : "draft",
      scheduledFor: input.scheduledFor ?? null,
      triggeredAt: null,
      endedAt: null,
      createdAt: new Date().toISOString(),
    };
    state.surprises.unshift(surprise);
    logActivity(state, "admin", adminName, "surprise_created", {
      title: surprise.title,
    });
    persistState(state);
    return surprise;
  }

  async mutateSurprise(
    adminName: string,
    surpriseId: string,
    input: SurpriseActionInput
  ): Promise<SurpriseRecord> {
    const state = loadState();
    const surprise = state.surprises.find((s) => s.id === surpriseId);
    if (!surprise) throw new Error("Surprise not found");
    const now = new Date().toISOString();

    if (input.action === "trigger") {
      // Complete any previously active surprise
      for (const s of state.surprises) {
        if (s.status === "active" && s.id !== surpriseId) {
          s.status = "completed";
          s.endedAt = now;
        }
      }
      const checkedIn = state.guests.filter((g) => Boolean(g.checkedInAt));
      const pool = checkedIn.length > 0 ? checkedIn : state.guests;
      if (surprise.targetType === "random_guest" && pool.length > 0) {
        const picked = shuffleArray(pool)[0];
        surprise.targetGuestIds = [picked.id];
      } else if (surprise.targetType === "random_pair" && pool.length > 0) {
        surprise.targetGuestIds = shuffleArray(pool)
          .slice(0, Math.min(2, pool.length))
          .map((g) => g.id);
      } else {
        surprise.targetGuestIds = [];
      }
      surprise.status = "active";
      surprise.triggeredAt = now;
      surprise.endedAt = null;
      logActivity(state, "admin", adminName, "surprise_triggered", {
        title: surprise.title,
      });
    } else if (input.action === "complete") {
      surprise.status = "completed";
      surprise.endedAt = now;
      logActivity(state, "admin", adminName, "surprise_completed", {
        title: surprise.title,
      });
    } else if (input.action === "cancel") {
      surprise.status = "cancelled";
      surprise.endedAt = now;
      logActivity(state, "admin", adminName, "surprise_cancelled", {
        title: surprise.title,
      });
    } else if (input.action === "schedule") {
      surprise.status = "scheduled";
      surprise.scheduledFor = input.scheduledFor;
    } else if (input.action === "edit") {
      if (input.title !== undefined) surprise.title = input.title.trim();
      if (input.prompt !== undefined) surprise.prompt = input.prompt.trim();
      if (input.category !== undefined) surprise.category = input.category;
      if (input.targetType !== undefined) surprise.targetType = input.targetType;
    }

    persistState(state);
    return surprise;
  }

  async deleteSurprise(adminName: string, surpriseId: string): Promise<void> {
    const state = loadState();
    state.surprises = state.surprises.filter((s) => s.id !== surpriseId);
    logActivity(state, "admin", adminName, "surprise_deleted", { surpriseId });
    persistState(state);
  }

  async moderateSong(
    adminName: string,
    songId: string,
    status: SongStatus
  ): Promise<void> {
    const state = loadState();
    const song = state.songs.find((s) => s.id === songId);
    if (!song) throw new Error("Song not found");
    song.status = status;
    logActivity(state, "admin", adminName, "song_moderated", {
      title: song.title,
      status,
    });
    persistState(state);
  }

  async deleteSong(adminName: string, songId: string): Promise<void> {
    const state = loadState();
    state.songs = state.songs.filter((s) => s.id !== songId);
    state.songVotes = state.songVotes.filter((v) => v.songId !== songId);
    logActivity(state, "admin", adminName, "song_deleted", { songId });
    persistState(state);
  }

  async getApprovedSpotifySyncPayload(): Promise<{
    playlistUrl: string;
    trackIds: string[];
  }> {
    const state = loadState();
    const trackIds = state.songs
      .filter((s) => s.status === "approved")
      .map((s) => s.spotifyTrackId || parseSpotifyTrackId(s.spotifyUrl) || "")
      .filter((id): id is string => Boolean(id));
    return { playlistUrl: state.event.spotifyPlaylistUrl, trackIds };
  }

  async createParkQuote(
    guestId: string,
    quoteText: string,
    saidBy: string
  ): Promise<{ ok: true; id: string } | { ok: false; error: string; status: number }> {
    const state = loadState();
    const guest = state.guests.find((g) => g.id === guestId);
    if (!guest) return { ok: false, error: "Guest not found.", status: 404 };
    const id = crypto.randomUUID();
    state.parkQuotes.unshift({
      id,
      eventId: state.event.id,
      quoteText: quoteText.trim().slice(0, 220),
      saidBy: saidBy.trim().slice(0, 60),
      submittedByGuestId: guestId,
      isHidden: false,
      createdAt: new Date().toISOString(),
    });
    logActivity(state, "guest", guest.displayName, "quote_posted", {
      saidBy: saidBy.trim(),
    });
    persistState(state);
    return { ok: true, id };
  }

  async moderateParkQuote(
    adminName: string,
    quoteId: string,
    isHidden: boolean
  ): Promise<void> {
    const state = loadState();
    const q = state.parkQuotes.find((item) => item.id === quoteId);
    if (!q) throw new Error("Quote not found");
    q.isHidden = isHidden;
    logActivity(
      state,
      "admin",
      adminName,
      isHidden ? "quote_hidden" : "quote_unhidden",
      { quoteId }
    );
    persistState(state);
  }

  async deleteParkQuote(adminName: string, quoteId: string): Promise<void> {
    const state = loadState();
    state.parkQuotes = state.parkQuotes.filter((q) => q.id !== quoteId);
    logActivity(state, "admin", adminName, "quote_deleted", { quoteId });
    persistState(state);
  }

  async submitGameResponse(
    guestId: string,
    choice: string
  ): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
    const state = loadState();
    const guest = state.guests.find((g) => g.id === guestId);
    if (!guest) {
      return { ok: false, error: "Guest record not found.", status: 404 };
    }
    const session = state.gameSessions.find((s) => s.status === "active");
    if (!session) {
      return { ok: false, error: "No active game round right now.", status: 404 };
    }
    const game = state.games.find((g) => g.id === session.gameId);
    if (!game) {
      return { ok: false, error: "Game not found.", status: 404 };
    }

    const now = new Date().toISOString();
    const pushAwards = (
      awards: Array<{ guestId?: string | null; teamId?: string | null; points: number; note: string }>
    ) => {
      for (const a of awards) {
        state.gameScores.push({
          id: crypto.randomUUID(),
          eventId: state.event.id,
          sessionId: session.id,
          teamId: a.teamId ?? null,
          guestId: a.guestId ?? null,
          points: a.points,
          note: a.note,
          createdAt: now,
        });
      }
    };

    const trimmedChoice = choice.trim();

    // Zero-Host Mafia
    if (game.slug === "mafia" && session.roundState.mafia) {
      const mRes = submitMafiaAction({
        roundState: session.roundState,
        guestId,
        choice: trimmedChoice,
        guests: state.guests,
      });
      if (!mRes.ok) return mRes;
      session.roundState = mRes.nextRoundState;
      pushAwards(mRes.scoreAwards);
      persistState(state);
      return { ok: true };
    }

    // Zero-Host Charades
    if (game.slug === "charades" && session.roundState.charades) {
      const revealedTeams = buildTeamDTOs(state).filter((t) => t.isRevealed);
      const cRes = handleCharadesAction({
        game,
        roundState: session.roundState,
        guestId,
        choice: trimmedChoice,
        teams: revealedTeams,
        guests: state.guests,
        includeSpicyPrompts: state.event.includeSpicyPrompts,
      });
      if (!cRes.ok) return cRes;
      session.roundState = cRes.nextRoundState;
      pushAwards(cRes.scoreAwards);
      persistState(state);
      return { ok: true };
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
      const eligible = getEligibleVoters(state.guests);
      const eligibleIds = new Set(eligible.map((g) => g.id));
      const readyCount = nextReady.filter((id) => eligibleIds.has(id)).length;
      const needed = getNextRoundReadyThreshold(eligible.length);

      if (readyCount >= needed) {
        session.roundState = buildNextPromptRoundState({
          game,
          currentRoundState: session.roundState,
          guests: state.guests,
          songs: state.songs,
          includeSpicyPrompts: state.event.includeSpicyPrompts,
          delta: 1,
        });
      } else {
        session.roundState = {
          ...session.roundState,
          nextRoundReadyIds: nextReady,
        };
      }
      persistState(state);
      return { ok: true };
    }

    if (trimmedChoice === "round:force_reveal") {
      if (session.roundState.isRevealed) {
        return { ok: true };
      }
      if (!canForceRevealRound(game.slug, session.roundState, state.guests)) {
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
        session.roundState = res.nextRoundState;
        pushAwards(res.scoreAwards);
      } else {
        const res = applyRoundReveal({
          gameSlug: game.slug,
          gameName: game.name,
          roundState: session.roundState,
          autoAwardPoints: true,
        });
        session.roundState = res.nextRoundState;
        pushAwards(res.scoreAwards);
      }
      persistState(state);
      return { ok: true };
    }

    if (session.roundState.isRevealed) {
      return {
        ok: false,
        error: "Round results are already revealed!",
        status: 409,
      };
    }

    // Impostor Last-Shot civilian confirmation phase
    if (
      game.slug === "impostor" &&
      session.roundState.impostorPhase === "last_shot"
    ) {
      if (
        trimmedChoice !== "last_shot:yes" &&
        trimmedChoice !== "last_shot:no"
      ) {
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
      session.roundState = {
        ...session.roundState,
        impostorLastShotVotes: nextVotes,
      };
      const nonImpostors = getEligibleVoters(state.guests).filter(
        (g) => !impostorIds.includes(g.id)
      );
      const allNonImpVoted =
        nonImpostors.length > 0 &&
        nonImpostors.every((g) => Boolean(nextVotes[g.id]));
      if (allNonImpVoted) {
        const res = resolveImpostorLastShotPhase({
          gameName: game.name,
          roundState: session.roundState,
        });
        session.roundState = res.nextRoundState;
        pushAwards(res.scoreAwards);
      }
      persistState(state);
      return { ok: true };
    }

    // Two Truths Hot Seat speaker secret lie lock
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
      session.roundState = {
        ...session.roundState,
        speakerLieChoice: trimmedChoice,
      };
      if (
        shouldAutoRevealRound({
          gameSlug: game.slug,
          roundState: session.roundState,
          guests: state.guests,
        })
      ) {
        const { nextRoundState, scoreAwards } = applyRoundReveal({
          gameSlug: game.slug,
          gameName: game.name,
          roundState: session.roundState,
          autoAwardPoints: true,
        });
        session.roundState = nextRoundState;
        pushAwards(scoreAwards);
      }
      persistState(state);
      return { ok: true };
    }

    // Zero-Host Knowledge Rival (4-Min, 30-Q Captain Huddle Race)
    if (game.slug === "lagos_trivia") {
      if (
        trimmedChoice === "trivia:claim_captain" ||
        session.roundState.trivia?.status !== undefined
      ) {
        const revealedTeams = buildTeamDTOs(state).filter((t) => t.isRevealed);
        const tRes = handleTriviaRaceAction({
          game,
          roundState: session.roundState,
          guestId,
          choice: trimmedChoice,
          teams: revealedTeams,
          guests: state.guests,
          includeSpicyPrompts: state.event.includeSpicyPrompts,
        });
        if (!tRes.ok) return tRes;
        session.roundState = tRes.nextRoundState;
        pushAwards(tRes.scoreAwards);
        persistState(state);
        return { ok: true };
      }
      // Legacy fallback for pre-race session
      const letter = trimmedChoice.toUpperCase();
      if (!["A", "B", "C", "D"].includes(letter)) {
        return { ok: false, error: "Pick A, B, C, or D.", status: 400 };
      }
      const revealedTeams = buildTeamDTOs(state).filter((t) => t.isRevealed);
      const myTeam = revealedTeams.find((t) =>
        t.members.some((m) => m.guestId === guestId)
      );
      if (myTeam) {
        const existingMap = session.roundState.trivia?.teamAnswers ?? {};
        if (!existingMap[myTeam.id]) {
          session.roundState = {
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
          Boolean(session.roundState.trivia?.teamAnswers?.[t.id])
        );
        if (allLocked) {
          const awards = computeTriviaAwards({
            game,
            roundState: session.roundState,
            teams: revealedTeams,
            includeSpicyPrompts: state.event.includeSpicyPrompts,
          });
          const visiblePrompts = game.prompts.filter(
            (p) => state.event.includeSpicyPrompts || p.tag !== "spicy"
          );
          const ans =
            visiblePrompts[
              session.roundState.promptIndex %
                Math.max(1, visiblePrompts.length)
            ]?.answer;
          session.roundState = {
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
          pushAwards(awards);
        }
        persistState(state);
        return { ok: true };
      }
    }

    session.roundState.responses = {
      ...session.roundState.responses,
      [guestId]: trimmedChoice,
    };

    if (
      shouldAutoRevealRound({
        gameSlug: game.slug,
        roundState: session.roundState,
        guests: state.guests,
      })
    ) {
      if (game.slug === "impostor") {
        const res = resolveImpostorVotePhase({
          gameName: game.name,
          roundState: session.roundState,
        });
        session.roundState = res.nextRoundState;
        pushAwards(res.scoreAwards);
      } else if (game.slug === "lagos_trivia") {
        const revealedTeams = buildTeamDTOs(state).filter((t) => t.isRevealed);
        const awards = computeTriviaAwards({
          game,
          roundState: session.roundState,
          teams: revealedTeams,
          includeSpicyPrompts: state.event.includeSpicyPrompts,
        });
        const visiblePrompts = game.prompts.filter(
          (p) => state.event.includeSpicyPrompts || p.tag !== "spicy"
        );
        const ans =
          visiblePrompts[
            session.roundState.promptIndex % Math.max(1, visiblePrompts.length)
          ]?.answer;
        session.roundState = {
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
        pushAwards(awards);
      } else {
        const { nextRoundState, scoreAwards } = applyRoundReveal({
          gameSlug: game.slug,
          gameName: game.name,
          roundState: session.roundState,
          autoAwardPoints: true,
        });
        session.roundState = nextRoundState;
        pushAwards(scoreAwards);
      }
      logActivity(state, "system", "Auto-Pilot", "game_round_auto_revealed", {
        game: game.name,
        roundNumber: session.roundState.roundNumber ?? 1,
      });
    }

    persistState(state);
    return { ok: true };
  }

  async advanceGameRound(
    guestId: string,
    input: {
      sessionId: string;
      roundNumber: number;
      phase: "voting" | "revealed" | "last_shot" | "mafia" | "charades" | "trivia";
      manual?: boolean;
    }
  ): Promise<
    | { ok: true; noop?: boolean; actionTaken?: "revealed" | "advanced" }
    | { ok: false; error: string; status: number }
  > {
    const state = loadState();
    const guest = state.guests.find((g) => g.id === guestId);
    if (!guest) {
      return { ok: false, error: "Guest record not found.", status: 404 };
    }
    const session = state.gameSessions.find((s) => s.status === "active");
    if (!session) {
      return { ok: false, error: "No active game round right now.", status: 404 };
    }

    const currentRoundNumber = session.roundState.roundNumber ?? 1;
    if (session.id !== input.sessionId || currentRoundNumber !== input.roundNumber) {
      return { ok: true, noop: true };
    }

    const game = state.games.find((g) => g.id === session.gameId);
    if (!game) {
      return { ok: false, error: "Game not found.", status: 404 };
    }

    const now = new Date().toISOString();
    const pushAwards = (
      awards: Array<{ guestId?: string | null; teamId?: string | null; points: number; note: string }>
    ) => {
      for (const a of awards) {
        state.gameScores.push({
          id: crypto.randomUUID(),
          eventId: state.event.id,
          sessionId: session.id,
          teamId: a.teamId ?? null,
          guestId: a.guestId ?? null,
          points: a.points,
          note: a.note,
          createdAt: now,
        });
      }
    };

    if (input.phase === "mafia" && game.slug === "mafia") {
      const mRes = advanceMafiaPhase({
        roundState: session.roundState,
        guests: state.guests,
      });
      if (!mRes.changed) return { ok: true, noop: true };
      session.roundState = mRes.nextRoundState;
      pushAwards(mRes.scoreAwards);
      persistState(state);
      return { ok: true, actionTaken: "advanced" };
    }

    if (input.phase === "charades" && game.slug === "charades") {
      if (
        !session.roundState.charades?.turnEndsAt ||
        Date.now() + 1500 < Date.parse(session.roundState.charades.turnEndsAt)
      ) {
        return { ok: true, noop: true };
      }
      const revealedTeams = buildTeamDTOs(state).filter((t) => t.isRevealed);
      const cRes = handleCharadesAction({
        game,
        roundState: session.roundState,
        guestId,
        choice: "charades:timeout",
        teams: revealedTeams,
        guests: state.guests,
        includeSpicyPrompts: state.event.includeSpicyPrompts,
        fromTimerAdvance: true,
      });
      if (!cRes.ok) return { ok: true, noop: true };
      session.roundState = cRes.nextRoundState;
      persistState(state);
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
      const revealedTeams = buildTeamDTOs(state).filter((t) => t.isRevealed);
      const fin = finalizeTriviaRace({
        roundState: session.roundState,
        teams: revealedTeams,
      });
      session.roundState = fin.nextRoundState;
      pushAwards(fin.scoreAwards);
      persistState(state);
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
      session.roundState = res.nextRoundState;
      pushAwards(res.scoreAwards);
      persistState(state);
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
          guests: state.guests,
          nowMs: Date.now() + 1500,
        })
      ) {
        return { ok: false, error: "Voting round is still active.", status: 409 };
      }
      if (game.slug === "impostor") {
        const res = resolveImpostorVotePhase({
          gameName: game.name,
          roundState: session.roundState,
        });
        session.roundState = res.nextRoundState;
        pushAwards(res.scoreAwards);
      } else if (game.slug === "lagos_trivia") {
        const revealedTeams = buildTeamDTOs(state).filter((t) => t.isRevealed);
        const awards = computeTriviaAwards({
          game,
          roundState: session.roundState,
          teams: revealedTeams,
          includeSpicyPrompts: state.event.includeSpicyPrompts,
        });
        const visiblePrompts = game.prompts.filter(
          (p) => state.event.includeSpicyPrompts || p.tag !== "spicy"
        );
        const ans =
          visiblePrompts[
            session.roundState.promptIndex % Math.max(1, visiblePrompts.length)
          ]?.answer;
        session.roundState = {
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
        pushAwards(awards);
      } else {
        const { nextRoundState, scoreAwards } = applyRoundReveal({
          gameSlug: game.slug,
          gameName: game.name,
          roundState: session.roundState,
          autoAwardPoints: true,
        });
        session.roundState = nextRoundState;
        pushAwards(scoreAwards);
      }
      logActivity(state, "system", "Auto-Pilot", "game_round_auto_revealed", {
        game: game.name,
        roundNumber: session.roundState.roundNumber ?? 1,
      });
      persistState(state);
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

    session.roundState = buildNextPromptRoundState({
      game,
      currentRoundState: session.roundState,
      guests: state.guests,
      songs: state.songs,
      includeSpicyPrompts: state.event.includeSpicyPrompts,
      delta: 1,
    });
    logActivity(state, "guest", guest.displayName, "game_round_advanced", {
      game: game.name,
      roundNumber: session.roundState.roundNumber ?? 1,
      manual: Boolean(input.manual),
    });
    persistState(state);
    return { ok: true, actionTaken: "advanced" };
  }

  async startGameAsGuest(
    guestId: string,
    gameId: string
  ): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
    const state = loadState();
    const guest = state.guests.find((g) => g.id === guestId);
    if (!guest) {
      return { ok: false, error: "Guest record not found.", status: 404 };
    }
    if (state.event.activeStageKey === "before_arrival") {
      return {
        ok: false,
        error: "Games unlock live on Dec 23!",
        status: 403,
      };
    }
    if (!guest.checkedInAt) {
      return {
        ok: false,
        error: "Check in at Ndubuisi Kanu Park first to start a game!",
        status: 403,
      };
    }
    const existingActive = state.gameSessions.find(
      (s) => s.status === "active"
    );
    if (existingActive) {
      return {
        ok: false,
        error: "A game is already live right now.",
        status: 409,
      };
    }
    const game = state.games.find((g) => g.id === gameId);
    if (!game) {
      return { ok: false, error: "Game not found.", status: 404 };
    }
    if (game.slug === "charades" || game.slug === "lagos_trivia") {
      const activeRevealedTeams = buildTeamDTOs(state).filter(
        (t) => t.isRevealed && t.members.length > 0
      );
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
    const state = loadState();
    const now = new Date().toISOString();

    if (input.action === "start") {
      const game = state.games.find((g) => g.id === input.gameId);
      if (!game) throw new Error("Game not found");
      for (const s of state.gameSessions) {
        if (s.status === "active") {
          s.status = "completed";
          s.endedAt = now;
        }
      }

      const checkedIn = state.guests.filter((g) => Boolean(g.checkedInAt));
      const defaultSpotlight = (checkedIn[0] ?? state.guests[0])?.id;
      const wsi =
        game.slug === "who_said_it"
          ? pickWhoSaidItFact(state.guests, undefined, game.prompts)
          : null;
      const checkedInIds = new Set(checkedIn.map((g) => g.id));
      const wdt =
        game.slug === "who_dropped_track"
          ? pickWhoDroppedTrack(
              state.songs,
              undefined,
              undefined,
              checkedInIds.size > 0 ? checkedInIds : undefined
            )
          : null;
      const roles =
        game.slug === "mafia" ? dealMafiaRoles(state.guests) : undefined;
      const mafia =
        game.slug === "mafia" && roles
          ? initMafiaState(state.guests, roles)
          : undefined;
      const startVisiblePrompts = game.prompts.filter(
        (p) => state.event.includeSpicyPrompts || p.tag !== "spicy"
      );
      const impostorPrompt =
        game.slug === "impostor"
          ? startVisiblePrompts[0] ?? game.prompts[0]
          : undefined;
      const impostorTopic = impostorPrompt?.text;
      const impostorCategoryHint = impostorPrompt?.categoryHint;
      const impostorIds =
        game.slug === "impostor" ? dealImpostors(state.guests) : undefined;

      const autoPilot = input.autoPilot ?? isAutoPilotVotingGame(game.slug);
      const timers = buildNextRoundTimers(game.slug, autoPilot);

      const revealedTeams =
        game.slug === "charades"
          ? buildTeamDTOs(state).filter((t) => t.isRevealed)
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

      state.gameSessions.unshift({
        id: crypto.randomUUID(),
        eventId: state.event.id,
        gameId: game.id,
        status: "active",
        winnerSummary: "",
        roundState: {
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
        },
        startedAt: now,
        endedAt: null,
      });
      logActivity(state, "admin", adminName, "game_started", {
        game: game.name,
        autoPilot: timers.autoPilot,
      });
    } else {
      const session = state.gameSessions.find((s) => s.status === "active");
      if (!session) throw new Error("No active game session.");
      const game = state.games.find((g) => g.id === session.gameId);

      if (input.action === "next_prompt" || input.action === "prev_prompt") {
        if (!game) throw new Error("Game not found.");
        session.roundState = buildNextPromptRoundState({
          game,
          currentRoundState: session.roundState,
          guests: state.guests,
          songs: state.songs,
          includeSpicyPrompts: state.event.includeSpicyPrompts,
          delta: input.action === "next_prompt" ? 1 : -1,
        });
      } else if (input.action === "edit_prompt") {
        if (game?.slug === "impostor") {
          session.roundState.impostorTopic = input.customPromptText.trim();
        } else {
          session.roundState.customPromptText = input.customPromptText.trim();
        }
        if (input.customOptionA !== undefined) {
          session.roundState.customOptionA = input.customOptionA.trim();
        }
        if (input.customOptionB !== undefined) {
          session.roundState.customOptionB = input.customOptionB.trim();
        }
      } else if (input.action === "set_spotlight") {
        const timers = buildNextRoundTimers(
          game?.slug ?? "",
          Boolean(session.roundState.autoPilot)
        );
        session.roundState = {
          ...session.roundState,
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
          const revealedTeams = buildTeamDTOs(state).filter((t) => t.isRevealed);
          if (session.roundState.trivia?.status !== undefined) {
            const fin = finalizeTriviaRace({
              roundState: session.roundState,
              teams: revealedTeams,
            });
            session.roundState = fin.nextRoundState;
            for (const a of fin.scoreAwards) {
              state.gameScores.push({
                id: crypto.randomUUID(),
                eventId: state.event.id,
                sessionId: session.id,
                teamId: a.teamId ?? null,
                guestId: a.guestId ?? null,
                points: a.points,
                note: a.note,
                createdAt: now,
              });
            }
          } else {
            const visiblePrompts = game.prompts.filter(
              (p) => state.event.includeSpicyPrompts || p.tag !== "spicy"
            );
            const ans =
              input.correctChoice ??
              visiblePrompts[
                session.roundState.promptIndex %
                  Math.max(1, visiblePrompts.length)
              ]?.answer;
            const awards = input.autoAwardPoints
              ? computeTriviaAwards({
                  game,
                  roundState: session.roundState,
                  teams: revealedTeams,
                  includeSpicyPrompts: state.event.includeSpicyPrompts,
                })
              : [];
            session.roundState = {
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
            for (const a of awards) {
              state.gameScores.push({
                id: crypto.randomUUID(),
                eventId: state.event.id,
                sessionId: session.id,
                teamId: a.teamId ?? null,
                guestId: a.guestId ?? null,
                points: a.points,
                note: a.note,
                createdAt: now,
              });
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
          session.roundState = nextRoundState;
          for (const a of scoreAwards) {
            state.gameScores.push({
              id: crypto.randomUUID(),
              eventId: state.event.id,
              sessionId: session.id,
              teamId: null,
              guestId: a.guestId,
              points: a.points,
              note: a.note,
              createdAt: now,
            });
          }
        }
        logActivity(state, "admin", adminName, "game_round_revealed", {
          game: game?.name ?? "",
        });
      } else if (input.action === "hide_round") {
        session.roundState.isRevealed = false;
        session.roundState.roundEndsAt = null;
        session.roundState.autoAdvanceAt = null;
        session.roundState.nextRoundReadyIds = [];
      } else if (input.action === "deal_roles") {
        if (game?.slug === "impostor") {
          const timers = buildNextRoundTimers(
            "impostor",
            Boolean(session.roundState.autoPilot)
          );
          session.roundState = {
            ...session.roundState,
            roundNumber: (session.roundState.roundNumber ?? 1) + 1,
            impostorIds: dealImpostors(state.guests),
            impostorPhase: "voting",
            impostorCaughtIds: undefined,
            impostorLastShotVotes: undefined,
            responses: {},
            nextRoundReadyIds: [],
            isRevealed: false,
            pointsAwarded: false,
            ...timers,
          };
          logActivity(state, "admin", adminName, "impostors_dealt");
        } else {
          const newRoles = dealMafiaRoles(state.guests);
          session.roundState.roundNumber = (session.roundState.roundNumber ?? 1) + 1;
          session.roundState.rolesByGuestId = newRoles;
          session.roundState.mafia = initMafiaState(state.guests, newRoles);
          session.roundState.responses = {};
          session.roundState.nextRoundReadyIds = [];
          session.roundState.isRevealed = false;
          session.roundState.pointsAwarded = false;
          logActivity(state, "admin", adminName, "mafia_roles_dealt");
        }
      } else if (input.action === "set_autopilot") {
        const isVoting = Boolean(game && isAutoPilotVotingGame(game.slug));
        session.roundState.autoPilot = input.autoPilot;
        if (input.autoPilot && isVoting) {
          if (!session.roundState.isRevealed) {
            session.roundState.roundEndsAt = new Date(
              Date.now() + getVoteDurationSeconds(game?.slug ?? "") * 1000
            ).toISOString();
            session.roundState.autoAdvanceAt = null;
          } else {
            session.roundState.roundEndsAt = null;
            session.roundState.autoAdvanceAt = usesManualReadyNext(
              game?.slug ?? ""
            )
              ? null
              : new Date(
                  Date.now() + getRevealPauseSeconds(game?.slug ?? "") * 1000
                ).toISOString();
          }
        } else {
          session.roundState.roundEndsAt = null;
          session.roundState.autoAdvanceAt = null;
        }
        logActivity(state, "admin", adminName, "game_autopilot_toggled", {
          game: game?.name ?? "",
          autoPilot: input.autoPilot,
        });
      } else if (input.action === "complete") {
        session.status = "completed";
        session.endedAt = now;
        if (input.winnerSummary) {
          session.winnerSummary = input.winnerSummary.trim();
        }
        logActivity(state, "admin", adminName, "game_completed", {
          game: game?.name ?? "",
        });
      }
    }

    persistState(state);
  }

  async createPoll(
    adminName: string,
    input: { question: string; options: string[]; hideResultsUntilClosed: boolean }
  ): Promise<void> {
    const state = loadState();
    const pollId = crypto.randomUUID();
    state.polls.unshift({
      id: pollId,
      eventId: state.event.id,
      question: input.question.trim(),
      status: "open",
      hideResultsUntilClosed: input.hideResultsUntilClosed,
      resultsRevealed: false,
      createdAt: new Date().toISOString(),
    });
    input.options.forEach((label, idx) => {
      state.pollOptions.push({
        id: crypto.randomUUID(),
        eventId: state.event.id,
        pollId,
        label: label.trim(),
        sortOrder: idx + 1,
      });
    });
    logActivity(state, "admin", adminName, "poll_created", {
      question: input.question.trim(),
    });
    persistState(state);
  }

  async mutatePoll(
    adminName: string,
    pollId: string,
    input: PollActionInput
  ): Promise<void> {
    const state = loadState();
    const poll = state.polls.find((p) => p.id === pollId);
    if (!poll) throw new Error("Poll not found");

    if (input.action === "open" || input.action === "reopen") {
      poll.status = "open";
    } else if (input.action === "close") {
      poll.status = "closed";
    } else if (input.action === "cancel") {
      poll.status = "cancelled";
    } else if (input.action === "reveal_results") {
      poll.resultsRevealed = true;
    } else if (input.action === "hide_results") {
      poll.resultsRevealed = false;
    }
    logActivity(state, "admin", adminName, `poll_${input.action}`, {
      question: poll.question,
    });
    persistState(state);
  }

  async deletePoll(adminName: string, pollId: string): Promise<void> {
    const state = loadState();
    state.polls = state.polls.filter((p) => p.id !== pollId);
    state.pollOptions = state.pollOptions.filter((o) => o.pollId !== pollId);
    state.pollVotes = state.pollVotes.filter((v) => v.pollId !== pollId);
    logActivity(state, "admin", adminName, "poll_deleted", { pollId });
    persistState(state);
  }

  async submitPollVote(
    guestId: string,
    pollId: string,
    optionId: string
  ): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
    const state = loadState();
    const poll = state.polls.find((p) => p.id === pollId);
    if (!poll || poll.status !== "open") {
      return { ok: false, error: "This poll is not open for voting.", status: 403 };
    }
    const option = state.pollOptions.find(
      (o) => o.id === optionId && o.pollId === pollId
    );
    if (!option) {
      return { ok: false, error: "Invalid poll option.", status: 400 };
    }
    const alreadyVoted = state.pollVotes.some(
      (v) => v.pollId === pollId && v.guestId === guestId
    );
    if (alreadyVoted) {
      return {
        ok: false,
        error: "You already locked in your vote for this poll.",
        status: 409,
      };
    }
    state.pollVotes.push({
      id: crypto.randomUUID(),
      eventId: state.event.id,
      pollId,
      optionId,
      guestId,
      createdAt: new Date().toISOString(),
    });
    persistState(state);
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
    const state = loadState();
    state.gameScores.unshift({
      id: crypto.randomUUID(),
      eventId: state.event.id,
      sessionId: input.sessionId ?? null,
      teamId: input.teamId ?? null,
      guestId: input.guestId ?? null,
      points: input.points,
      note: input.note.trim(),
      createdAt: new Date().toISOString(),
    });
    logActivity(state, "admin", adminName, "score_awarded", {
      points: input.points,
      note: input.note.trim(),
    });
    persistState(state);
  }

  async deleteScore(adminName: string, scoreId: string): Promise<void> {
    const state = loadState();
    state.gameScores = state.gameScores.filter((s) => s.id !== scoreId);
    logActivity(state, "admin", adminName, "score_deleted", { scoreId });
    persistState(state);
  }

  async createAward(
    adminName: string,
    input: { title: string; description: string }
  ): Promise<void> {
    const state = loadState();
    const maxOrder = state.awards.reduce(
      (max, a) => Math.max(max, a.sortOrder),
      0
    );
    state.awards.push({
      id: crypto.randomUUID(),
      eventId: state.event.id,
      title: input.title.trim(),
      description: input.description.trim(),
      winnerGuestId: null,
      isRevealed: false,
      sortOrder: maxOrder + 1,
    });
    logActivity(state, "admin", adminName, "award_created", {
      title: input.title.trim(),
    });
    persistState(state);
  }

  async mutateAward(
    adminName: string,
    awardId: string,
    input: AwardActionInput
  ): Promise<void> {
    const state = loadState();
    if (input.action === "reveal_all") {
      for (const a of state.awards) {
        if (!a.winnerGuestId) {
          // Auto-pick top nominee from votes if not manually overridden
          const tally = new Map<string, number>();
          for (const v of state.awardVotes) {
            if (v.awardId === a.id) {
              tally.set(v.nomineeGuestId, (tally.get(v.nomineeGuestId) ?? 0) + 1);
            }
          }
          const top = [...tally.entries()].sort((x, y) => y[1] - x[1])[0];
          if (top) a.winnerGuestId = top[0];
        }
        a.isRevealed = true;
      }
      logActivity(state, "admin", adminName, "all_awards_revealed");
      persistState(state);
      return;
    }

    const award = state.awards.find((a) => a.id === awardId);
    if (!award) throw new Error("Award not found");

    if (input.action === "set_winner") {
      award.winnerGuestId = input.guestId;
    } else if (input.action === "reveal") {
      if (!award.winnerGuestId) {
        const tally = new Map<string, number>();
        for (const v of state.awardVotes) {
          if (v.awardId === award.id) {
            tally.set(v.nomineeGuestId, (tally.get(v.nomineeGuestId) ?? 0) + 1);
          }
        }
        const top = [...tally.entries()].sort((x, y) => y[1] - x[1])[0];
        if (top) award.winnerGuestId = top[0];
      }
      award.isRevealed = true;
      logActivity(state, "admin", adminName, "award_revealed", {
        title: award.title,
      });
    } else if (input.action === "hide") {
      award.isRevealed = false;
    } else if (input.action === "edit") {
      award.title = input.title.trim();
      award.description = input.description.trim();
    }
    persistState(state);
  }

  async deleteAward(adminName: string, awardId: string): Promise<void> {
    const state = loadState();
    state.awards = state.awards.filter((a) => a.id !== awardId);
    state.awardVotes = state.awardVotes.filter((v) => v.awardId !== awardId);
    logActivity(state, "admin", adminName, "award_deleted", { awardId });
    persistState(state);
  }

  async submitAwardVote(
    guestId: string,
    awardId: string,
    nomineeGuestId: string
  ): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
    const state = loadState();
    if (!state.event.awardsVotingOpen) {
      return {
        ok: false,
        error: "Awards voting has not been opened by the organiser.",
        status: 403,
      };
    }
    const award = state.awards.find((a) => a.id === awardId);
    if (!award) return { ok: false, error: "Award not found.", status: 404 };
    const nominee = state.guests.find((g) => g.id === nomineeGuestId);
    if (!nominee) return { ok: false, error: "Nominee not found.", status: 404 };

    const existing = state.awardVotes.find(
      (v) => v.awardId === awardId && v.voterGuestId === guestId
    );
    if (existing) {
      existing.nomineeGuestId = nomineeGuestId;
    } else {
      state.awardVotes.push({
        id: crypto.randomUUID(),
        eventId: state.event.id,
        awardId,
        voterGuestId: guestId,
        nomineeGuestId,
        createdAt: new Date().toISOString(),
      });
    }
    persistState(state);
    return { ok: true };
  }

  async resetDemo(): Promise<void> {
    const fresh = createDemoSeedState();
    persistState(fresh);
  }
}
