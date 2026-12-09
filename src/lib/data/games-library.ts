import type { GamePrompt, VibeTag } from "../types";

export interface SeedGameDefinition {
  id: string;
  slug: string;
  name: string;
  category: string;
  engineType: "offline" | "digital_assisted";
  vibeTag: VibeTag;
  description: string;
  format: "team" | "group" | "individual";
  phoneInvolvement: "low" | "medium";
  participantCount: string;
  durationMinutes: number;
  instructions: string;
  scoringRules: string;
  requiredMaterials: string;
  prompts: GamePrompt[];
}

export const CURATED_GAMES_LIBRARY: SeedGameDefinition[] = [
  {
    id: "game-impostor",
    slug: "impostor",
    name: "Impostor (Undercover)",
    category: "Social Deduction",
    engineType: "digital_assisted",
    vibeTag: "fun",
    description:
      "Everyone gets the same Lagos word except 1–2 Impostors. Drop 1-word clues offline and vote out who is faking it.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 20,
    instructions:
      "Hold your private card to peek at the secret word. Go around the circle giving a 1-word clue (not too obvious), then vote on your phone who the Impostor is.",
    scoringRules: "Correct votes earn +10 pts; surviving Impostors earn +20 pts.",
    requiredMaterials: "Phones for secret card & voting, sharp poker faces",
    prompts: [
      { id: "imp-1", text: "Owambe", tag: "fun" },
      { id: "imp-2", text: "Third Mainland Bridge", tag: "fun" },
      { id: "imp-3", text: "Monday Standup", tag: "fun" },
      { id: "imp-4", text: "Ikeja Computer Village", tag: "fun" },
      { id: "imp-5", text: "Shoprite", tag: "fun" },
      { id: "imp-6", text: "Quilox", tag: "spicy" },
      { id: "imp-7", text: "Lekki Toll Gate", tag: "fun" },
      { id: "imp-8", text: "Suya Spot at Midnight", tag: "fun" },
      { id: "imp-9", text: "Eko Hotel", tag: "fun" },
      { id: "imp-10", text: "NYSC Camp", tag: "fun" },
      { id: "imp-11", text: "Balogun Market", tag: "fun" },
      { id: "imp-12", text: "Detty December Flight", tag: "spicy" },
    ],
  },
  {
    id: "game-most-likely",
    slug: "most_likely_to",
    name: "Who's Most Likely To",
    category: "Banter",
    engineType: "digital_assisted",
    vibeTag: "fun",
    description:
      "Fast anonymous votes on who owns each title. Results stay hidden until the host reveals the damage.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 15,
    instructions:
      "Read the prompt aloud, vote honestly on your phone, and defend yourself once the results drop.",
    scoringRules: "No safe answers — optional +10 pts for unanimous picks.",
    requiredMaterials: "Phones only",
    prompts: [
      {
        id: "ml-1",
        text: "Vanish for 8 business months after saying 'let's link up soon'.",
        tag: "fun",
      },
      {
        id: "ml-2",
        text: "End up on a Lagos podcast giving terrible relationship advice.",
        tag: "spicy",
      },
      {
        id: "ml-3",
        text: "Borrow ₦50k and post VI soft-life stories the very next day.",
        tag: "fun",
      },
      {
        id: "ml-4",
        text: "Act completely unbothered while quietly losing their mind.",
        tag: "fun",
      },
      {
        id: "ml-5",
        text: "Say 'I'm 5 minutes away' while still looking for their other shoe.",
        tag: "fun",
      },
      {
        id: "ml-6",
        text: "Relocate abroad and only tell the group chat from Heathrow.",
        tag: "connection",
      },
      {
        id: "ml-7",
        text: "Argue with a Bolt driver over ₦300 out of pure principle.",
        tag: "fun",
      },
      {
        id: "ml-8",
        text: "Become everyone's unpaid therapist before the sun goes down.",
        tag: "connection",
      },
      {
        id: "ml-9",
        text: "Drop the sharpest life advice right after three awful jokes.",
        tag: "connection",
      },
      {
        id: "ml-10",
        text: "Remember a random detail you mentioned once nine months ago.",
        tag: "connection",
      },
      {
        id: "ml-11",
        text: "End a whole talking stage because of one cringe voice note.",
        tag: "spicy",
      },
      {
        id: "ml-12",
        text: "Start group chat chaos and reply 'lmaooo that's crazy'.",
        tag: "spicy",
      },
      {
        id: "ml-13",
        text: "Accidentally like a 2021 photo while doing deep-dive research on an ex.",
        tag: "spicy",
      },
      {
        id: "ml-14",
        text: "Go back to a toxic situationship after swearing they were done.",
        tag: "spicy",
      },
      {
        id: "ml-15",
        text: "Leave a party without telling a single soul and text 'I got home safe' at 2 AM.",
        tag: "fun",
      },
      {
        id: "ml-16",
        text: "Demand admin rights in every WhatsApp group they join.",
        tag: "fun",
      },
    ],
  },
  {
    id: "game-who-said-it",
    slug: "who_said_it",
    name: "Who Said It?",
    category: "RSVP Mystery",
    engineType: "digital_assisted",
    vibeTag: "connection",
    description:
      "Pulls from the secret fun facts everyone dropped during RSVP. Guess who wrote each one before the host exposes them.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 15,
    instructions:
      "Read the anonymous fun fact, watch for guilty faces, and lock in who you think wrote it.",
    scoringRules: "Correct guessers earn +10 points when the author is revealed.",
    requiredMaterials: "RSVP fun facts + phones",
    prompts: [
      {
        id: "wsi-fallback-1",
        text: "Prompts load from everyone's secret RSVP fun facts.",
        tag: "connection",
      },
    ],
  },
  {
    id: "game-who-dropped-track",
    slug: "who_dropped_track",
    name: "Who Dropped This Track?",
    category: "Music Mystery",
    engineType: "digital_assisted",
    vibeTag: "fun",
    description:
      "Plays one of the crew's secret 3 Spotify picks. Guess who sneaked that song onto the playlist before the reveal.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 15,
    instructions:
      "Listen to the song on the speaker (or tap Listen on Spotify), clock who is mouthing every word, and lock in your vote.",
    scoringRules: "Correct guessers earn +10 points when the submitter is exposed.",
    requiredMaterials: "Approved playlist + Bluetooth speaker + phones",
    prompts: [
      {
        id: "wdt-fallback-1",
        text: "Tracks load straight from the crew's approved Spotify submissions.",
        tag: "fun",
      },
    ],
  },
  {
    id: "game-would-you-rather",
    slug: "would_you_rather",
    name: "Unpopular Opinions & Hot Takes",
    category: "Debates",
    engineType: "digital_assisted",
    vibeTag: "spicy",
    description:
      "No fence-sitting. Pick a side on sharp adult Lagos dilemmas and defend your stance once the split reveals.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 15,
    instructions:
      "Lock in Option A or Option B on your phone. Once the host reveals the split, the minority side has 30 seconds to defend itself.",
    scoringRules: "Pure bragging rights and loud debates.",
    requiredMaterials: "Phones only",
    prompts: [
      {
        id: "wyr-1",
        text: "Dating a coworker:",
        optionA: "Fair game if you're both adults",
        optionB: "Never — keep your peace and paycheck separate",
        tag: "spicy",
      },
      {
        id: "wyr-2",
        text: "Going through your partner's phone:",
        optionA: "Zero excuses, immediate red flag",
        optionB: "If my spirit is restless, I'm checking",
        tag: "spicy",
      },
      {
        id: "wyr-3",
        text: "Ghosting after 3 good dates:",
        optionA: "Cowardly — send a 2-sentence text",
        optionB: "No reply is a reply, move on",
        tag: "spicy",
      },
      {
        id: "wyr-4",
        text: "Someone says 'I forgot to reply' after 4 days:",
        optionA: "Real adult life — I do it too",
        optionB: "You saw it and chose peace over me",
        tag: "fun",
      },
      {
        id: "wyr-5",
        text: "Lagos life cheat code:",
        optionA: "Never pay Lagos rent again",
        optionB: "Free first-class flights anywhere for life",
        tag: "fun",
      },
      {
        id: "wyr-6",
        text: "Splitting the bill on a first date:",
        optionA: "Whoever invited pays, period",
        optionB: "Offer to split — adult energy",
        tag: "spicy",
      },
      {
        id: "wyr-7",
        text: "Career choice for 2027:",
        optionA: "Double your income with the same grind",
        optionB: "Same pay with 4-day weeks & 8 weeks leave",
        tag: "connection",
      },
      {
        id: "wyr-8",
        text: "Phone risk:",
        optionA: "Last 5 voice notes played on the speaker",
        optionB: "Last 10 Google searches read aloud",
        tag: "spicy",
      },
      {
        id: "wyr-9",
        text: "Friendship honesty:",
        optionA: "Tell me the brutal truth immediately",
        optionB: "Deliver it softly when I'm ready to hear it",
        tag: "connection",
      },
      {
        id: "wyr-10",
        text: "Group chat curse:",
        optionA: "Read receipts permanently forced ON everywhere",
        optionB: "Every 'I'm outside' text sends your live GPS pin",
        tag: "fun",
      },
      {
        id: "wyr-11",
        text: "Curiosity test:",
        optionA: "Know everyone's real first impression of you",
        optionB: "Watch a 30-second clip of your life 5 years from now",
        tag: "connection",
      },
      {
        id: "wyr-12",
        text: "December survival:",
        optionA: "Zero Lagos traffic for an entire year",
        optionB: "Zero fuel, Uber, or Bolt costs for 2 years",
        tag: "fun",
      },
    ],
  },
  {
    id: "game-two-truths",
    slug: "two_truths",
    name: "Two Truths & a Lie",
    category: "Hot Seat",
    engineType: "digital_assisted",
    vibeTag: "connection",
    description:
      "One person takes the hot seat and drops 3 stories — two real, one pure cap. Interrogate them, then lock your guess.",
    format: "individual",
    phoneInvolvement: "medium",
    participantCount: "All guests (1 spotlight at a time)",
    durationMinutes: 15,
    instructions:
      "Listen to the player's 3 statements (#1, #2, #3), cross-examine them for 30 seconds, then vote which one is the lie.",
    scoringRules: "Correct guessers earn +10 pts; fooling most of the circle earns the speaker +20 pts.",
    requiredMaterials: "Phones only",
    prompts: [
      { id: "tt-1", text: "Statement #1, #2, or #3 — spot the cap.", tag: "connection" },
    ],
  },
  {
    id: "game-mafia",
    slug: "mafia",
    name: "Mafia",
    category: "Social Deduction",
    engineType: "digital_assisted",
    vibeTag: "fun",
    description:
      "Secretly deals Mafia, Doctor, Detective & Villager roles to checked-in phones via Hold-to-Peek.",
    format: "group",
    phoneInvolvement: "low",
    participantCount: "6–12 checked-in guests",
    durationMinutes: 25,
    instructions:
      "Hold your private card to peek at your role, then put your phone face-down. The host runs Day & Night rounds offline.",
    scoringRules: "Winning faction (Town or Mafia) earns +15 pts each.",
    requiredMaterials: "Phones for role deal only, then poker faces",
    prompts: [
      { id: "mf-1", text: "Hold your role card to peek, then lock eyes with the circle.", tag: "fun" },
    ],
  },
  {
    id: "game-real-talk",
    slug: "real_talk_swap",
    name: "Real Talk Pair Swap",
    category: "Real Talk",
    engineType: "offline",
    vibeTag: "connection",
    description:
      "Pairs two people who don't talk every day with one honest question and 5 minutes of phones-down conversation.",
    format: "group",
    phoneInvolvement: "low",
    participantCount: "Random pairs (via Pairs)",
    durationMinutes: 15,
    instructions:
      "Check your pair in the People tab, read the prompt, then pocket your phone for 5 minutes and actually talk.",
    scoringRules: "No scores — just real conversation.",
    requiredMaterials: "Random Pair reveal + 5-min Phones Down",
    prompts: [
      {
        id: "rt-1",
        text: "What did you honestly think about me the first week we worked together vs now?",
        tag: "connection",
      },
      {
        id: "rt-2",
        text: "Describe a version of yourself you completely outgrew in the last 2 years.",
        tag: "connection",
      },
      {
        id: "rt-3",
        text: "What's something you're quietly proud of this year that you never posted online?",
        tag: "connection",
      },
      {
        id: "rt-4",
        text: "What do people assume about you before they actually know you?",
        tag: "connection",
      },
      {
        id: "rt-5",
        text: "What was the most unexpected plot twist of your 2026?",
        tag: "connection",
      },
      {
        id: "rt-6",
        text: "What's a boundary you used to feel guilty about setting that now protects your peace?",
        tag: "connection",
      },
      {
        id: "rt-7",
        text: "What's a green flag in friends or partners you completely overlooked two years ago?",
        tag: "spicy",
      },
      {
        id: "rt-8",
        text: "If money wasn't a factor for 12 months, what would you quietly disappear to build or learn?",
        tag: "connection",
      },
    ],
  },
  {
    id: "game-charades",
    slug: "charades",
    name: "Charades (Lagos Edition)",
    category: "Team Action",
    engineType: "offline",
    vibeTag: "fun",
    description:
      "Zero-phone team acting with sharp Lagos & office-life prompts. 60 seconds on the clock.",
    format: "team",
    phoneInvolvement: "low",
    participantCount: "Teams (2–4 squads)",
    durationMinutes: 20,
    instructions:
      "One actor steps up, peeks at the prompt on the host's screen, and acts with zero words or lip-syncing.",
    scoringRules: "+10 points per guessed prompt within 60 seconds.",
    requiredMaterials: "Host prompt screen + Phones Down mode",
    prompts: [
      { id: "ch-1", text: "Danfo conductor shouting 'Oshodi Oke!' in gridlock", tag: "fun" },
      { id: "ch-2", text: "Checking your bank app the morning after a December night out", tag: "fun" },
      { id: "ch-3", text: "Walking past someone you owe a 3-week-old WhatsApp reply", tag: "spicy" },
      { id: "ch-4", text: "Pretending to look deeply busy when your manager walks past", tag: "fun" },
      { id: "ch-5", text: "Negotiating with LASTMA at Ikeja Underbridge", tag: "fun" },
      { id: "ch-6", text: "Opening a pot of party Jollof and inspecting the bottom", tag: "fun" },
      { id: "ch-7", text: "Trying to look unbothered while flirting at an owambe", tag: "spicy" },
      { id: "ch-8", text: "Running after a Bolt driver who drove past your junction", tag: "fun" },
      { id: "ch-9", text: "Nollywood slow-motion betrayal reveal", tag: "fun" },
      { id: "ch-10", text: "Trying to act calm when NEPA takes light during a client demo", tag: "fun" },
    ],
  },
  {
    id: "game-music-guessing",
    slug: "music_guessing",
    name: "Finish The Bar / Name That Track",
    category: "Music",
    engineType: "offline",
    vibeTag: "fun",
    description:
      "Team music clash off the crew's playlist — name the song in 5 seconds or drop the next line clean.",
    format: "team",
    phoneInvolvement: "low",
    participantCount: "Teams",
    durationMinutes: 20,
    instructions:
      "Host plays 5 seconds of a track on the speaker. First squad to shout Artist + Title (or finish the bar word-for-word) takes the round.",
    scoringRules: "+10 pts for Artist & Title; +5 bonus pts for finishing the next bar clean.",
    requiredMaterials: "Bluetooth speaker + Picnic Playlist",
    prompts: [
      { id: "mg-1", text: "Round 1: 2010–2016 Naija Classics (Wizkid, Wande Coal, D'banj, P-Square)", tag: "fun" },
      { id: "mg-2", text: "Round 2: Alté & Late-Night Vibes (Tems, Show Dem Camp, Odunsi, Boj)", tag: "connection" },
      { id: "mg-3", text: "Round 3: Street Hop & Detty December Anthems (Asake, Seyi Vibez, Burna Boy)", tag: "fun" },
    ],
  },
  {
    id: "game-photo-scavenger",
    slug: "photo_scavenger",
    name: "Park Photo Sprint",
    category: "Creative",
    engineType: "offline",
    vibeTag: "fun",
    description:
      "10-minute team camera sprint around Ndubuisi Kanu Park. Upload your frames to the Shared Album for judging.",
    format: "team",
    phoneInvolvement: "low",
    participantCount: "Teams",
    durationMinutes: 15,
    instructions:
      "Each squad gets 10 minutes to shoot all 5 frames around the park, then drop them in the Shared Album (More tab).",
    scoringRules: "+10 pts per frame + +15 pts bonus for Best Overall Shot.",
    requiredMaterials: "1 phone camera per team + Shared Album link",
    prompts: [
      { id: "ps-1", text: "Stage an iconic Afrobeats or hip-hop album cover on the lawn.", tag: "fun" },
      { id: "ps-2", text: "A painfully serious 'Tech Founders Who Just Raised $4M' bench portrait.", tag: "fun" },
      { id: "ps-3", text: "A Nollywood movie poster titled 'Betrayal in Alausa'.", tag: "fun" },
      { id: "ps-4", text: "A paparazzi shot of one teammate pretending to dodge the press.", tag: "fun" },
      { id: "ps-5", text: "A genuine candid laugh from another squad without them noticing.", tag: "connection" },
    ],
  },
  {
    id: "game-lagos-trivia",
    slug: "lagos_trivia",
    name: "Lagos & Crew Rapid Trivia",
    category: "Trivia",
    engineType: "offline",
    vibeTag: "fun",
    description:
      "Fast 10-question team showdown on Lagos street lore, Nigerian pop culture, and Flux group chat history.",
    format: "team",
    phoneInvolvement: "low",
    participantCount: "Teams",
    durationMinutes: 15,
    instructions:
      "Host reads each question aloud. Teams get 15 seconds to huddle and lock in their final answer.",
    scoringRules: "+10 points per correct answer.",
    requiredMaterials: "Host answer key + Scoreboard",
    prompts: [
      { id: "lt-1", text: "What year did Wizkid drop 'Superstar'?", answer: "2011", tag: "fun" },
      { id: "lt-2", text: "Which Lagos local government area is Ndubuisi Kanu Park located in?", answer: "Ikeja (Alausa)", tag: "fun" },
      { id: "lt-3", text: "In the Flux group chat, what did Amuza insist 'tax fraud' is actually called?", answer: "Tax planning", tag: "fun" },
      { id: "lt-4", text: "Which 2024 film did David joke everyone was attending the premiere of?", answer: "Children of Blood and Bone", tag: "fun" },
      { id: "lt-5", text: "Complete the classic Lagos danfo warning: 'Enter with your ___!'", answer: "Change", tag: "fun" },
      { id: "lt-6", text: "Which Wizkid & Tems track became the first Nigerian song in the US Billboard Top 10?", answer: "Essence", tag: "fun" },
      { id: "lt-7", text: "According to Ayomide, ₦200 is not a picnic token — what is it?", answer: "Paper", tag: "fun" },
      { id: "lt-8", text: "What iconic Ikeja landmark sits right across from Alausa Secretariat?", answer: "Ndubuisi Kanu Park / Johnson Jakande Tinubu Park", tag: "fun" },
      { id: "lt-9", text: "Which Burna Boy album won Best Global Music Album at the 2021 Grammys?", answer: "Twice as Tall", tag: "fun" },
      { id: "lt-10", text: "True or False: Someone in this group genuinely tried to rename the chat 'Pic :Taylor swift girls'.", answer: "True (David!)", tag: "spicy" },
    ],
  },
];

export const DEFAULT_AWARDS_LIBRARY: Array<{
  id: string;
  title: string;
  description: string;
  sortOrder: number;
}> = [
  {
    id: "aw-1",
    title: "Most Likely to Demand Admin Rights",
    description: "Cannot rest until they control the group name and rules.",
    sortOrder: 1,
  },
  {
    id: "aw-2",
    title: "Best Dressed",
    description: "Did not dress for grass; dressed for a lookbook.",
    sortOrder: 2,
  },
  {
    id: "aw-3",
    title: "Biggest Entertainer",
    description: "Carried the jokes, commentary, and energy all afternoon.",
    sortOrder: 3,
  },
  {
    id: "aw-4",
    title: "Most Unexpected Personality",
    description: "Quiet on Slack and WhatsApp, completely unhinged at the park.",
    sortOrder: 4,
  },
  {
    id: "aw-5",
    title: "Social Butterfly",
    description: "Spoke to literally everybody and formed three new alliances.",
    sortOrder: 5,
  },
  {
    id: "aw-6",
    title: "Most Competitive",
    description: "Treated friendly picnic games like the Champions League final.",
    sortOrder: 6,
  },
  {
    id: "aw-7",
    title: "Flux Babies MVP",
    description: "The undisputed heart and soul of December 23.",
    sortOrder: 7,
  },
];

const LEGACY_GAME_MARKERS: Record<string, string[]> = {
  most_likely_to: ["concert choreography", "coffee order"],
  would_you_rather: ["Would You Rather / Hot Take Split", "Picnic fuel forever?"],
  mafia: ["Mafia / Werewolf Role Dealer"],
  charades: ["Charades / Act It Out", "Carrying heavy nylon bags"],
  real_talk_swap: ["truly great Sunday"],
  music_guessing: ["Afrobeats & Throwback Finish-The-Lyric"],
  photo_scavenger: ["Park Photo Scavenger Hunt", "mid-air jump shot"],
  lagos_trivia: ["Lagos & Pop-Culture Rapid Trivia"],
};

/**
 * Detects pre-overhaul seeded game rows so existing Supabase or Demo datasets
 * automatically upgrade to the grown-up Lagos prompts without wiping the DB.
 */
export function isLegacySeededGame(game: {
  slug: string;
  name: string;
  prompts: GamePrompt[];
}): boolean {
  const markers = LEGACY_GAME_MARKERS[game.slug];
  if (!markers) return false;
  const blob = `${game.name}\n${game.prompts.map((p) => p.text).join("\n")}`;
  return markers.some((marker) => blob.includes(marker));
}
