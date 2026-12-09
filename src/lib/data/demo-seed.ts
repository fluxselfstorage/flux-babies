import { hashPin } from "../auth/crypto";
import { normalizeGuestName, normalizeSongKey } from "../randomiser";
import {
  CURATED_GAMES_LIBRARY,
  DEFAULT_AWARDS_LIBRARY,
} from "./games-library";
import type {
  ActivityLogRecord,
  Announcement,
  AssignmentHistoryRecord,
  AwardRecord,
  AwardVoteRecord,
  EventConfig,
  EventStage,
  GameRecord,
  GameScoreRecord,
  GameSessionRecord,
  GuestRecord,
  PairingMemberRecord,
  PairingRoundRecord,
  ParkQuoteRecord,
  PollOptionRecord,
  PollRecord,
  PollVoteRecord,
  PoolItem,
  SongSubmissionRecord,
  SongVoteRecord,
  SurpriseRecord,
  TeamMemberRecord,
  TeamRecord,
} from "../types";

export interface DemoState {
  version: number;
  event: EventConfig;
  stages: EventStage[];
  guests: GuestRecord[];
  announcements: Announcement[];
  teams: TeamRecord[];
  teamMembers: TeamMemberRecord[];
  pairingRounds: PairingRoundRecord[];
  pairingMembers: PairingMemberRecord[];
  assignmentHistory: AssignmentHistoryRecord[];
  missionPool: PoolItem[];
  nicknamePool: PoolItem[];
  surprises: SurpriseRecord[];
  songs: SongSubmissionRecord[];
  songVotes: SongVoteRecord[];
  parkQuotes: ParkQuoteRecord[];
  games: GameRecord[];
  gameSessions: GameSessionRecord[];
  gameScores: GameScoreRecord[];
  polls: PollRecord[];
  pollOptions: PollOptionRecord[];
  pollVotes: PollVoteRecord[];
  awards: AwardRecord[];
  awardVotes: AwardVoteRecord[];
  activityLogs: ActivityLogRecord[];
}

export const DEMO_ADMIN_CREDENTIALS = {
  email: "ayomide@fluxlogistix.com",
  password: "fluxadmin2026",
  displayName: "Ayomide Aderotoye",
};

/**
 * Sample Demo credentials documented ONLY for local testing / Admin Demo helper.
 * Never rendered on public guest pages.
 */
export const DEMO_SAMPLE_CREDS = [
  { name: "David", inviteCode: "DAV-404", pin: "1234" },
  { name: "Amuza", inviteCode: "AMU-777", pin: "2468" },
  { name: "AraOluwa", inviteCode: "ARA-318", pin: "3579" },
  { name: "Ayomide Aderotoye", inviteCode: "AYO-201", pin: "2312" },
];

const EVENT_ID = "11111111-1111-4111-8111-111111111111";

export function createDemoSeedState(): DemoState {
  const now = new Date().toISOString();

  const event: EventConfig = {
    id: EVENT_ID,
    slug: "flux-babies-2026",
    name: "Flux Babies",
    tagline:
      "Our end-of-year picnic at Ndubuisi Kanu Park — good food, secret playlist, games, and zero stress.",
    eventDate: "2026-12-23T12:00:00+01:00",
    venueName: "Ndubuisi Kanu Park",
    venueAddress: "Alausa, Ikeja, Lagos",
    venueMapsUrl: "https://maps.google.com/?q=Ndubuisi+Kanu+Park+Ikeja+Lagos",
    venueGateCode: "NKPARK-2312",
    parkSpotNote:
      "By the shaded concrete pavilion near the main walkway (look for the forest-green mat).",
    parkSpotMapUrl: "https://maps.google.com/?q=Ndubuisi+Kanu+Park+Ikeja+Lagos",
    bringChecklist: [
      "Picnic mat or foldable chair",
      "Portable fan + sunglasses (Ikeja sun no dey joke)",
      "Power bank for QR scans & photos",
      "Your best energy — zero work stress",
    ],
    sharedAlbumUrl: "https://drive.google.com",
    activeStageKey: "before_arrival",
    checkInOpen: false,
    includeSpicyPrompts: true,
    leaderboardVisible: true,
    awardsVotingOpen: false,
    screenDownActive: false,
    screenDownTitle: "Put Your Phone Away",
    screenDownInstructions:
      "Lock your screen, look someone in the eye, and enjoy the picnic right in front of you.",
    screenDownStartedAt: null,
    playlistSubmissionsOpen: true,
    maxSongsPerGuest: 3,
    spotifyPlaylistUrl:
      "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
    dressCode: "Earth tones or casual chic — grass & camera friendly",
    contributionBankName: "GTBank",
    contributionAccountNumber: "0123456789",
    contributionAccountName: "Ayomide Aderotoye",
    contributionAmountNote: "Token: ₦6k–₦15k · DM receipt to Ayomide",
    createdAt: now,
  };

  const stages: EventStage[] = [
    {
      id: "stg-1",
      eventId: EVENT_ID,
      stageKey: "before_arrival",
      title: "Before Arrival",
      subtitle: "Pre-picnic prep",
      instructions:
        "Lock in your RSVP, drop 1 secret fun fact for games, and drop up to 3 secret Spotify tracks before Dec 23.",
      scheduledTime: "Before Dec 23",
      sortOrder: 1,
    },
    {
      id: "stg-2",
      eventId: EVENT_ID,
      stageKey: "check_in",
      title: "Park Check-In",
      subtitle: "Ndubuisi Kanu Park · 12:00 PM",
      instructions:
        "Walk up to the picnic mat and scan the Park Gate QR code to check in and unlock your secret mission.",
      scheduledTime: "12:00 PM",
      sortOrder: 2,
    },
    {
      id: "stg-3",
      eventId: EVENT_ID,
      stageKey: "introductions",
      title: "Warm-Up & Intros",
      subtitle: "Break the ice",
      instructions:
        "Find your first random pair, grab a drink, and trade one hot take before the timer ends.",
      scheduledTime: "12:45 PM",
      sortOrder: 3,
    },
    {
      id: "stg-4",
      eventId: EVENT_ID,
      stageKey: "food",
      title: "Food & Playlist",
      subtitle: "Chop life",
      instructions:
        "Plates out, playlist running. No serious work talk allowed for the next 45 minutes.",
      scheduledTime: "1:30 PM",
      sortOrder: 4,
    },
    {
      id: "stg-5",
      eventId: EVENT_ID,
      stageKey: "team_reveal",
      title: "Team Reveal",
      subtitle: "Squad up",
      instructions:
        "Check your dashboard for your squad, gather in your corner, and invent a ridiculous team chant.",
      scheduledTime: "2:30 PM",
      sortOrder: 5,
    },
    {
      id: "stg-6",
      eventId: EVENT_ID,
      stageKey: "games",
      title: "Games & Challenges",
      subtitle: "Bragging rights on the line",
      instructions:
        "Read the game rules on screen, then drop your phone on the mat and play for glory.",
      scheduledTime: "3:00 PM",
      sortOrder: 6,
    },
    {
      id: "stg-7",
      eventId: EVENT_ID,
      stageKey: "awards",
      title: "Awards & Crownings",
      subtitle: "Give flowers",
      instructions:
        "Time for superlatives, secret mission confessions, and crowning the picnic MVP.",
      scheduledTime: "4:45 PM",
      sortOrder: 7,
    },
    {
      id: "stg-8",
      eventId: EVENT_ID,
      stageKey: "closing",
      title: "Golden Hour Wind-Down",
      subtitle: "Memories locked",
      instructions:
        "Group photos, soft wind-down tunes, and safe journeys back home.",
      scheduledTime: "5:30 PM",
      sortOrder: 8,
    },
  ];

  const crewSeed: Array<{
    id: string;
    name: string;
    code: string;
    pin: string;
    rsvp: GuestRecord["rsvpStatus"];
    dietary: string;
    funFact?: string;
    contribStatus: GuestRecord["contributionStatus"];
    contribAmt: number;
    contribNote: string;
  }> = [
    {
      id: "g-ayomide-a",
      name: "Ayomide Aderotoye",
      code: "AYO-201",
      pin: "2312",
      rsvp: "going",
      dietary: "Extra spicy small chops, no dry vibes",
      funFact: "I secretly rank everyone's Lagos playlist taste in my notes app.",
      contribStatus: "paid",
      contribAmt: 10000,
      contribNote: "Picnic Lead",
    },
    {
      id: "g-david",
      name: "David",
      code: "DAV-404",
      pin: "1234",
      rsvp: "going",
      dietary: "No disposable cups pls lol",
      funFact: "I have a secret Taylor Swift gym playlist nobody knows about.",
      contribStatus: "paid",
      contribAmt: 10000,
      contribNote: "Paid early",
    },
    {
      id: "g-amuza",
      name: "Amuza",
      code: "AMU-777",
      pin: "2468",
      rsvp: "going",
      dietary: "Vegetarian options please",
      funFact: "Once attended a client call from a danfo in Third Mainland traffic.",
      contribStatus: "partial",
      contribAmt: 6000,
      contribNote: "Still doing tax planning",
    },
    {
      id: "g-ara",
      name: "AraOluwa",
      code: "ARA-318",
      pin: "3579",
      rsvp: "going",
      dietary: "Sweet drinks & wings",
      contribStatus: "paid",
      contribAmt: 8000,
      contribNote: "Confirmed",
    },
    {
      id: "g-ayomide-b",
      name: "Ayomide Adelabu",
      code: "ADE-512",
      pin: "4411",
      rsvp: "going",
      dietary: "Anything grilled",
      contribStatus: "paid",
      contribAmt: 10000,
      contribNote: "Confirmed",
    },
    {
      id: "g-bolaji",
      name: "Aina Abolaji",
      code: "BOL-809",
      pin: "5522",
      rsvp: "going",
      dietary: "Standard",
      contribStatus: "unpaid",
      contribAmt: 0,
      contribNote: "20k senior man invoice pending",
    },
    {
      id: "g-olaoluwa",
      name: "Olaoluwa Matthew",
      code: "OLA-620",
      pin: "6633",
      rsvp: "maybe",
      dietary: "",
      contribStatus: "unpaid",
      contribAmt: 0,
      contribNote: "",
    },
    {
      id: "g-toa",
      name: "T.O.A",
      code: "TOA-914",
      pin: "7744",
      rsvp: "going",
      dietary: "",
      contribStatus: "unpaid",
      contribAmt: 0,
      contribNote: "",
    },
    {
      id: "g-febi",
      name: "Febi",
      code: "FEB-105",
      pin: "8855",
      rsvp: "pending",
      dietary: "",
      contribStatus: "unpaid",
      contribAmt: 0,
      contribNote: "",
    },
    {
      id: "g-favour",
      name: "Favour",
      code: "FAV-228",
      pin: "9966",
      rsvp: "pending",
      dietary: "",
      contribStatus: "unpaid",
      contribAmt: 0,
      contribNote: "",
    },
    {
      id: "g-ola",
      name: "Ola",
      code: "OLA-339",
      pin: "1122",
      rsvp: "pending",
      dietary: "",
      contribStatus: "unpaid",
      contribAmt: 0,
      contribNote: "",
    },
  ];

  const missionsText = [
    "Get someone you rarely talk to at work to tell you their most chaotic Lagos traffic story—without mentioning you have a mission.",
    "Subtly convince two people to switch spots on the picnic mat before the Food stage ends.",
    "Start a completely serious debate about Jollof vs Fried Rice and get at least 3 people passionately invested.",
    "Compliment 3 different people's outfits using a totally made-up fashion word with a straight face.",
    "Quietly find out everyone's guilty-pleasure throwback song and sneak one into conversation.",
    "Get two people to take a candid selfie together while pretending you are the official photographer.",
    "Convince someone that you know a secret shortcut out of Ikeja without using Google Maps.",
    "Ask 3 people what their December 2026 plot twist was before the Games stage begins.",
    "Lead a dramatic slow clap for whoever brings out the food first.",
    "Get someone to reveal their most controversial Nigerian snack opinion.",
    "Find the person wearing the closest color to yours and invent a duo handshake.",
    "Protect your drink and never say the word 'picnic' for 20 minutes straight.",
  ];

  const nicknamesText = [
    "Touch Grass Ambassador",
    "Chief Vibes Officer",
    "Unofficial Tax Planner",
    "Soft Life Minister",
    "Main Character Energy",
    "Ikeja Legend",
    "Picnic Chairman",
    "Plot Twist Curator",
    "Banger Selector",
    "Senior Man Energy",
    "Chaos Coordinator",
    "Golden Hour MVP",
  ];

  const guests: GuestRecord[] = crewSeed.map((c, idx) => ({
    id: c.id,
    eventId: EVENT_ID,
    displayName: c.name,
    normalizedName: normalizeGuestName(c.name),
    inviteCode: c.code,
    pinHash: hashPin(c.pin),
    rsvpStatus: c.rsvp,
    dietaryNote: c.dietary,
    funFact: c.funFact ?? "",
    contributionStatus: c.contribStatus,
    contributionAmount: c.contribAmt,
    contributionNote: c.contribNote,
    checkedInAt: null, // Nobody is physically at the park during Before Arrival
    nickname: "",
    nicknameDraft: nicknamesText[idx % nicknamesText.length],
    secretMission: "",
    secretMissionDraft: missionsText[idx % missionsText.length],
    missionLocked: false,
    missionCompleted: false,
    sessionVersion: 1,
    createdAt: now,
  }));

  const missionPool: PoolItem[] = missionsText.map((text, idx) => ({
    id: `mp-${idx + 1}`,
    eventId: EVENT_ID,
    text,
    isActive: true,
    createdAt: now,
  }));

  const nicknamePool: PoolItem[] = nicknamesText.map((text, idx) => ({
    id: `np-${idx + 1}`,
    eventId: EVENT_ID,
    text,
    isActive: true,
    createdAt: now,
  }));

  const announcements: Announcement[] = [
    {
      id: "ann-1",
      eventId: EVENT_ID,
      title: "Dec 23 · 12 Noon Sharp at Ndubuisi Kanu Park",
      body: "Tap RSVP above to lock in your spot and add your 3 secret songs before Wednesday! No Taylor Swift raids please.",
      isPinned: true,
      createdBy: "Ayomide Aderotoye",
      createdAt: now,
    },
  ];

  const surprises: SurpriseRecord[] = [
    {
      id: "surp-1",
      eventId: EVENT_ID,
      title: "Color Twin Link-Up",
      prompt:
        "Stand up right now and find someone wearing at least one matching color. Take 60 seconds to learn something random about them!",
      category: "icebreaker",
      targetType: "all",
      targetGuestIds: [],
      status: "draft",
      scheduledFor: null,
      triggeredAt: null,
      endedAt: null,
      createdAt: now,
    },
    {
      id: "surp-2",
      eventId: EVENT_ID,
      title: "Guest DJ Takeover",
      prompt:
        "You have been chosen! Pick the very next song played on the speaker—everyone else has to vibe without complaining.",
      category: "music",
      targetType: "random_guest",
      targetGuestIds: [],
      status: "draft",
      scheduledFor: null,
      triggeredAt: null,
      endedAt: null,
      createdAt: now,
    },
    {
      id: "surp-3",
      eventId: EVENT_ID,
      title: "Least-Spoken-To Check-In",
      prompt:
        "Find the person at the picnic you have spoken to the least today and trade one bold prediction for 2027.",
      category: "swap",
      targetType: "all",
      targetGuestIds: [],
      status: "draft",
      scheduledFor: null,
      triggeredAt: null,
      endedAt: null,
      createdAt: now,
    },
  ];

  const seedSongs: Array<{
    id: string;
    guestId: string;
    title: string;
    artist: string;
    category: SongSubmissionRecord["category"];
    status: SongSubmissionRecord["status"];
    spotifyUrl: string;
    spotifyTrackId: string;
  }> = [
    {
      id: "song-1",
      guestId: "g-ayomide-a",
      title: "Essence",
      artist: "Wizkid ft. Tems",
      category: "arrival",
      status: "approved",
      spotifyUrl: "https://open.spotify.com/track/5FG7Tl93LdH117jEKYl3Wg",
      spotifyTrackId: "5FG7Tl93LdH117jEKYl3Wg",
    },
    {
      id: "song-2",
      guestId: "g-david",
      title: "Last Last",
      artist: "Burna Boy",
      category: "games",
      status: "approved",
      spotifyUrl: "https://open.spotify.com/track/5YbPxJwPfrj7uswNwoF1pJ",
      spotifyTrackId: "5YbPxJwPfrj7uswNwoF1pJ",
    },
    {
      id: "song-3",
      guestId: "g-ara",
      title: "Calm Down",
      artist: "Rema",
      category: "food",
      status: "approved",
      spotifyUrl: "https://open.spotify.com/track/0WtM2NBVQNNJLh6scP13H8",
      spotifyTrackId: "0WtM2NBVQNNJLh6scP13H8",
    },
    {
      id: "song-4",
      guestId: "g-amuza",
      title: "Lonely At The Top",
      artist: "Asake",
      category: "wind_down",
      status: "approved",
      spotifyUrl: "https://open.spotify.com/track/3yR52f4x6mB46sE8xS0Q4R",
      spotifyTrackId: "3yR52f4x6mB46sE8xS0Q4R",
    },
    {
      id: "song-5",
      guestId: "g-david",
      title: "Shake It Off",
      artist: "Taylor Swift",
      category: "throwbacks",
      status: "pending",
      spotifyUrl: "https://open.spotify.com/track/0cqRj7pUJDkTCEsJkx8snD",
      spotifyTrackId: "0cqRj7pUJDkTCEsJkx8snD",
    },
    {
      id: "song-6",
      guestId: "g-ayomide-b",
      title: "Rush",
      artist: "Ayra Starr",
      category: "games",
      status: "pending",
      spotifyUrl: "https://open.spotify.com/track/3mF1J0H5dK3jK4J1gQ2fG4",
      spotifyTrackId: "3mF1J0H5dK3jK4J1gQ2fG4",
    },
  ];

  const songs: SongSubmissionRecord[] = seedSongs.map((s) => ({
    id: s.id,
    eventId: EVENT_ID,
    guestId: s.guestId,
    title: s.title,
    artist: s.artist,
    normalizedKey: normalizeSongKey(s.artist, s.title),
    spotifyUrl: s.spotifyUrl,
    spotifyTrackId: s.spotifyTrackId,
    artworkUrl: "",
    category: s.category,
    status: s.status,
    createdAt: now,
  }));

  const songVotes: SongVoteRecord[] = [
    { id: "sv-1", eventId: EVENT_ID, songId: "song-1", guestId: "g-ara", createdAt: now },
    { id: "sv-2", eventId: EVENT_ID, songId: "song-1", guestId: "g-david", createdAt: now },
    { id: "sv-3", eventId: EVENT_ID, songId: "song-1", guestId: "g-amuza", createdAt: now },
    { id: "sv-4", eventId: EVENT_ID, songId: "song-2", guestId: "g-ayomide-a", createdAt: now },
    { id: "sv-5", eventId: EVENT_ID, songId: "song-2", guestId: "g-bolaji", createdAt: now },
    { id: "sv-6", eventId: EVENT_ID, songId: "song-3", guestId: "g-ayomide-b", createdAt: now },
  ];

  const parkQuotes: ParkQuoteRecord[] = [
    {
      id: "pq-1",
      eventId: EVENT_ID,
      quoteText: "We don't call it tax fraud, it's called tax planning.",
      saidBy: "Amuza",
      submittedByGuestId: "g-david",
      isHidden: false,
      createdAt: now,
    },
    {
      id: "pq-2",
      eventId: EVENT_ID,
      quoteText: "200 naira is paper, not a token.",
      saidBy: "Ayomide Aderotoye",
      submittedByGuestId: "g-ara",
      isHidden: false,
      createdAt: now,
    },
  ];

  const games: GameRecord[] = CURATED_GAMES_LIBRARY.map((g) => ({
    ...g,
    eventId: EVENT_ID,
    createdAt: now,
  }));

  const gameSessions: GameSessionRecord[] = [];
  const gameScores: GameScoreRecord[] = [];

  const polls: PollRecord[] = [
    {
      id: "poll-next-game",
      eventId: EVENT_ID,
      question: "Which group game should we kick off after food?",
      status: "draft",
      hideResultsUntilClosed: true,
      resultsRevealed: false,
      createdAt: now,
    },
  ];

  const pollOptions: PollOptionRecord[] = [
    { id: "po-1", eventId: EVENT_ID, pollId: "poll-next-game", label: "Who's Most Likely To", sortOrder: 1 },
    { id: "po-2", eventId: EVENT_ID, pollId: "poll-next-game", label: "Who Said It? (RSVP Secrets)", sortOrder: 2 },
    { id: "po-3", eventId: EVENT_ID, pollId: "poll-next-game", label: "Charades / Act It Out", sortOrder: 3 },
  ];

  const pollVotes: PollVoteRecord[] = [];

  const awards: AwardRecord[] = DEFAULT_AWARDS_LIBRARY.map((a) => ({
    id: a.id,
    eventId: EVENT_ID,
    title: a.title,
    description: a.description,
    winnerGuestId: null,
    isRevealed: false,
    sortOrder: a.sortOrder,
  }));

  const awardVotes: AwardVoteRecord[] = [];

  const activityLogs: ActivityLogRecord[] = [
    {
      id: "log-1",
      eventId: EVENT_ID,
      actorType: "system",
      actorName: "Flux Babies OS",
      action: "event_initialized",
      metadata: { stage: "before_arrival" },
      createdAt: now,
    },
  ];

  return {
    version: 1,
    event,
    stages,
    guests,
    announcements,
    teams: [],
    teamMembers: [],
    pairingRounds: [],
    pairingMembers: [],
    assignmentHistory: [],
    missionPool,
    nicknamePool,
    surprises,
    songs,
    songVotes,
    parkQuotes,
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
