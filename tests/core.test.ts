import assert from "node:assert/strict";
import test from "node:test";
import { hashPin, verifyPin } from "../src/lib/auth/crypto";
import {
  checkRateLimit,
  recordFailedAttempt,
  resetAllRateLimits,
} from "../src/lib/auth/rate-limit";
import {
  computeImpostorRoundAwards,
  dealImpostors,
  findSmallestTeamId,
  generateBalancedTeams,
  generateSmartPairings,
} from "../src/lib/randomiser";
import {
  CURATED_GAMES_LIBRARY,
  isLegacySeededGame,
} from "../src/lib/data/games-library";
import {
  buildLeaderboardDTO,
  lookupInvitePreview,
  sanitizeGuestDashboard,
  sanitizePublicOverview,
  toGuestAdminDTO,
} from "../src/lib/data/dto";
import { createDemoSeedState } from "../src/lib/data/demo-seed";
import {
  getSpotifyPlaylistEmbedUrl,
  parseSpotifyOEmbedTitle,
  parseSpotifyPlaylistId,
  parseSpotifyTrackId,
} from "../src/lib/spotify";
import {
  applyRoundReveal,
  AUTO_PILOT_REVEAL_PAUSE_SECONDS,
  AUTO_PILOT_VOTE_SECONDS,
  buildNextPromptRoundState,
  buildNextRoundTimers,
  canAutoAdvanceRevealedRound,
  canForceRevealRound,
  CHARADES_WORDS_PER_ACTOR,
  CHARADES_WORDS_PER_TEAM,
  computeRoundScoreAwards,
  computeTriviaAwards,
  countEligibleResponses,
  finalizeTriviaRace,
  getCharadesCurrentPromptIndex,
  getCharadesWordsPerActor,
  getNextRoundReadyThreshold,
  getVoteDurationSeconds,
  handleCharadesAction,
  handleTriviaRaceAction,
  initCharadesState,
  initMafiaState,
  initTriviaRaceState,
  resolveImpostorLastShotPhase,
  resolveImpostorVotePhase,
  shouldAutoRevealRound,
  submitMafiaAction,
  TRIVIA_SPEED_BONUS_POINTS,
  usesManualReadyNext,
} from "../src/lib/game-autopilot";
import { CURATED_NICKNAMES, CURATED_SECRET_MISSIONS } from "../src/lib/data/games-library";
import {
  pickWhoDroppedTrack,
  pickWhoSaidItFact,
} from "../src/lib/randomiser";
import { sanitizeActiveGameDTO } from "../src/lib/data/dto";

test("PIN hashing and timing-safe verification", () => {
  const hash = hashPin("1234");
  assert.ok(hash.includes(":"));
  assert.equal(verifyPin("1234", hash), true);
  assert.equal(verifyPin("9999", hash), false);
  assert.equal(verifyPin("1234", "invalid-format"), false);
});

test("Rate limiter blocks after 5 failed attempts", () => {
  resetAllRateLimits();
  const key = "test:ip:guest1";
  for (let i = 0; i < 5; i += 1) {
    assert.equal(checkRateLimit(key).allowed, true);
    recordFailedAttempt(key);
  }
  const blocked = checkRateLimit(key);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds > 0);
});

test("Balanced teams include only checked-in guests and preserve locks", () => {
  const seed = createDemoSeedState();
  // Check in 5 guests only
  for (let i = 0; i < 5; i += 1) {
    seed.guests[i].checkedInAt = new Date().toISOString();
  }
  const lockedGuestId = seed.guests[0].id;
  const locks = new Map([[lockedGuestId, 1]]);
  const teams = generateBalancedTeams(seed.guests, 2, locks);

  assert.equal(teams.length, 2);
  const totalAssigned = teams.reduce((acc, t) => acc + t.members.length, 0);
  assert.equal(totalAssigned, 5);
  assert.ok(
    Math.abs(teams[0].members.length - teams[1].members.length) <= 1,
    "Team sizes should differ by at most 1"
  );
  assert.ok(
    teams[1].members.some((m) => m.guestId === lockedGuestId && m.isLocked),
    "Locked guest must remain in locked team"
  );
});

test("Smart pairings minimize repeated pairs across rounds", () => {
  const seed = createDemoSeedState();
  const checkedIn = seed.guests.slice(0, 6).map((g, i) => ({
    ...g,
    displayName: `Player ${i + 1}`,
    normalizedName: `player ${i + 1}`,
    checkedInAt: new Date().toISOString(),
  }));
  const round1 = generateSmartPairings(checkedIn, 2, []);
  assert.equal(round1.groups.length, 3);

  const pastMembers = round1.groups.flatMap((grp) =>
    grp.guestIds.map((guestId, idx) => ({
      id: `${grp.groupIndex}-${idx}`,
      eventId: seed.event.id,
      roundId: "r1",
      groupIndex: grp.groupIndex,
      guestId,
      isLocked: false,
    }))
  );

  const round2 = generateSmartPairings(checkedIn, 2, pastMembers);
  assert.equal(round2.repeatCount, 0, "Should find a 0-repeat pairing for 6 guests");
});

test("Guest DTO sanitization strips secrets, unrevealed teams, and pre-checkin missions", () => {
  const seed = createDemoSeedState();
  const targetGuest = seed.guests[1];
  targetGuest.secretMission = "TOP SECRET";
  targetGuest.nickname = "Secret Alias";

  const dtoBefore = sanitizeGuestDashboard({
    mode: "demo",
    event: seed.event,
    stages: seed.stages,
    currentGuest: targetGuest,
    allGuests: seed.guests,
    announcements: seed.announcements,
    teams: [
      {
        id: "t1",
        name: "Hidden Team",
        color: "#000",
        isRevealed: false,
        sortOrder: 0,
        members: [
          {
            guestId: targetGuest.id,
            displayName: targetGuest.displayName,
            nickname: "X",
            isLocked: false,
          },
        ],
      },
    ],
    pairingRounds: [],
    surprises: [],
    songs: seed.songs,
  });

  const serialized = JSON.stringify(dtoBefore);
  assert.equal(serialized.includes("TOP SECRET"), false);
  assert.equal(serialized.includes("Hidden Team"), false);
  assert.equal(serialized.includes(targetGuest.inviteCode), false);
  assert.equal(serialized.includes(targetGuest.pinHash), false);
  assert.equal(serialized.includes('"contributionStatus":'), false);
  assert.equal(serialized.includes('"contributionAmount":'), false);
  assert.equal(serialized.includes('"contributionNote":'), false);
  assert.equal(dtoBefore.self.missionsUnlocked, false);
});

test("Secret Ammo (funFact) never leaks to other guests and hidden quotes are stripped", () => {
  const seed = createDemoSeedState();
  const viewer = seed.guests[0];
  const other = seed.guests[1];
  other.funFact = "ONLY_ORGANISERS_SHOULD_SEE_THIS_FACT";

  const dto = sanitizeGuestDashboard({
    mode: "demo",
    event: seed.event,
    stages: seed.stages,
    currentGuest: viewer,
    allGuests: seed.guests,
    announcements: seed.announcements,
    teams: [],
    pairingRounds: [],
    surprises: [],
    songs: seed.songs,
  });

  const serialized = JSON.stringify(dto);
  assert.equal(serialized.includes("ONLY_ORGANISERS_SHOULD_SEE_THIS_FACT"), false);
  assert.equal(dto.self.funFact, viewer.funFact);

  const adminView = toGuestAdminDTO(other, seed.guests);
  assert.equal(adminView.funFact, "ONLY_ORGANISERS_SHOULD_SEE_THIS_FACT");
});

test("findSmallestTeamId selects team with fewest members for latecomer drop-in", () => {
  const teams = [
    { id: "team-a", sortOrder: 0 },
    { id: "team-b", sortOrder: 1 },
  ];
  const members = [
    { teamId: "team-a" },
    { teamId: "team-a" },
    { teamId: "team-b" },
  ];
  assert.equal(findSmallestTeamId(teams, members), "team-b");
  assert.equal(findSmallestTeamId([], members), null);
});

test("Pass 2 DTO sanitization strips unrevealed Who Said It authors, Mafia roles, Trivia answers, Poll tallies, and Award winners", () => {
  const seed = createDemoSeedState();
  const viewer = seed.guests[0];
  const other = seed.guests[1];
  const whoSaidItGame = seed.games.find((g) => g.slug === "who_said_it")!;
  const mafiaGame = seed.games.find((g) => g.slug === "mafia")!;

  // Case 1: Unrevealed Who Said It? + Unrevealed Poll + Hidden Leaderboard + Unrevealed Award
  const dto1 = sanitizeGuestDashboard({
    mode: "demo",
    event: { ...seed.event, leaderboardVisible: false },
    stages: seed.stages,
    currentGuest: viewer,
    allGuests: seed.guests,
    announcements: seed.announcements,
    teams: [],
    pairingRounds: [],
    surprises: [],
    songs: seed.songs,
    games: seed.games,
    gameSessions: [
      {
        id: "gs-1",
        eventId: seed.event.id,
        gameId: whoSaidItGame.id,
        status: "active",
        winnerSummary: "",
        roundState: {
          promptIndex: 0,
          whoSaidItAuthorId: other.id,
          whoSaidItQuote: "SECRET_FACT_QUOTE",
          isRevealed: false,
          responses: { [viewer.id]: other.id },
        },
        startedAt: new Date().toISOString(),
        endedAt: null,
      },
    ],
    gameScores: [
      {
        id: "sc-1",
        eventId: seed.event.id,
        sessionId: null,
        teamId: null,
        guestId: other.id,
        points: 25,
        note: "Hidden points",
        createdAt: new Date().toISOString(),
      },
    ],
    polls: [
      {
        id: "p1",
        eventId: seed.event.id,
        question: "Test Poll",
        status: "open",
        hideResultsUntilClosed: true,
        resultsRevealed: false,
        createdAt: new Date().toISOString(),
      },
    ],
    pollOptions: [
      { id: "o1", eventId: seed.event.id, pollId: "p1", label: "Opt A", sortOrder: 1 },
      { id: "o2", eventId: seed.event.id, pollId: "p1", label: "Opt B", sortOrder: 2 },
    ],
    pollVotes: [
      { id: "v1", eventId: seed.event.id, pollId: "p1", optionId: "o1", guestId: other.id, createdAt: new Date().toISOString() },
    ],
    awards: [
      {
        id: "aw-test",
        eventId: seed.event.id,
        title: "Secret Award",
        description: "",
        winnerGuestId: other.id,
        isRevealed: false,
        sortOrder: 1,
      },
    ],
  });

  assert.equal(dto1.activeGame?.revealedAuthorName, undefined);
  assert.equal(dto1.activeGame?.tally, undefined);
  assert.equal(dto1.polls[0].resultsVisible, false);
  assert.equal(dto1.polls[0].options[0].voteCount, undefined);
  assert.equal(dto1.leaderboard.visible, false);
  assert.equal(dto1.leaderboard.individuals.length, 0);
  assert.equal(dto1.awards[0].winnerName, null);

  // Lineup gamesLibrary strips prompts for lean sync payloads; activeGame carries sanitized prompts
  const trivia = dto1.gamesLibrary.find((g) => g.slug === "lagos_trivia")!;
  assert.equal(trivia.prompts.length, 0);
  const triviaActiveDto = sanitizeGuestDashboard({
    mode: "demo",
    event: seed.event,
    stages: seed.stages,
    currentGuest: viewer,
    allGuests: seed.guests,
    announcements: seed.announcements,
    teams: [],
    pairingRounds: [],
    surprises: [],
    songs: seed.songs,
    games: seed.games,
    gameSessions: [
      {
        id: "gs-trivia-priv",
        eventId: seed.event.id,
        gameId: trivia.id,
        status: "active",
        winnerSummary: "",
        roundState: {
          promptIndex: 0,
          isRevealed: false,
          responses: {},
        },
        startedAt: new Date().toISOString(),
        endedAt: null,
      },
    ],
  });
  assert.ok((triviaActiveDto.activeGame?.game.prompts.length ?? 0) >= 25);
  assert.equal(
    triviaActiveDto.activeGame!.game.prompts.some(
      (p) => "answer" in p || "authorName" in p
    ),
    false
  );

  // Case 2: Mafia secret role only returns viewer's own role
  const dto2 = sanitizeGuestDashboard({
    mode: "demo",
    event: seed.event,
    stages: seed.stages,
    currentGuest: viewer,
    allGuests: seed.guests,
    announcements: seed.announcements,
    teams: [],
    pairingRounds: [],
    surprises: [],
    songs: seed.songs,
    games: seed.games,
    gameSessions: [
      {
        id: "gs-2",
        eventId: seed.event.id,
        gameId: mafiaGame.id,
        status: "active",
        winnerSummary: "",
        roundState: {
          promptIndex: 0,
          isRevealed: false,
          responses: {},
          rolesByGuestId: { [viewer.id]: "Detective", [other.id]: "Mafia" },
        },
        startedAt: new Date().toISOString(),
        endedAt: null,
      },
    ],
  });

  assert.equal(dto2.activeGame?.mySecretRole, "Detective");
  assert.equal("rolesByGuestId" in (dto2.activeGame ?? {}), false);
  assert.equal(JSON.stringify(dto2.activeGame).includes(other.id), false);
});

test("buildLeaderboardDTO aggregates team and individual scores accurately", () => {
  const seed = createDemoSeedState();
  const g1 = seed.guests[0];
  const g2 = seed.guests[1];
  const teams = [
    {
      id: "t1",
      name: "Team Agbado",
      color: "#143B2B",
      isRevealed: true,
      sortOrder: 0,
      members: [],
    },
    {
      id: "t2",
      name: "Team Palm Wine",
      color: "#2B593F",
      isRevealed: true,
      sortOrder: 1,
      members: [],
    },
  ];
  const scores = [
    { id: "s1", eventId: seed.event.id, sessionId: null, teamId: "t2", guestId: null, points: 30, note: "Charades", createdAt: "" },
    { id: "s2", eventId: seed.event.id, sessionId: null, teamId: "t1", guestId: null, points: 10, note: "Trivia", createdAt: "" },
    { id: "s3", eventId: seed.event.id, sessionId: null, teamId: "t2", guestId: null, points: 15, note: "Bonus", createdAt: "" },
    { id: "s4", eventId: seed.event.id, sessionId: null, teamId: null, guestId: g2.id, points: 20, note: "Two Truths", createdAt: "" },
    { id: "s5", eventId: seed.event.id, sessionId: null, teamId: null, guestId: g1.id, points: 10, note: "Guess", createdAt: "" },
  ];

  const board = buildLeaderboardDTO(teams, seed.guests, scores, true, "games");
  assert.equal(board.visible, true);
  assert.equal(board.teams[0].name, "Team Palm Wine");
  assert.equal(board.teams[0].points, 45);
  assert.equal(board.teams[1].points, 10);
  assert.equal(board.individuals[0].guestId, g2.id);
  assert.equal(board.individuals[0].points, 20);
});

test("Spotify URL parsing extracts track/playlist IDs and builds clean embeds", () => {
  assert.equal(
    parseSpotifyTrackId("https://open.spotify.com/track/5FG7Tl93LdH117jEKYl3Wg?si=abc123"),
    "5FG7Tl93LdH117jEKYl3Wg"
  );
  assert.equal(
    parseSpotifyTrackId("https://open.spotify.com/intl-en/track/5YbPxJwPfrj7uswNwoF1pJ"),
    "5YbPxJwPfrj7uswNwoF1pJ"
  );
  assert.equal(
    parseSpotifyTrackId("spotify:track:0WtM2NBVQNNJLh6scP13H8"),
    "0WtM2NBVQNNJLh6scP13H8"
  );
  assert.equal(parseSpotifyTrackId("https://example.com/not-spotify"), null);

  assert.equal(
    parseSpotifyPlaylistId("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=1"),
    "37i9dQZF1DXcBWIGoYBM5M"
  );
  assert.equal(
    getSpotifyPlaylistEmbedUrl("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M"),
    "https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M?theme=0"
  );

  assert.deepEqual(
    parseSpotifyOEmbedTitle("Essence - song and lyrics by Wizkid, Tems | Spotify"),
    { title: "Essence", artist: "Wizkid, Tems" }
  );
  assert.deepEqual(parseSpotifyOEmbedTitle("Last Last", "Burna Boy"), {
    title: "Last Last",
    artist: "Burna Boy",
  });
});

test("Secret 3-song cap & anonymous playlist DTOs hide submitters from other guests", () => {
  const seed = createDemoSeedState();
  assert.equal(seed.event.maxSongsPerGuest, 3);

  const viewer = seed.guests[0]; // g-ayomide-a submitted song-1
  const dto = sanitizeGuestDashboard({
    mode: "demo",
    event: seed.event,
    stages: seed.stages,
    currentGuest: viewer,
    allGuests: seed.guests,
    announcements: seed.announcements,
    teams: [],
    pairingRounds: [],
    surprises: [],
    songs: seed.songs,
  });

  const approvedSerialized = JSON.stringify(dto.playlist.approvedSongs);
  assert.equal(approvedSerialized.includes("submittedByName"), false);
  assert.equal(approvedSerialized.includes("submittedByGuestId"), false);
  assert.equal(approvedSerialized.includes("g-david"), false);

  const myTrack = dto.playlist.approvedSongs.find((s) => s.id === "song-1")!;
  const otherTrack = dto.playlist.approvedSongs.find((s) => s.id === "song-2")!;
  assert.equal(myTrack.isMine, true);
  assert.equal(otherTrack.isMine, false);
});

test("Who Dropped This Track DTO never leaks submitter ID or name before Admin reveals", () => {
  const seed = createDemoSeedState();
  const viewer = seed.guests[0];
  const other = seed.guests[1];
  const trackGame = seed.games.find((g) => g.slug === "who_dropped_track")!;

  const hiddenDto = sanitizeGuestDashboard({
    mode: "demo",
    event: seed.event,
    stages: seed.stages,
    currentGuest: viewer,
    allGuests: seed.guests,
    announcements: seed.announcements,
    teams: [],
    pairingRounds: [],
    surprises: [],
    songs: seed.songs,
    games: seed.games,
    gameSessions: [
      {
        id: "gs-track-1",
        eventId: seed.event.id,
        gameId: trackGame.id,
        status: "active",
        winnerSummary: "",
        roundState: {
          promptIndex: 0,
          trackSongId: "song-2",
          trackTitle: "Last Last",
          trackArtist: "Burna Boy",
          trackSpotifyUrl: "https://open.spotify.com/track/5YbPxJwPfrj7uswNwoF1pJ",
          trackSpotifyTrackId: "5YbPxJwPfrj7uswNwoF1pJ",
          trackArtworkUrl: "",
          trackSubmitterId: other.id,
          isRevealed: false,
          responses: { [viewer.id]: other.id },
        },
        startedAt: new Date().toISOString(),
        endedAt: null,
      },
    ],
  });

  assert.equal(hiddenDto.activeGame?.currentTrack?.title, "Last Last");
  assert.equal(hiddenDto.activeGame?.revealedAuthorName, undefined);
  assert.equal(hiddenDto.activeGame?.tally, undefined);
  assert.equal("trackSubmitterId" in (hiddenDto.activeGame ?? {}), false);

  const revealedDto = sanitizeGuestDashboard({
    mode: "demo",
    event: seed.event,
    stages: seed.stages,
    currentGuest: viewer,
    allGuests: seed.guests,
    announcements: seed.announcements,
    teams: [],
    pairingRounds: [],
    surprises: [],
    songs: seed.songs,
    games: seed.games,
    gameSessions: [
      {
        id: "gs-track-1",
        eventId: seed.event.id,
        gameId: trackGame.id,
        status: "active",
        winnerSummary: "",
        roundState: {
          promptIndex: 0,
          trackSongId: "song-2",
          trackTitle: "Last Last",
          trackArtist: "Burna Boy",
          trackSpotifyUrl: "https://open.spotify.com/track/5YbPxJwPfrj7uswNwoF1pJ",
          trackSpotifyTrackId: "5YbPxJwPfrj7uswNwoF1pJ",
          trackArtworkUrl: "",
          trackSubmitterId: other.id,
          isRevealed: true,
          responses: { [viewer.id]: other.id },
        },
        startedAt: new Date().toISOString(),
        endedAt: null,
      },
    ],
  });

  assert.equal(revealedDto.activeGame?.revealedAuthorName, other.displayName);
  assert.equal(revealedDto.activeGame?.tally?.[0]?.count, 1);
});

test("Impostor (Undercover) mode deals 1–2 impostors and never leaks the secret word or word bank to Impostors", () => {
  const seed = createDemoSeedState();
  const impostorGame = seed.games.find((g) => g.slug === "impostor")!;
  assert.ok(impostorGame, "Impostor game should exist in seeded library");

  const smallGroup = seed.guests.slice(0, 5);
  assert.equal(dealImpostors(smallGroup).length, 1);

  const largeGroup = seed.guests.slice(0, 9);
  assert.equal(dealImpostors(largeGroup).length, 2);

  const impostorGuest = seed.guests[0];
  const crewGuest = seed.guests[1];

  const baseParams = {
    mode: "demo" as const,
    event: seed.event,
    stages: seed.stages,
    allGuests: seed.guests,
    announcements: seed.announcements,
    teams: [],
    pairingRounds: [],
    surprises: [],
    songs: seed.songs,
    games: seed.games,
  };

  const sessionHidden = {
    id: "gs-imp-1",
    eventId: seed.event.id,
    gameId: impostorGame.id,
    status: "active" as const,
    winnerSummary: "",
    roundState: {
      promptIndex: 3,
      impostorTopic: "Third Mainland Bridge",
      impostorIds: [impostorGuest.id],
      isRevealed: false,
      responses: { [crewGuest.id]: impostorGuest.id },
    },
    startedAt: new Date().toISOString(),
    endedAt: null,
  };

  // Impostor view: sees isImpostor=true, word=null, and secret word never appears anywhere in DTO
  // Yet promptIndex & totalPrompts still track the round accurately so client card state resets on Next!
  const impostorDto = sanitizeGuestDashboard({
    ...baseParams,
    currentGuest: impostorGuest,
    gameSessions: [sessionHidden],
  });
  const libEntry = impostorDto.gamesLibrary.find((g) => g.slug === "impostor")!;
  assert.equal(libEntry.prompts.length, 0);
  assert.equal(impostorDto.activeGame?.promptIndex, 3);
  assert.equal(impostorDto.activeGame?.totalPrompts, impostorGame.prompts.length);
  assert.deepEqual(impostorDto.activeGame?.impostorCard, {
    isImpostor: true,
    word: null,
    categoryHint: impostorGame.prompts[3]?.categoryHint ?? null,
  });
  assert.equal(
    JSON.stringify(impostorDto.activeGame).includes("Third Mainland Bridge"),
    false
  );
  assert.equal(impostorDto.activeGame?.revealedImpostorNames, undefined);

  // Crew view: sees secret word, but does NOT see impostor IDs before reveal
  const crewDto = sanitizeGuestDashboard({
    ...baseParams,
    currentGuest: crewGuest,
    gameSessions: [sessionHidden],
  });
  assert.deepEqual(crewDto.activeGame?.impostorCard, {
    isImpostor: false,
    word: "Third Mainland Bridge",
    categoryHint: null,
  });
  assert.equal(crewDto.activeGame?.revealedImpostorNames, undefined);
  assert.equal("impostorIds" in (crewDto.activeGame ?? {}), false);

  // Revealed view: returns impostor names & secret topic
  const revealedDto = sanitizeGuestDashboard({
    ...baseParams,
    currentGuest: crewGuest,
    gameSessions: [
      {
        ...sessionHidden,
        roundState: { ...sessionHidden.roundState, isRevealed: true },
      },
    ],
  });
  assert.deepEqual(revealedDto.activeGame?.revealedImpostorNames, [
    impostorGuest.displayName,
  ]);
  assert.equal(
    revealedDto.activeGame?.revealedImpostorTopic,
    "Third Mainland Bridge"
  );
});

test("computeImpostorRoundAwards awards +10 to spotters and +20 to surviving impostors", () => {
  // Case 1: Impostor caught (highest vote count) -> spotters get +10, impostor gets 0
  const caught = computeImpostorRoundAwards(["imp-1"], {
    "crew-1": "imp-1",
    "crew-2": "imp-1",
    "crew-3": "crew-2",
    "imp-1": "imp-1", // Impostor voting for themselves must NEVER earn spotter pts
  });
  assert.deepEqual(caught, [
    { guestId: "crew-1", points: 10, note: "Impostor spotted" },
    { guestId: "crew-2", points: 10, note: "Impostor spotted" },
  ]);

  // Case 2: Impostor survives (someone else got more votes) -> spotter gets +10, surviving impostor gets +20
  const survived = computeImpostorRoundAwards(["imp-1"], {
    "crew-1": "crew-2",
    "crew-2": "crew-3",
    "crew-3": "crew-2",
    "crew-4": "imp-1",
  });
  assert.deepEqual(survived, [
    { guestId: "crew-4", points: 10, note: "Impostor spotted" },
    { guestId: "imp-1", points: 20, note: "Impostor survived" },
  ]);

  // Case 3: No votes cast -> no points awarded
  assert.deepEqual(computeImpostorRoundAwards(["imp-1"], {}), []);
});

test("isLegacySeededGame detects pre-overhaul corny games and accepts all updated Lagos games", () => {
  for (const g of CURATED_GAMES_LIBRARY) {
    assert.equal(
      isLegacySeededGame(g),
      false,
      `Updated curated game ${g.slug} should not be flagged as legacy`
    );
  }

  assert.equal(
    isLegacySeededGame({
      slug: "photo_scavenger",
      name: "Park Photo Scavenger Hunt",
      prompts: [
        {
          id: "ps-3",
          text: "An action mid-air jump shot where everyone looks effortlessly cool.",
          tag: "fun",
        },
      ],
    }),
    true
  );

  assert.equal(
    isLegacySeededGame({
      slug: "real_talk_swap",
      name: "Real Talk Pair Swap",
      prompts: [
        {
          id: "rt-8",
          text: "What does a truly great Sunday look like for you?",
          tag: "connection",
        },
      ],
    }),
    true
  );

  assert.equal(
    isLegacySeededGame({
      slug: "most_likely_to",
      name: "Who's Most Likely To",
      prompts: [
        {
          id: "ml-11",
          text: "Most likely to quietly remember everyone's birthday and coffee order.",
          tag: "connection",
        },
      ],
    }),
    true
  );
});

test("lookupInvitePreview matches codes case-insensitively, returns only safe preview fields, and returns null for unknown codes", () => {
  const seed = createDemoSeedState();
  const preview = lookupInvitePreview(seed.event, seed.guests, " dav-404 ");
  assert.ok(preview, "Should match DAV-404 case-insensitively with whitespace");

  const expectedKeys = [
    "activeStageKey",
    "displayName",
    "dressCode",
    "eventDate",
    "eventName",
    "firstName",
    "inviteCode",
    "maxSongsPerGuest",
    "passNumber",
    "rsvpStatus",
    "totalGuests",
    "venueAddress",
    "venueName",
  ].sort();
  assert.deepEqual(Object.keys(preview).sort(), expectedKeys);

  assert.equal(preview.inviteCode, "DAV-404");
  assert.equal(preview.displayName, "David");
  assert.equal(preview.firstName, "David");
  assert.equal(preview.activeStageKey, seed.event.activeStageKey);
  assert.ok(preview.passNumber >= 1 && preview.passNumber <= preview.totalGuests);
  assert.equal(preview.totalGuests >= 11, true);
  assert.equal(preview.maxSongsPerGuest, 3);

  const serialized = JSON.stringify(preview);
  assert.equal(serialized.includes("pinHash"), false);
  assert.equal(serialized.includes("secretMission"), false);
  assert.equal(serialized.includes("funFact"), false);
  assert.equal(serialized.includes("contribution"), false);

  assert.equal(lookupInvitePreview(seed.event, seed.guests, "NOPE-999"), null);
  assert.equal(lookupInvitePreview(seed.event, seed.guests, "   "), null);
});

test("Auto-Pilot triggers reveal only when all checked-in guests vote or timer expires, never leaks hidden answers pre-reveal, and awards points idempotently", () => {
  const seed = createDemoSeedState();
  const guests = seed.guests.slice(0, 4).map((g, i) => ({
    ...g,
    checkedInAt: i < 2 ? new Date().toISOString() : null, // 2 checked in, 2 unchecked
  }));
  const [checkedA, checkedB, uncheckedC] = guests;

  const wsiGame = seed.games.find((g) => g.slug === "who_said_it")!;
  const baseRound = {
    roundNumber: 1,
    promptIndex: 0,
    whoSaidItAuthorId: checkedB.id,
    whoSaidItQuote: "I once lost my car keys inside the fridge.",
    isRevealed: false,
    pointsAwarded: false,
    responses: { [checkedA.id]: checkedB.id },
    ...buildNextRoundTimers("who_said_it", true, 1_000_000),
  };

  // Only 1 of 2 checked-in guests voted -> must NOT auto-reveal yet
  assert.deepEqual(countEligibleResponses(baseRound.responses, guests), {
    lockedIn: 1,
    totalEligible: 2,
  });
  assert.equal(
    shouldAutoRevealRound({
      gameSlug: "who_said_it",
      roundState: baseRound,
      guests,
      nowMs: 1_010_000,
    }),
    false
  );

  // Even if an unchecked guest somehow responded, still 1 of 2 checked-in -> must stay hidden
  const withUncheckedVote = {
    ...baseRound,
    responses: { ...baseRound.responses, [uncheckedC.id]: checkedA.id },
  };
  assert.equal(
    shouldAutoRevealRound({
      gameSlug: "who_said_it",
      roundState: withUncheckedVote,
      guests,
      nowMs: 1_010_000,
    }),
    false
  );

  // Pre-reveal DTO check: zero leak of author or tally, accurate locked-in/eligible counts
  const hiddenDto = sanitizeGuestDashboard({
    mode: "demo",
    event: seed.event,
    stages: seed.stages,
    currentGuest: checkedA,
    allGuests: guests,
    announcements: seed.announcements,
    teams: [],
    pairingRounds: [],
    surprises: [],
    songs: seed.songs,
    games: seed.games,
    gameSessions: [
      {
        id: "gs-auto-1",
        eventId: seed.event.id,
        gameId: wsiGame.id,
        status: "active",
        winnerSummary: "",
        roundState: baseRound,
        startedAt: new Date(1_000_000).toISOString(),
        endedAt: null,
      },
    ],
  });
  assert.equal(hiddenDto.activeGame?.roundNumber, 1);
  assert.equal(hiddenDto.activeGame?.eligibleVoters, 2);
  assert.equal(hiddenDto.activeGame?.totalResponses, 1);
  assert.equal(hiddenDto.activeGame?.autoPilot, true);
  assert.equal(hiddenDto.activeGame?.revealedAuthorName, undefined);
  assert.equal(hiddenDto.activeGame?.tally, undefined);
  assert.equal("whoSaidItAuthorId" in (hiddenDto.activeGame ?? {}), false);

  // Final checked-in guest votes -> triggers auto-reveal immediately
  const allVotedRound = {
    ...baseRound,
    responses: { ...baseRound.responses, [checkedB.id]: checkedA.id },
  };
  assert.equal(
    shouldAutoRevealRound({
      gameSlug: "who_said_it",
      roundState: allVotedRound,
      guests,
      nowMs: 1_010_000,
    }),
    true
  );

  // Timer expiry also triggers auto-reveal even without all votes
  assert.equal(
    shouldAutoRevealRound({
      gameSlug: "who_said_it",
      roundState: baseRound,
      guests,
      nowMs: 1_000_000 + getVoteDurationSeconds("who_said_it") * 1000,
    }),
    true
  );

  // applyRoundReveal for talking games (who_said_it) sets autoAdvanceAt=null & nextRoundReadyIds=[]
  const revealNow = 1_020_000;
  const { nextRoundState, scoreAwards } = applyRoundReveal({
    gameSlug: "who_said_it",
    gameName: wsiGame.name,
    roundState: allVotedRound,
    autoAwardPoints: true,
    nowMs: revealNow,
  });
  assert.equal(nextRoundState.isRevealed, true);
  assert.equal(nextRoundState.pointsAwarded, true);
  assert.equal(nextRoundState.roundEndsAt, null);
  assert.equal(nextRoundState.autoAdvanceAt, null);
  assert.deepEqual(nextRoundState.nextRoundReadyIds, []);
  assert.deepEqual(scoreAwards, [
    {
      guestId: checkedA.id,
      points: 10,
      note: `${wsiGame.name} correct guess`,
    },
  ]);

  // Idempotent guard: repeated call after pointsAwarded must NOT double-award
  assert.deepEqual(
    computeRoundScoreAwards({
      gameSlug: "who_said_it",
      gameName: wsiGame.name,
      roundState: nextRoundState,
    }),
    []
  );

  // Talking games never auto-advance on a timer
  assert.equal(
    canAutoAdvanceRevealedRound(
      nextRoundState,
      revealNow + AUTO_PILOT_REVEAL_PAUSE_SECONDS * 1000
    ),
    false
  );

  // Trivia still keeps 12s autoAdvanceAt pause
  const triviaReveal = applyRoundReveal({
    gameSlug: "lagos_trivia",
    gameName: "Trivia",
    roundState: {
      promptIndex: 0,
      isRevealed: false,
      autoPilot: true,
      responses: {},
    },
    autoAwardPoints: false,
    nowMs: revealNow,
  });
  assert.equal(
    triviaReveal.nextRoundState.autoAdvanceAt,
    new Date(revealNow + AUTO_PILOT_REVEAL_PAUSE_SECONDS * 1000).toISOString()
  );
  assert.equal(
    canAutoAdvanceRevealedRound(triviaReveal.nextRoundState, revealNow + 5_000),
    false
  );
  assert.equal(
    canAutoAdvanceRevealedRound(
      { ...triviaReveal.nextRoundState, autoPilot: false },
      revealNow + AUTO_PILOT_REVEAL_PAUSE_SECONDS * 1000
    ),
    false
  );
  assert.equal(
    canAutoAdvanceRevealedRound(
      triviaReveal.nextRoundState,
      revealNow + AUTO_PILOT_REVEAL_PAUSE_SECONDS * 1000
    ),
    true
  );

  const advancedState = buildNextPromptRoundState({
    game: wsiGame,
    currentRoundState: nextRoundState,
    guests,
    songs: seed.songs,
    includeSpicyPrompts: true,
    delta: 1,
    nowMs: 1_035_000,
  });
  assert.equal(advancedState.roundNumber, 2);
  assert.equal(advancedState.isRevealed, false);
  assert.equal(advancedState.pointsAwarded, false);
  assert.deepEqual(advancedState.responses, {});
  assert.deepEqual(advancedState.nextRoundReadyIds, []);
  assert.equal(advancedState.autoAdvanceAt, null);
  assert.equal(
    advancedState.roundEndsAt,
    new Date(1_035_000 + AUTO_PILOT_VOTE_SECONDS * 1000).toISOString()
  );
});

test("Auto-Pilot awards points cleanly for two_truths, who_dropped_track, and impostor", () => {
  const twoTruthsAwards = computeRoundScoreAwards({
    gameSlug: "two_truths",
    gameName: "Two Truths & a Lie",
    correctChoiceOverride: "2",
    roundState: {
      promptIndex: 0,
      isRevealed: false,
      responses: { g1: "2", g2: "1", g3: "2" },
    },
  });
  assert.deepEqual(twoTruthsAwards, [
    { guestId: "g1", points: 10, note: "Two Truths & a Lie correct guess" },
    { guestId: "g3", points: 10, note: "Two Truths & a Lie correct guess" },
  ]);

  const trackAwards = computeRoundScoreAwards({
    gameSlug: "who_dropped_track",
    gameName: "Who Dropped This Track?",
    roundState: {
      promptIndex: 0,
      trackSubmitterId: "g2",
      isRevealed: false,
      responses: { g1: "g2", g2: "g1" },
    },
  });
  assert.deepEqual(trackAwards, [
    {
      guestId: "g1",
      points: 10,
      note: "Who Dropped This Track? correct guess",
    },
  ]);

  const impostorReveal = applyRoundReveal({
    gameSlug: "impostor",
    gameName: "Impostor (Undercover)",
    roundState: {
      roundNumber: 1,
      promptIndex: 0,
      impostorIds: ["imp-1"],
      impostorTopic: "Owambe",
      isRevealed: false,
      autoPilot: true,
      responses: { "crew-1": "imp-1", "imp-1": "crew-1" },
    },
    autoAwardPoints: true,
    nowMs: 2_000_000,
  });
  assert.equal(impostorReveal.nextRoundState.isRevealed, true);
  assert.equal(impostorReveal.nextRoundState.pointsAwarded, true);
  assert.deepEqual(impostorReveal.scoreAwards, [
    { guestId: "crew-1", points: 10, note: "Impostor spotted" },
  ]);
});

test("10-game library removes #10/#11 and upgrades prompt depths cleanly", () => {
  assert.equal(CURATED_GAMES_LIBRARY.length, 10);
  const slugs = new Set(CURATED_GAMES_LIBRARY.map((g) => g.slug));
  assert.equal(slugs.has("music_guessing"), false);
  assert.equal(slugs.has("photo_scavenger"), false);
  assert.equal(CURATED_SECRET_MISSIONS.length, 14);

  const bySlug = new Map(CURATED_GAMES_LIBRARY.map((g) => [g.slug, g]));
  assert.equal(bySlug.get("most_likely_to")?.prompts.length, 25);
  assert.equal(bySlug.get("would_you_rather")?.prompts.length, 20);
  assert.equal(bySlug.get("who_said_it")?.prompts.length, 10);
  assert.equal(bySlug.get("impostor")?.prompts.length, 25);
  assert.ok(
    bySlug.get("impostor")!.prompts.every((p) => Boolean(p.categoryHint)),
    "Every Impostor word must include a categoryHint"
  );
  assert.equal(bySlug.get("real_talk_swap")?.prompts.length, 15);
  assert.equal(bySlug.get("charades")?.prompts.length, 40);
  assert.equal(bySlug.get("lagos_trivia")?.prompts.length, 30);
  assert.equal(bySlug.get("lagos_trivia")?.name, "Knowledge Rival");
  assert.equal(
    isLegacySeededGame({
      slug: "charades",
      name: "Charades",
      prompts: bySlug.get("charades")!.prompts.slice(0, 24),
    }),
    true
  );
  assert.equal(
    isLegacySeededGame({
      slug: "lagos_trivia",
      name: "General Knowledge & Crew Trivia",
      prompts: bySlug.get("lagos_trivia")!.prompts.slice(0, 25),
    }),
    true
  );
  // Ensure Flux lore questions are spread evenly (6 total, never clustered consecutively)
  const triviaPrompts = bySlug.get("lagos_trivia")!.prompts;
  const fluxIndices = triviaPrompts
    .map((p, idx) =>
      /Amuza|Ayomide|Joba|David|Abolaji/i.test(p.text) ? idx : -1
    )
    .filter((idx) => idx >= 0);
  assert.equal(fluxIndices.length, 6);
  for (let i = 1; i < fluxIndices.length; i += 1) {
    assert.ok(
      fluxIndices[i] - fluxIndices[i - 1] >= 3,
      "Flux lore trivia questions must be spaced out"
    );
  }
  assert.ok(
    bySlug
      .get("lagos_trivia")!
      .prompts.every(
        (p) =>
          p.optionA &&
          p.optionB &&
          p.optionC &&
          p.optionD &&
          ["A", "B", "C", "D"].includes(p.answer ?? "")
      ),
    "Every Trivia question must have A/B/C/D options and a valid answer"
  );
});

test("Smart mixed pairing produces 2 pairs + 2 trios (zero male-only pairs) for 4F + 6M", () => {
  const base = createDemoSeedState();
  const names = [
    "Abolaji Aina",
    "Akorede Amuza",
    "Araoluwa",
    "Ayomide Adelabu",
    "Ayomide Aderotoye",
    "David Olaloyan",
    "Favour Ogbe",
    "Joshua Ilesanmi",
    "Oluwajoba Oladiti",
    "Taiwo Amosu",
  ];
  const cohort = names.map((displayName, i) => ({
    ...base.guests[0],
    id: `c-${i}`,
    displayName,
    normalizedName: displayName.toLowerCase(),
    checkedInAt: new Date().toISOString(),
  }));
  const femaleIds = new Set(
    cohort
      .filter((g) =>
        ["Araoluwa", "Ayomide Aderotoye", "Favour Ogbe", "Oluwajoba Oladiti"].includes(
          g.displayName
        )
      )
      .map((g) => g.id)
  );
  const res = generateSmartPairings(cohort, 2, []);
  assert.equal(res.groups.length, 4);
  const sizes = res.groups.map((g) => g.guestIds.length).sort();
  assert.deepEqual(sizes, [2, 2, 3, 3]);
  for (const grp of res.groups) {
    assert.ok(
      grp.guestIds.some((id) => femaleIds.has(id)),
      "Every group must include at least one female guest"
    );
  }
});

test("Who Said It mixes RSVP fun facts and Flux group chat quotes", () => {
  const seed = createDemoSeedState();
  const wsiGame = CURATED_GAMES_LIBRARY.find((g) => g.slug === "who_said_it")!;
  const sources = new Set<string>();
  for (let i = 0; i < 60; i += 1) {
    const pick = pickWhoSaidItFact(seed.guests, undefined, wsiGame.prompts);
    assert.ok(pick);
    sources.add(pick.source);
  }
  assert.ok(sources.has("rsvp"));
  assert.ok(sources.has("group_chat"));
});

test("Two Truths speaker secret lie never leaks pre-reveal and awards +20 when majority is fooled", () => {
  const seed = createDemoSeedState();
  const [speaker, v1, v2, v3] = seed.guests.slice(0, 4).map((g) => ({
    ...g,
    checkedInAt: new Date().toISOString(),
  }));
  const ttGame = seed.games.find((g) => g.slug === "two_truths")!;
  const guestsById = new Map([speaker, v1, v2, v3].map((g) => [g.id, g]));

  const roundState = {
    roundNumber: 1,
    promptIndex: 0,
    spotlightGuestId: speaker.id,
    speakerLieChoice: "2",
    isRevealed: false,
    pointsAwarded: false,
    responses: { [v1.id]: "1", [v2.id]: "3", [v3.id]: "2" },
    autoPilot: true,
    roundEndsAt: new Date(Date.now() + 30_000).toISOString(),
  };

  // Pre-reveal DTO must NOT leak speakerLieChoice to non-spotlight viewers
  const voterDto = sanitizeActiveGameDTO({
    session: {
      id: "s-tt",
      eventId: seed.event.id,
      gameId: ttGame.id,
      status: "active",
      winnerSummary: "",
      roundState,
      startedAt: new Date().toISOString(),
      endedAt: null,
    },
    game: ttGame,
    includeSpicyPrompts: true,
    guestsById,
    currentGuestId: v1.id,
  });
  assert.equal(voterDto?.isSpotlightMe, false);
  assert.equal(voterDto?.speakerLieLocked, true);
  assert.equal(voterDto?.revealedCorrectChoice, undefined);
  assert.equal("speakerLieChoice" in (voterDto ?? {}), false);

  // Speaker view DOES retain their own locked myChoice so the button stays highlighted
  const speakerDto = sanitizeActiveGameDTO({
    session: {
      id: "s-tt",
      eventId: seed.event.id,
      gameId: ttGame.id,
      status: "active",
      winnerSummary: "",
      roundState,
      startedAt: new Date().toISOString(),
      endedAt: null,
    },
    game: ttGame,
    includeSpicyPrompts: true,
    guestsById,
    currentGuestId: speaker.id,
  });
  assert.equal(speakerDto?.isSpotlightMe, true);
  assert.equal(speakerDto?.myChoice, "2");
  assert.equal(speakerDto?.revealedCorrectChoice, undefined);

  // Speaker got 2/3 wrong (1/3 right < ceil(3/2)=2) -> speaker earns +20, v3 earns +10
  const awards = computeRoundScoreAwards({
    gameSlug: "two_truths",
    gameName: ttGame.name,
    roundState,
  });
  assert.deepEqual(awards, [
    { guestId: v3.id, points: 10, note: `${ttGame.name} correct guess` },
    { guestId: speaker.id, points: 20, note: "Two Truths & a Lie fooled the crew" },
  ]);
});

test("Impostor Last-Shot hides secret word while Civilians confirm +5 pts", () => {
  const seed = createDemoSeedState();
  const [imp, c1, c2] = seed.guests.slice(0, 3).map((g) => ({
    ...g,
    checkedInAt: new Date().toISOString(),
  }));
  const impGame = seed.games.find((g) => g.slug === "impostor")!;
  const guestsById = new Map([imp, c1, c2].map((g) => [g.id, g]));

  const votedState = {
    roundNumber: 1,
    promptIndex: 0,
    impostorIds: [imp.id],
    impostorTopic: "Shawarma",
    impostorCategoryHint: "Food",
    impostorPhase: "voting" as const,
    isRevealed: false,
    pointsAwarded: false,
    responses: { [c1.id]: imp.id, [c2.id]: imp.id, [imp.id]: c1.id },
    autoPilot: true,
  };

  const toLastShot = resolveImpostorVotePhase({
    gameName: impGame.name,
    roundState: votedState,
    nowMs: 1_000_000,
  });
  assert.equal(toLastShot.nextRoundState.impostorPhase, "last_shot");
  assert.equal(toLastShot.nextRoundState.isRevealed, false);
  assert.deepEqual(toLastShot.nextRoundState.impostorCaughtIds, [imp.id]);

  // Secret word must remain hidden during last_shot!
  const impDto = sanitizeActiveGameDTO({
    session: {
      id: "s-imp",
      eventId: seed.event.id,
      gameId: impGame.id,
      status: "active",
      winnerSummary: "",
      roundState: toLastShot.nextRoundState,
      startedAt: new Date().toISOString(),
      endedAt: null,
    },
    game: impGame,
    includeSpicyPrompts: true,
    guestsById,
    currentGuestId: imp.id,
  });
  assert.equal(impDto?.impostorPhase, "last_shot");
  assert.equal(impDto?.impostorCard?.categoryHint, "Food");
  assert.equal(impDto?.revealedImpostorTopic, undefined);

  // Civilians confirm Yes -> Impostor earns +5 Last-Shot bonus, spotters earn +10
  const finalized = resolveImpostorLastShotPhase({
    gameName: impGame.name,
    roundState: {
      ...toLastShot.nextRoundState,
      impostorLastShotVotes: { [c1.id]: "yes", [c2.id]: "yes" },
    },
    nowMs: 1_010_000,
  });
  assert.equal(finalized.nextRoundState.isRevealed, true);
  assert.equal(finalized.nextRoundState.impostorPhase, "revealed");
  assert.ok(
    finalized.scoreAwards.some(
      (a) => a.guestId === imp.id && a.points === 5
    )
  );
  assert.ok(
    finalized.scoreAwards.some(
      (a) => a.guestId === c1.id && a.points === 10
    )
  );
});

test("Zero-Host Mafia runs Peek -> Night (save & clue) -> Day Vote -> Game Over with auto scoring and zero role leaks", () => {
  const seed = createDemoSeedState();
  const players = seed.guests.slice(0, 5).map((g) => ({
    ...g,
    checkedInAt: new Date().toISOString(),
  }));
  const [maf, doc, det, v1, v2] = players;
  const roles = {
    [maf.id]: "Mafia" as const,
    [doc.id]: "Doctor" as const,
    [det.id]: "Detective" as const,
    [v1.id]: "Villager" as const,
    [v2.id]: "Villager" as const,
  };
  let rs = {
    roundNumber: 1,
    promptIndex: 0,
    isRevealed: false,
    pointsAwarded: false,
    responses: {},
    rolesByGuestId: roles,
    mafia: initMafiaState(players, roles, 1_000_000),
  };

  // All peek ready -> Night 1
  for (const p of players) {
    const res = submitMafiaAction({
      roundState: rs,
      guestId: p.id,
      choice: "mafia:ready",
      guests: players,
      nowMs: 1_001_000,
    });
    assert.equal(res.ok, true);
    if (res.ok) rs = res.nextRoundState as typeof rs;
  }
  assert.equal(rs.mafia.phase, "night");

  // Night 1: Mafia targets v1, Doctor saves v1 (clutch save!), Detective checks Mafia (hit!)
  const nightMoves: Record<string, string> = {
    [maf.id]: v1.id,
    [doc.id]: v1.id,
    [det.id]: maf.id,
    [v1.id]: v2.id,
    [v2.id]: maf.id,
  };
  for (const [actorId, targetId] of Object.entries(nightMoves)) {
    const res = submitMafiaAction({
      roundState: rs,
      guestId: actorId,
      choice: `mafia:target:${targetId}`,
      guests: players,
      nowMs: 1_002_000,
    });
    assert.equal(res.ok, true);
    if (res.ok) rs = res.nextRoundState as typeof rs;
  }
  assert.equal(rs.mafia.phase, "day_vote");
  assert.ok(rs.mafia.lastDawnSummary.includes("Doctor made a clutch save"));
  assert.equal(rs.mafia.detectiveClues[det.id]?.[0]?.isMafia, true);

  // Day 1: Vote out Mafia -> Town wins immediately with bonuses!
  let finalAwards: Array<{ guestId?: string | null; points: number; note: string }> = [];
  for (const p of players) {
    const target = p.id === maf.id ? v1.id : maf.id;
    const res = submitMafiaAction({
      roundState: rs,
      guestId: p.id,
      choice: `mafia:target:${target}`,
      guests: players,
      nowMs: 1_003_000,
    });
    assert.equal(res.ok, true);
    if (res.ok) {
      rs = res.nextRoundState as typeof rs;
      finalAwards = res.scoreAwards;
    }
  }
  assert.equal(rs.mafia.phase, "game_over");
  assert.equal(rs.mafia.winner, "town");
  assert.ok(finalAwards.some((a) => a.guestId === doc.id && a.points === 10));
  assert.ok(finalAwards.some((a) => a.guestId === det.id && a.points === 5));
  assert.ok(finalAwards.some((a) => a.guestId === v1.id && a.points === 25));
});

test("Zero-Host Charades 45s relay uses disjoint 20-word decks, Opposing Referees, and hides words/feed from guessers", () => {
  const seed = createDemoSeedState();
  const [a1, a2, b1, b2] = seed.guests.slice(0, 4);
  const chGame = seed.games.find((g) => g.slug === "charades")!;
  assert.equal(chGame.prompts.length, 40);
  const teams = [
    {
      id: "team-a",
      name: "Team Alpha",
      color: "#111",
      isRevealed: true,
      sortOrder: 0,
      members: [
        { guestId: a1.id, displayName: a1.displayName, nickname: "", isLocked: false },
        { guestId: a2.id, displayName: a2.displayName, nickname: "", isLocked: false },
      ],
    },
    {
      id: "team-b",
      name: "Team Beta",
      color: "#222",
      isRevealed: true,
      sortOrder: 1,
      members: [
        { guestId: b1.id, displayName: b1.displayName, nickname: "", isLocked: false },
        { guestId: b2.id, displayName: b2.displayName, nickname: "", isLocked: false },
      ],
    },
  ];
  const guests = [a1, a2, b1, b2];
  const guestsById = new Map(guests.map((g) => [g.id, g]));
  const initCh = initCharadesState(chGame.prompts.length, teams);
  const deckA = initCh.teamDecks?.["team-a"] ?? [];
  const deckB = initCh.teamDecks?.["team-b"] ?? [];
  assert.equal(deckA.length, CHARADES_WORDS_PER_TEAM);
  assert.equal(deckB.length, CHARADES_WORDS_PER_TEAM);
  assert.equal(deckA.filter((idx) => deckB.includes(idx)).length, 0);

  let rs: import("../src/lib/types").GameRoundState = {
    roundNumber: 1,
    promptIndex: getCharadesCurrentPromptIndex(initCh, "team-a", 0),
    isRevealed: false,
    responses: {},
    charades: initCh,
  };

  // Active team member claims actor role
  const t0 = Date.now();
  const claim = handleCharadesAction({
    game: chGame,
    roundState: rs,
    guestId: a1.id,
    choice: "charades:claim",
    teams,
    guests,
    includeSpicyPrompts: true,
    nowMs: t0,
  });
  assert.equal(claim.ok, true);
  if (claim.ok) rs = claim.nextRoundState;

  // Actor skips first word -> word moves to back of Team A's deck
  const firstPromptIdx = rs.charades!.teamDecks!["team-a"][0];
  const skipRes = handleCharadesAction({
    game: chGame,
    roundState: rs,
    guestId: a1.id,
    choice: "charades:skip",
    teams,
    guests,
    includeSpicyPrompts: true,
    nowMs: t0 + 1000,
  });
  assert.equal(skipRes.ok, true);
  if (skipRes.ok) {
    rs = skipRes.nextRoundState;
    const deckAfterSkip = rs.charades!.teamDecks!["team-a"];
    assert.equal(deckAfterSkip[deckAfterSkip.length - 1], firstPromptIdx);
  }

  // Actor AND Opposing Referee see secretPrompt; Active-team guesser sees NULL and NO feed!
  const makeDto = (gid: string) =>
    sanitizeActiveGameDTO({
      session: { id: "s-ch", eventId: seed.event.id, gameId: chGame.id, status: "active", winnerSummary: "", roundState: rs, startedAt: "", endedAt: null },
      game: chGame,
      includeSpicyPrompts: true,
      guestsById,
      currentGuestId: gid,
      teams,
    });
  const actorDto = makeDto(a1.id);
  const guesserDto = makeDto(a2.id);
  const oppDto = makeDto(b1.id);
  assert.ok(actorDto?.charadesState?.secretPrompt);
  assert.equal(guesserDto?.charadesState?.secretPrompt, null);
  assert.equal(guesserDto?.charadesState?.opposingLiveFeed, undefined);
  assert.equal(actorDto?.charadesState?.opposingLiveFeed, undefined);
  assert.ok(oppDto?.charadesState?.secretPrompt);
  assert.equal(oppDto?.charadesState?.secretPrompt, actorDto?.charadesState?.secretPrompt);
  assert.equal(oppDto?.charadesState?.opposingLiveFeed?.length, 1);

  // Early manual timeout is REJECTED
  const earlyTimeout = handleCharadesAction({
    game: chGame,
    roundState: rs,
    guestId: b1.id,
    choice: "charades:timeout",
    teams,
    guests,
    includeSpicyPrompts: true,
    nowMs: t0 + 5000,
  });
  assert.equal(earlyTimeout.ok, false);

  // Actor CANNOT score their own team
  const badConfirm = handleCharadesAction({
    game: chGame,
    roundState: rs,
    guestId: a1.id,
    choice: "charades:got_it",
    teams,
    guests,
    includeSpicyPrompts: true,
    nowMs: t0 + 6000,
  });
  assert.equal(badConfirm.ok, false);

  assert.equal(getCharadesWordsPerActor(5), 4);
  assert.equal(getCharadesWordsPerActor(4), 5);

  // Opposing team confirms all words for actor a1 (scaled dynamically for team size) -> turn completes
  const actorLimit = getCharadesWordsPerActor(teams[0].members.length);
  for (let i = 0; i < actorLimit; i += 1) {
    const confirm = handleCharadesAction({
      game: chGame,
      roundState: rs,
      guestId: b1.id,
      choice: "charades:got_it",
      teams,
      guests,
      includeSpicyPrompts: true,
      nowMs: t0 + 7000 + i * 1000,
    });
    assert.equal(confirm.ok, true);
    if (confirm.ok) {
      rs = confirm.nextRoundState;
      assert.equal(confirm.scoreAwards[0]?.teamId, "team-a");
      assert.equal(confirm.scoreAwards[0]?.points, 10);
    }
  }
  assert.equal(rs.charades?.status, "turn_result");
  assert.equal(rs.charades?.teamScores?.["team-a"], actorLimit * 10);

  // Next turn rotates to teammate a2 on Team Alpha first
  const nextTurn = handleCharadesAction({
    game: chGame,
    roundState: rs,
    guestId: a2.id,
    choice: "charades:next_turn",
    teams,
    guests,
    includeSpicyPrompts: true,
  });
  assert.equal(nextTurn.ok, true);
  if (nextTurn.ok) {
    assert.equal(nextTurn.nextRoundState.charades?.status, "picking_actor");
    assert.equal(nextTurn.nextRoundState.charades?.nextActorGuestId, a2.id);
    assert.equal(nextTurn.nextRoundState.charades?.activeTeamIndex, 0);
  }
});

test("Knowledge Rival 4-min 30-question race enforces Captain taps and awards Speed Bonus", () => {
  const seed = createDemoSeedState();
  const [a1, a2, b1] = seed.guests.slice(0, 3);
  const triviaGame = seed.games.find((g) => g.slug === "lagos_trivia")!;
  assert.equal(triviaGame.name, "Knowledge Rival");
  assert.equal(triviaGame.prompts.length, 30);

  const teams = [
    {
      id: "team-a",
      name: "Team Alpha",
      color: "#111",
      isRevealed: true,
      sortOrder: 0,
      members: [
        { guestId: a1.id, displayName: a1.displayName, nickname: "", isLocked: false },
        { guestId: a2.id, displayName: a2.displayName, nickname: "", isLocked: false },
      ],
    },
    {
      id: "team-b",
      name: "Team Beta",
      color: "#222",
      isRevealed: true,
      sortOrder: 1,
      members: [
        { guestId: b1.id, displayName: b1.displayName, nickname: "", isLocked: false },
      ],
    },
  ];
  const guests = [a1, a2, b1];
  const guestsById = new Map(guests.map((g) => [g.id, g]));
  let rs: import("../src/lib/types").GameRoundState = {
    roundNumber: 1,
    promptIndex: 0,
    isRevealed: false,
    responses: {},
    trivia: initTriviaRaceState(),
  };

  // Both teams claim captains -> auto-starts 4-min race
  const t0 = Date.now();
  const cA = handleTriviaRaceAction({
    game: triviaGame,
    roundState: rs,
    guestId: a1.id,
    choice: "trivia:claim_captain",
    teams,
    guests,
    includeSpicyPrompts: true,
    nowMs: t0,
  });
  assert.equal(cA.ok, true);
  if (cA.ok) rs = cA.nextRoundState;
  assert.equal(rs.trivia?.status, "picking_captains");

  const cB = handleTriviaRaceAction({
    game: triviaGame,
    roundState: rs,
    guestId: b1.id,
    choice: "trivia:claim_captain",
    teams,
    guests,
    includeSpicyPrompts: true,
    nowMs: t0 + 1000,
  });
  assert.equal(cB.ok, true);
  if (cB.ok) rs = cB.nextRoundState;
  assert.equal(rs.trivia?.status, "racing");

  // Non-captain teammate CANNOT tap an answer
  const nonCap = handleTriviaRaceAction({
    game: triviaGame,
    roundState: rs,
    guestId: a2.id,
    choice: "A",
    teams,
    guests,
    includeSpicyPrompts: true,
    nowMs: t0 + 2000,
  });
  assert.equal(nonCap.ok, false);

  // Team Alpha finishes all 30 questions first with all correct answers
  for (let i = 0; i < triviaGame.prompts.length; i += 1) {
    const ans = triviaGame.prompts[i].answer ?? "A";
    const r = handleTriviaRaceAction({
      game: triviaGame,
      roundState: rs,
      guestId: a1.id,
      choice: ans,
      teams,
      guests,
      includeSpicyPrompts: true,
      nowMs: t0 + 3000 + i * 1000,
    });
    assert.equal(r.ok, true);
    if (r.ok) rs = r.nextRoundState;
  }
  assert.equal(rs.trivia?.teamProgress?.["team-a"]?.correctCount, 30);
  assert.ok(rs.trivia?.teamProgress?.["team-a"]?.finishedAt);

  // DTO confirms Team A is finished while Team B is still on question 1
  const aDto = sanitizeActiveGameDTO({
    session: { id: "s-tr", eventId: seed.event.id, gameId: triviaGame.id, status: "active", winnerSummary: "", roundState: rs, startedAt: "", endedAt: null },
    game: triviaGame,
    includeSpicyPrompts: true,
    guestsById,
    currentGuestId: a1.id,
    teams,
  });
  const bDto = sanitizeActiveGameDTO({
    session: { id: "s-tr", eventId: seed.event.id, gameId: triviaGame.id, status: "active", winnerSummary: "", roundState: rs, startedAt: "", endedAt: null },
    game: triviaGame,
    includeSpicyPrompts: true,
    guestsById,
    currentGuestId: b1.id,
    teams,
  });
  assert.equal(aDto?.triviaState?.myTeamFinished, true);
  assert.equal(bDto?.triviaState?.myCurrentQuestionIndex, 0);

  // Finalize race -> Team Alpha wins with 300 + 20 Speed Bonus
  const fin = finalizeTriviaRace({ roundState: rs, teams, nowMs: t0 + 240_000 });
  assert.equal(fin.nextRoundState.trivia?.status, "match_over");
  assert.deepEqual(fin.nextRoundState.trivia?.winnerTeamIds, ["team-a"]);
  assert.ok(
    fin.scoreAwards.some(
      (a) => a.teamId === "team-a" && a.points === TRIVIA_SPEED_BONUS_POINTS
    )
  );
  assert.ok(
    fin.scoreAwards.some((a) => a.teamId === "team-a" && a.points === 300)
  );
});

test("Zero-Host Trivia awards +10 team points strictly to the correct team", () => {
  const seed = createDemoSeedState();
  const triviaGame = CURATED_GAMES_LIBRARY.find((g) => g.slug === "lagos_trivia")!;
  const awards = computeTriviaAwards({
    game: { ...triviaGame, eventId: seed.event.id, createdAt: "" },
    roundState: {
      promptIndex: 0, // answer is "B" ("Tax planning")
      isRevealed: false,
      pointsAwarded: false,
      responses: {},
      trivia: {
        teamAnswers: {
          "team-a": { choice: "B", byGuestId: "g1", byGuestName: "A" },
          "team-b": { choice: "A", byGuestId: "g2", byGuestName: "B" },
        },
      },
    },
    teams: [
      { id: "team-a", name: "Team A", color: "#111", isRevealed: true, sortOrder: 0, members: [] },
      { id: "team-b", name: "Team B", color: "#222", isRevealed: true, sortOrder: 1, members: [] },
    ],
    includeSpicyPrompts: true,
  });
  assert.deepEqual(awards, [
    { teamId: "team-a", guestId: null, points: 10, note: "Trivia correct answer" },
  ]);
});

test("buildLeaderboardDTO aggregates Zero-Host team and solo game scores cleanly", () => {
  const seed = createDemoSeedState();
  const [g1, g2, g3] = seed.guests;
  const teams = [
    { id: "team-a", name: "Team Agbado", color: "#143B2B", isRevealed: true, sortOrder: 0, members: [] },
    { id: "team-b", name: "Team Palm Wine", color: "#2B593F", isRevealed: true, sortOrder: 1, members: [] },
  ];
  const scores = [
    // Charades + Trivia team points
    { id: "s1", eventId: seed.event.id, sessionId: null, teamId: "team-a", guestId: null, points: 10, note: "Charades", createdAt: "" },
    { id: "s2", eventId: seed.event.id, sessionId: null, teamId: "team-a", guestId: null, points: 10, note: "Trivia", createdAt: "" },
    { id: "s3", eventId: seed.event.id, sessionId: null, teamId: "team-b", guestId: null, points: 10, note: "Trivia", createdAt: "" },
    // Mafia + Impostor Last-Shot + Two Truths solo points
    { id: "s4", eventId: seed.event.id, sessionId: null, teamId: null, guestId: g1.id, points: 25, note: "Mafia survivor", createdAt: "" },
    { id: "s5", eventId: seed.event.id, sessionId: null, teamId: null, guestId: g1.id, points: 10, note: "Doctor save", createdAt: "" },
    { id: "s6", eventId: seed.event.id, sessionId: null, teamId: null, guestId: g2.id, points: 20, note: "Two Truths fooled crew", createdAt: "" },
    { id: "s7", eventId: seed.event.id, sessionId: null, teamId: null, guestId: g3.id, points: 5, note: "Impostor Last-Shot", createdAt: "" },
  ];
  const lb = buildLeaderboardDTO(teams, [g1, g2, g3], scores, true, "games");
  assert.equal(lb.visible, true);
  assert.deepEqual(
    lb.teams.map((t) => ({ name: t.name, points: t.points })),
    [
      { name: "Team Agbado", points: 20 },
      { name: "Team Palm Wine", points: 10 },
    ]
  );
  assert.deepEqual(
    lb.individuals.map((p) => ({ id: p.guestId, points: p.points })),
    [
      { id: g1.id, points: 35 },
      { id: g2.id, points: 20 },
      { id: g3.id, points: 5 },
    ]
  );
});

test("Human-paced games: manual Ready threshold, 70% AFK force reveal, Two Truths speaker lock guard, and waitingOnNames", () => {
  const seed = createDemoSeedState();
  const guests = seed.guests.slice(0, 10).map((g, i) => ({
    ...g,
    displayName: `Crew${i + 1} Test`,
    checkedInAt: new Date().toISOString(),
  }));
  const guestsById = new Map(guests.map((g) => [g.id, g]));
  const impGame = seed.games.find((g) => g.slug === "impostor")!;
  const ttGame = seed.games.find((g) => g.slug === "two_truths")!;

  assert.equal(usesManualReadyNext("impostor"), true);
  assert.equal(usesManualReadyNext("two_truths"), true);
  assert.equal(usesManualReadyNext("lagos_trivia"), false);
  assert.equal(getNextRoundReadyThreshold(10), 5);
  assert.equal(getNextRoundReadyThreshold(7), 4);

  // At 4/10 (40%) -> no waitingOnNames, no force reveal
  const r4: Record<string, string> = {};
  for (let i = 0; i < 4; i += 1) r4[guests[i].id] = guests[0].id;
  const rs4 = {
    roundNumber: 1,
    promptIndex: 0,
    impostorIds: [guests[9].id],
    isRevealed: false,
    autoPilot: true,
    responses: r4,
  };
  assert.equal(canForceRevealRound("impostor", rs4, guests), false);
  const dto4 = sanitizeActiveGameDTO({
    session: {
      id: "s-4",
      eventId: seed.event.id,
      gameId: impGame.id,
      status: "active",
      winnerSummary: "",
      roundState: rs4,
      startedAt: "",
      endedAt: null,
    },
    game: impGame,
    includeSpicyPrompts: true,
    guestsById,
    currentGuestId: guests[0].id,
  });
  assert.equal(dto4?.waitingOnNames, undefined);
  assert.equal(dto4?.canForceReveal, undefined);

  // At 5/10 (50%) -> waitingOnNames lists remaining 5 first names, still no force reveal
  const r5 = { ...r4, [guests[4].id]: guests[0].id };
  const rs5 = { ...rs4, responses: r5 };
  assert.equal(canForceRevealRound("impostor", rs5, guests), false);
  const dto5 = sanitizeActiveGameDTO({
    session: {
      id: "s-5",
      eventId: seed.event.id,
      gameId: impGame.id,
      status: "active",
      winnerSummary: "",
      roundState: rs5,
      startedAt: "",
      endedAt: null,
    },
    game: impGame,
    includeSpicyPrompts: true,
    guestsById,
    currentGuestId: guests[0].id,
  });
  assert.deepEqual(dto5?.waitingOnNames, [
    "Crew6",
    "Crew7",
    "Crew8",
    "Crew9",
    "Crew10",
  ]);

  // At 7/10 (70%) -> canForceReveal is true; Trivia never allows force reveal
  const r7 = {
    ...r5,
    [guests[5].id]: guests[0].id,
    [guests[6].id]: guests[0].id,
  };
  const rs7 = { ...rs4, responses: r7 };
  assert.equal(canForceRevealRound("impostor", rs7, guests), true);
  assert.equal(canForceRevealRound("lagos_trivia", rs7, guests), false);

  // Revealed state exposes Ready counts cleanly
  const dtoRev = sanitizeActiveGameDTO({
    session: {
      id: "s-rev",
      eventId: seed.event.id,
      gameId: impGame.id,
      status: "active",
      winnerSummary: "",
      roundState: {
        ...rs7,
        isRevealed: true,
        nextRoundReadyIds: [guests[0].id, guests[1].id],
      },
      startedAt: "",
      endedAt: null,
    },
    game: impGame,
    includeSpicyPrompts: true,
    guestsById,
    currentGuestId: guests[0].id,
  });
  assert.equal(dtoRev?.nextRoundReadyCount, 2);
  assert.equal(dtoRev?.nextRoundReadyNeeded, 5);
  assert.equal(dtoRev?.myReadyForNext, true);

  // Two Truths speaker lock guard: never auto-reveal or force-reveal without speakerLieChoice
  const ttBase = {
    roundNumber: 1,
    promptIndex: 0,
    spotlightGuestId: guests[0].id,
    isRevealed: false,
    autoPilot: true,
    roundEndsAt: new Date(1_000_000).toISOString(),
    responses: Object.fromEntries(guests.slice(1).map((g) => [g.id, "2"])),
  };
  assert.equal(
    shouldAutoRevealRound({
      gameSlug: "two_truths",
      roundState: ttBase,
      guests,
      nowMs: 9_999_999,
    }),
    false
  );
  assert.equal(canForceRevealRound("two_truths", ttBase, guests), false);
  const ttDto = sanitizeActiveGameDTO({
    session: {
      id: "s-tt",
      eventId: seed.event.id,
      gameId: ttGame.id,
      status: "active",
      winnerSummary: "",
      roundState: ttBase,
      startedAt: "",
      endedAt: null,
    },
    game: ttGame,
    includeSpicyPrompts: true,
    guestsById,
    currentGuestId: guests[1].id,
  });
  assert.deepEqual(ttDto?.waitingOnNames, ["Crew1 (speaker)"]);
});

test("Mafia partnerNightHint is strictly private to Mafia partner during night, and mafia:force_advance requires 70%", () => {
  const seed = createDemoSeedState();
  const guests = seed.guests.slice(0, 6).map((g, i) => ({
    ...g,
    displayName: `Agent${i + 1} One`,
    checkedInAt: new Date().toISOString(),
  }));
  const [m1, m2, doc, det, v1, v2] = guests;
  const roles = {
    [m1.id]: "Mafia" as const,
    [m2.id]: "Mafia" as const,
    [doc.id]: "Doctor" as const,
    [det.id]: "Detective" as const,
    [v1.id]: "Villager" as const,
    [v2.id]: "Villager" as const,
  };
  const mafiaInit = initMafiaState(guests, roles, 1_000_000);
  const nightState = {
    roundNumber: 1,
    promptIndex: 0,
    isRevealed: false,
    responses: {},
    rolesByGuestId: roles,
    mafia: {
      ...mafiaInit,
      phase: "night" as const,
      nightActions: {
        [m1.id]: v1.id,
        [doc.id]: v2.id,
        [det.id]: m1.id,
      },
    },
  };
  const mafiaGame = seed.games.find((g) => g.slug === "mafia")!;
  const guestsById = new Map(guests.map((g) => [g.id, g]));
  const sessionBase = {
    id: "s-mafia",
    eventId: seed.event.id,
    gameId: mafiaGame.id,
    status: "active" as const,
    winnerSummary: "",
    roundState: nightState,
    startedAt: "",
    endedAt: null,
  };

  // Mafia partner m2 sees m1's target whisper
  const m2Dto = sanitizeActiveGameDTO({
    session: sessionBase,
    game: mafiaGame,
    includeSpicyPrompts: true,
    guestsById,
    currentGuestId: m2.id,
  });
  assert.deepEqual(m2Dto?.mafiaState?.partnerNightHint, {
    partnerName: "Agent1",
    targetName: v1.displayName,
  });
  assert.deepEqual(m2Dto?.mafiaState?.waitingOnNames, [
    "Agent2",
    "Agent5",
    "Agent6",
  ]);

  // Doctor, Detective, and Villager never see partnerNightHint
  for (const nonMafia of [doc, det, v1]) {
    const dto = sanitizeActiveGameDTO({
      session: sessionBase,
      game: mafiaGame,
      includeSpicyPrompts: true,
      guestsById,
      currentGuestId: nonMafia.id,
    });
    assert.equal(dto?.mafiaState?.partnerNightHint, undefined);
  }

  // At 3/6 (50%) -> mafia:force_advance rejected
  const failForce = submitMafiaAction({
    roundState: nightState,
    guestId: m2.id,
    choice: "mafia:force_advance",
    guests,
    nowMs: 1_010_000,
  });
  assert.equal(failForce.ok, false);

  // At 5/6 (>=70%) -> mafia:force_advance resolves Night -> Day Vote
  const night5 = {
    ...nightState,
    mafia: {
      ...nightState.mafia,
      nightActions: {
        ...nightState.mafia.nightActions,
        [m2.id]: v1.id,
        [v1.id]: m1.id,
      },
    },
  };
  const okForce = submitMafiaAction({
    roundState: night5,
    guestId: m2.id,
    choice: "mafia:force_advance",
    guests,
    nowMs: 1_010_000,
  });
  assert.equal(okForce.ok, true);
  if (okForce.ok) {
    assert.equal(okForce.nextRoundState.mafia?.phase, "day_vote");
  }
});

test("Zero-repeat quote and track pickers cycle entire pool before repeating", () => {
  const seed = createDemoSeedState();
  const guests = seed.guests.slice(0, 3).map((g, i) => ({
    ...g,
    funFact: `Unique secret fact ${i + 1}`,
    checkedInAt: new Date().toISOString(),
  }));

  const seenQuotes = new Set<string>();
  let lastAuthor: string | undefined;
  for (let i = 0; i < 3; i += 1) {
    const picked = pickWhoSaidItFact(guests, lastAuthor, [], [...seenQuotes]);
    assert.ok(picked);
    assert.equal(seenQuotes.has(picked.quote), false);
    seenQuotes.add(picked.quote);
    lastAuthor = picked.authorId;
  }
  // After all 3 used, fallback still returns a valid quote
  assert.ok(pickWhoSaidItFact(guests, lastAuthor, [], [...seenQuotes]));

  const songs = [0, 1, 2].map((i) => ({
    id: `song-${i}`,
    eventId: seed.event.id,
    guestId: guests[i].id,
    title: `Track ${i}`,
    artist: `Artist ${i}`,
    normalizedKey: `artist ${i}::track ${i}`,
    spotifyUrl: "",
    spotifyTrackId: "",
    artworkUrl: "",
    category: "arrival" as const,
    status: "approved" as const,
    createdAt: "",
  }));

  const seenSongs = new Set<string>();
  let lastSongId: string | undefined;
  for (let i = 0; i < 3; i += 1) {
    const picked = pickWhoDroppedTrack(songs, lastSongId, [...seenSongs]);
    assert.ok(picked);
    assert.equal(seenSongs.has(picked.songId), false);
    seenSongs.add(picked.songId);
    lastSongId = picked.songId;
  }
  assert.ok(pickWhoDroppedTrack(songs, lastSongId, [...seenSongs]));
});

test("Anti-self-vote bluffing bonus for Who Said It and Who Dropped This Track", () => {
  // Author votes for themselves (must NOT earn +10 guesser pts); majority fools -> +10 undercover!
  const wsiAwards = computeRoundScoreAwards({
    gameSlug: "who_said_it",
    gameName: "Who Said It?",
    roundState: {
      promptIndex: 0,
      whoSaidItAuthorId: "author-1",
      isRevealed: false,
      responses: {
        "author-1": "author-1", // self-vote attempt!
        "g2": "g3",
        "g3": "g4",
        "g4": "author-1", // 1 of 3 others guessed right (< Math.ceil(3/2)=2)
      },
    },
  });
  assert.deepEqual(wsiAwards, [
    { guestId: "g4", points: 10, note: "Who Said It? correct guess" },
    { guestId: "author-1", points: 10, note: "Who Said It? kept it undercover" },
  ]);

  // Submitter votes for themselves while majority catches them -> NO bonus at all
  const wdtCaught = computeRoundScoreAwards({
    gameSlug: "who_dropped_track",
    gameName: "Who Dropped This Track?",
    roundState: {
      promptIndex: 0,
      trackSubmitterId: "dj-1",
      isRevealed: false,
      responses: {
        "dj-1": "dj-1", // self-vote attempt!
        "g2": "dj-1",
        "g3": "dj-1",
        "g4": "g2",
      },
    },
  });
  assert.deepEqual(wdtCaught, [
    { guestId: "g2", points: 10, note: "Who Dropped This Track? correct guess" },
    { guestId: "g3", points: 10, note: "Who Dropped This Track? correct guess" },
  ]);
});

test("Mafia guards: no partner kill, no self-target except Doctor, Villager Instinct crown, and public overview maxSongsPerGuest", () => {
  const seed = createDemoSeedState();
  const guests = seed.guests.slice(0, 6).map((g, i) => ({
    ...g,
    displayName: `Player${i + 1} Demo`,
    checkedInAt: new Date().toISOString(),
    missionCompleted: i < 2,
  }));
  const [m1, m2, doc, det, v1, v2] = guests;
  const roles = {
    [m1.id]: "Mafia" as const,
    [m2.id]: "Mafia" as const,
    [doc.id]: "Doctor" as const,
    [det.id]: "Detective" as const,
    [v1.id]: "Villager" as const,
    [v2.id]: "Villager" as const,
  };
  const mafiaGame = seed.games.find((g) => g.slug === "mafia")!;
  const guestsById = new Map(guests.map((g) => [g.id, g]));

  const nightBase = {
    roundNumber: 1,
    promptIndex: 0,
    isRevealed: false,
    responses: {},
    rolesByGuestId: roles,
    mafia: {
      ...initMafiaState(guests, roles, 1_000_000),
      phase: "night" as const,
    },
  };

  // Mafia cannot kill their own partner
  const partnerKill = submitMafiaAction({
    roundState: nightBase,
    guestId: m1.id,
    choice: `mafia:target:${m2.id}`,
    guests,
  });
  assert.equal(partnerKill.ok, false);

  // Villager cannot self-target at Night
  const villagerSelf = submitMafiaAction({
    roundState: nightBase,
    guestId: v1.id,
    choice: `mafia:target:${v1.id}`,
    guests,
  });
  assert.equal(villagerSelf.ok, false);

  // Doctor CAN self-save at Night
  const docSelf = submitMafiaAction({
    roundState: nightBase,
    guestId: doc.id,
    choice: `mafia:target:${doc.id}`,
    guests,
  });
  assert.equal(docSelf.ok, true);

  // Day vote blocks self-target
  const dayBase = {
    ...nightBase,
    mafia: { ...nightBase.mafia, phase: "day_vote" as const },
  };
  const daySelf = submitMafiaAction({
    roundState: dayBase,
    guestId: v1.id,
    choice: `mafia:target:${v1.id}`,
    guests,
  });
  assert.equal(daySelf.ok, false);

  // Full Night resolution increments villagerInstinctHits for v1 targeting Mafia m1
  const steps = [
    [m1.id, v2.id],
    [m2.id, v2.id],
    [doc.id, v2.id],
    [det.id, m1.id],
    [v1.id, m1.id],
    [v2.id, doc.id],
  ] as const;
  let cur = nightBase;
  for (const [actor, target] of steps) {
    const r = submitMafiaAction({
      roundState: cur,
      guestId: actor,
      choice: `mafia:target:${target}`,
      guests,
    });
    assert.equal(r.ok, true);
    if (r.ok) cur = r.nextRoundState as typeof cur;
  }
  assert.equal(cur.mafia?.villagerInstinctHits?.[v1.id], 1);

  // myMafiaPartnerIds exposed ONLY to Mafia
  const m1Dto = sanitizeActiveGameDTO({
    session: {
      id: "s-m1",
      eventId: seed.event.id,
      gameId: mafiaGame.id,
      status: "active",
      winnerSummary: "",
      roundState: cur,
      startedAt: "",
      endedAt: null,
    },
    game: mafiaGame,
    includeSpicyPrompts: true,
    guestsById,
    currentGuestId: m1.id,
  });
  assert.deepEqual(m1Dto?.mafiaState?.myMafiaPartnerIds, [m2.id]);
  assert.equal(m1Dto?.mafiaState?.sharpestVillager, undefined);

  const v1Dto = sanitizeActiveGameDTO({
    session: {
      id: "s-v1",
      eventId: seed.event.id,
      gameId: mafiaGame.id,
      status: "active",
      winnerSummary: "",
      roundState: cur,
      startedAt: "",
      endedAt: null,
    },
    game: mafiaGame,
    includeSpicyPrompts: true,
    guestsById,
    currentGuestId: v1.id,
  });
  assert.equal(v1Dto?.mafiaState?.myMafiaPartnerIds, undefined);

  // Game Over exposes sharpestVillager
  const gameOverDto = sanitizeActiveGameDTO({
    session: {
      id: "s-go",
      eventId: seed.event.id,
      gameId: mafiaGame.id,
      status: "active",
      winnerSummary: "",
      roundState: { ...cur, mafia: { ...cur.mafia, phase: "game_over", winner: "town" } },
      startedAt: "",
      endedAt: null,
    },
    game: mafiaGame,
    includeSpicyPrompts: true,
    guestsById,
    currentGuestId: v1.id,
  });
  assert.deepEqual(gameOverDto?.mafiaState?.sharpestVillager, {
    displayName: v1.displayName,
    hits: 1,
  });

  // Public overview exposes maxSongsPerGuest; GuestDashboard exposes zero-spoiler missionProgress
  const overview = sanitizePublicOverview("demo", seed.event, seed.stages, guests);
  assert.equal(overview.event.maxSongsPerGuest, seed.event.maxSongsPerGuest);

  const dash = sanitizeGuestDashboard({
    mode: "demo",
    event: seed.event,
    stages: seed.stages,
    currentGuest: v1,
    allGuests: guests,
    announcements: [],
    teams: [],
    pairingRounds: [],
    surprises: [],
    songs: [],
  });
  assert.deepEqual(dash.missionProgress, { completed: 2, total: 6 });
});

test("Pre-picnic audit guards: curated nicknames, checked-in filters for Who Said It & Tracks, and live Trivia race protection", () => {
  assert.ok(CURATED_NICKNAMES.length >= 10);
  assert.equal(new Set(CURATED_NICKNAMES).size, CURATED_NICKNAMES.length);

  const seed = createDemoSeedState();
  const [checkedInG, absentG] = seed.guests;
  const checkedInGuest = {
    ...checkedInG,
    displayName: "Akorede Amuza",
    checkedInAt: new Date().toISOString(),
    funFact: "I secretly sing Celine Dion",
  };
  const absentGuest = {
    ...absentG,
    displayName: "Absent Guest",
    checkedInAt: null,
    funFact: "Should not be picked when others are checked in",
  };

  // Alias "Amuza" matches "Akorede Amuza" and absent guests are skipped
  const pickedFact = pickWhoSaidItFact(
    [checkedInGuest, absentGuest],
    undefined,
    [{ id: "q1", text: "Tax planning not fraud", authorName: "Amuza", tag: "fun" }]
  );
  assert.ok(pickedFact);
  assert.equal(pickedFact?.authorId, checkedInGuest.id);

  // pickWhoDroppedTrack prefers checked-in guest's song over absent guest's song
  const track = pickWhoDroppedTrack(
    [
      {
        id: "song-absent",
        eventId: seed.event.id,
        guestId: absentGuest.id,
        title: "Absent Song",
        artist: "Artist A",
        normalizedKey: "absent-a",
        spotifyUrl: "https://open.spotify.com/track/1111111111111111111111",
        spotifyTrackId: "1111111111111111111111",
        artworkUrl: "",
        category: "arrival",
        status: "approved",
        createdAt: "",
      },
      {
        id: "song-here",
        eventId: seed.event.id,
        guestId: checkedInGuest.id,
        title: "Here Song",
        artist: "Artist B",
        normalizedKey: "here-b",
        spotifyUrl: "https://open.spotify.com/track/2222222222222222222222",
        spotifyTrackId: "2222222222222222222222",
        artworkUrl: "",
        category: "arrival",
        status: "approved",
        createdAt: "",
      },
    ],
    undefined,
    undefined,
    new Set([checkedInGuest.id])
  );
  assert.equal(track?.songId, "song-here");

  // buildNextPromptRoundState does NOT wipe an active Knowledge Rival race
  const triviaGame = seed.games.find((g) => g.slug === "lagos_trivia")!;
  const racingState: import("../src/lib/types").GameRoundState = {
    roundNumber: 1,
    promptIndex: 0,
    isRevealed: false,
    responses: {},
    trivia: {
      status: "racing",
      raceDurationSeconds: 240,
      raceStartedAt: new Date().toISOString(),
      raceEndsAt: new Date(Date.now() + 180_000).toISOString(),
      captainsByTeamId: { "t1": { guestId: checkedInGuest.id, displayName: checkedInGuest.displayName } },
      teamProgress: { "t1": { currentIndex: 5, answers: { "0": "B" }, correctCount: 1, finishedAt: null } },
    },
  };
  const nextAfterAdminTap = buildNextPromptRoundState({
    game: triviaGame,
    currentRoundState: racingState,
    guests: [checkedInGuest],
    songs: [],
    includeSpicyPrompts: true,
    delta: 1,
  });
  assert.equal(nextAfterAdminTap.trivia?.status, "racing");
  assert.equal(nextAfterAdminTap.trivia?.teamProgress?.["t1"]?.currentIndex, 5);
});
