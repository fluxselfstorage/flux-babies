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
    id: "game-most-likely",
    slug: "most_likely_to",
    name: "Who's Most Likely To",
    category: "Social Chaos",
    engineType: "digital_assisted",
    vibeTag: "fun",
    description:
      "Rapid-fire crew votes on who owns the title. Results stay sealed until the organiser drops the reveal.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 15,
    instructions:
      "Read the prompt aloud, lock in your honest vote on your phone, and argue peacefully once the numbers hit the screen.",
    scoringRules: "Winner(s) of each round earn +10 chaos points (optional).",
    requiredMaterials: "Phones only (30s per prompt)",
    prompts: [
      { id: "ml-1", text: "Most likely to say 'I'm on my way' while still in the shower.", tag: "fun" },
      { id: "ml-2", text: "Most likely to disappear for 15 minutes and return with suya or small chops.", tag: "fun" },
      { id: "ml-3", text: "Most likely to demand Admin rights in every WhatsApp group.", tag: "fun" },
      { id: "ml-4", text: "Most likely to leave work early on Dec 23 and act shocked when asked.", tag: "fun" },
      { id: "ml-5", text: "Most likely to negotiate a ₦200 bolt fare like a Wall Street merger.", tag: "fun" },
      { id: "ml-6", text: "Most likely to turn a chill picnic into a full concert choreography.", tag: "fun" },
      { id: "ml-7", text: "Most likely to bring three outfits 'just in case' for one afternoon.", tag: "fun" },
      { id: "ml-8", text: "Most likely to become everyone's unofficial therapist before sunset.", tag: "connection" },
      { id: "ml-9", text: "Most likely to randomly move abroad next year and only tell us from the airport.", tag: "connection" },
      { id: "ml-10", text: "Most likely to drop the wisest advice after cracking three terrible jokes.", tag: "connection" },
      { id: "ml-11", text: "Most likely to quietly remember everyone's birthday and coffee order.", tag: "connection" },
      { id: "ml-12", text: "Most likely to ghost a talking stage over one bad typo.", tag: "spicy" },
      { id: "ml-13", text: "Most likely to start group chat drama then say 'I was just playing'.", tag: "spicy" },
      { id: "ml-14", text: "Most likely to stalk an ex's story from a burner account and accidentally like it.", tag: "spicy" },
      { id: "ml-15", text: "Most likely to catch feelings after two good voice notes.", tag: "spicy" },
      { id: "ml-16", text: "Most likely to reply 'haha crazy' when they definitely caused the plot twist.", tag: "spicy" },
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
      "Pulls directly from the private Secret Ammo facts you dropped during RSVP. Guess the author before we expose them!",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 15,
    instructions:
      "Read the anonymous fun fact on your screen, size up the crew, and lock in who you think wrote it.",
    scoringRules: "Correct guessers earn +10 points when the author is revealed.",
    requiredMaterials: "RSVP fun facts + phones",
    prompts: [
      {
        id: "wsi-fallback-1",
        text: "Prompt queue loads directly from guests' private RSVP Secret Ammo entries.",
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
      "Plays one of the crew's secret 3 Spotify drops. Guess which friend put that song on the picnic playlist before Admin exposes the DJ!",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 15,
    instructions:
      "Listen to the track playing on the speaker (or tap Listen on Spotify), watch everyone's guilty faces, and vote who submitted it.",
    scoringRules: "Correct guessers earn +10 points when the secret DJ is exposed.",
    requiredMaterials: "Approved crew playlist + Bluetooth speaker + phones",
    prompts: [
      {
        id: "wdt-fallback-1",
        text: "Track queue loads straight from the crew's approved secret Spotify drops.",
        tag: "fun",
      },
    ],
  },
  {
    id: "game-would-you-rather",
    slug: "would_you_rather",
    name: "Would You Rather / Hot Take Split",
    category: "Debates",
    engineType: "digital_assisted",
    vibeTag: "fun",
    description:
      "Two impossible choices, live split percentage bars, and passionate Lagos picnic debates.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 15,
    instructions:
      "Pick Option A or Option B on your phone—no sitting on the fence. Defend your choice once the split reveals.",
    scoringRules: "No winners—just bragging rights and loud debates.",
    requiredMaterials: "Phones only",
    prompts: [
      {
        id: "wyr-1",
        text: "Housing or flights for life?",
        optionA: "Never pay Lagos rent again",
        optionB: "Free first-class flights for life",
        tag: "fun",
      },
      {
        id: "wyr-2",
        text: "Picnic fuel forever?",
        optionA: "Only smoky party Jollof forever",
        optionB: "Unlimited suya + grilled catfish forever",
        tag: "fun",
      },
      {
        id: "wyr-3",
        text: "December commute rule:",
        optionA: "Zero traffic anywhere in Lagos for 1 year",
        optionB: "Never pay for fuel or Uber for 2 years",
        tag: "fun",
      },
      {
        id: "wyr-4",
        text: "Work chat plot twist:",
        optionA: "Accidentally send a rant about your boss to the main group",
        optionB: "Speak on a hot mic during an all-hands call",
        tag: "fun",
      },
      {
        id: "wyr-5",
        text: "Honest perspective:",
        optionA: "Know everyone's honest first impression of you",
        optionB: "See a 30-second clip of your life 5 years from now",
        tag: "connection",
      },
      {
        id: "wyr-6",
        text: "2027 energy:",
        optionA: "Double your income doing the exact same routine",
        optionB: "Keep your current pay with 4-day weeks & 8 weeks vacation",
        tag: "connection",
      },
      {
        id: "wyr-7",
        text: "Friendship honesty test:",
        optionA: "Always be told the brutal truth immediately",
        optionB: "Be protected gently until the timing is right",
        tag: "connection",
      },
      {
        id: "wyr-8",
        text: "Table exposure (HR-safe spice):",
        optionA: "Last 5 voice notes played on the picnic speaker",
        optionB: "Last 10 Google searches read out loud",
        tag: "spicy",
      },
      {
        id: "wyr-9",
        text: "Dating app honesty:",
        optionA: "Everyone at work sees your hinge/bumble opener",
        optionB: "Your mom picks your next 3 dates",
        tag: "spicy",
      },
      {
        id: "wyr-10",
        text: "One group chat sin:",
        optionA: "Read receipts permanently forced ON everywhere",
        optionB: "Every 'I'm outside' text sends your live GPS pin",
        tag: "spicy",
      },
      {
        id: "wyr-11",
        text: "Friday night confession:",
        optionA: "Text your situationship 'what are we?' right now",
        optionB: "Let the person to your left reply to your last DM",
        tag: "spicy",
      },
      {
        id: "wyr-12",
        text: "Detty December rule:",
        optionA: "Zero photos allowed all December, only memories",
        optionB: "One embarrassing karaoke video posted to WhatsApp status",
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
      "One guest takes the Hot Seat and tells 3 stories—two real, one cap. Everyone locks in which one is the lie.",
    format: "individual",
    phoneInvolvement: "medium",
    participantCount: "All guests (1 spotlight at a time)",
    durationMinutes: 15,
    instructions:
      "Listen to the Hot Seat player's 3 statements (#1, #2, #3), interrogate them for 30 seconds, then lock your guess on screen.",
    scoringRules: "Correct guessers get +10 pts; fooling 70%+ of the table earns the speaker +20 pts.",
    requiredMaterials: "Phones only",
    prompts: [
      { id: "tt-1", text: "Statement #1, #2, or #3 — spot the cap!", tag: "connection" },
    ],
  },
  {
    id: "game-mafia",
    slug: "mafia",
    name: "Mafia / Werewolf Role Dealer",
    category: "Social Deduction",
    engineType: "digital_assisted",
    vibeTag: "fun",
    description:
      "Secretly deals Mafia, Doctor, Detective & Villager roles straight to checked-in phones via the Hold-to-Peek card.",
    format: "group",
    phoneInvolvement: "low",
    participantCount: "6–12 checked-in guests",
    durationMinutes: 25,
    instructions:
      "Hold your Classified Card to peek at your role, then put your phone face-down. The moderator runs Day & Night rounds offline.",
    scoringRules: "Winning faction (Town or Mafia) earns +15 pts each.",
    requiredMaterials: "Phones for deal only, then eyes & poker faces",
    prompts: [
      { id: "mf-1", text: "Hold your role card to peek, then lock eyes with the circle.", tag: "fun" },
    ],
  },
  {
    id: "game-charades",
    slug: "charades",
    name: "Charades / Act It Out",
    category: "Offline Chaos",
    engineType: "offline",
    vibeTag: "fun",
    description:
      "Classic zero-phone team acting with a Lagos & office-comedy prompt deck. 60 seconds per round.",
    format: "team",
    phoneInvolvement: "low",
    participantCount: "Teams (2–4 squads)",
    durationMinutes: 20,
    instructions:
      "One actor steps up from the active team, peeks at the prompt on the organiser's phone, and acts with ZERO words or lip-syncing.",
    scoringRules: "+10 points per guessed card within 60 seconds.",
    requiredMaterials: "Organiser's prompt deck + Screen-Down mode",
    prompts: [
      { id: "ch-1", text: "Danfo conductor shouting 'Oshodi Oke!' in traffic", tag: "fun" },
      { id: "ch-2", text: "Pretending to type fast when your boss walks behind your desk", tag: "fun" },
      { id: "ch-3", text: "Trying to catch a bolt driver who drove past your junction", tag: "fun" },
      { id: "ch-4", text: "Opening a pot of party Jollof and checking if it's burnt", tag: "fun" },
      { id: "ch-5", text: "Dodging LASTMA at Ikeja Underbridge", tag: "fun" },
      { id: "ch-6", text: "Taking 45 mirror selfies before picking the first one", tag: "fun" },
      { id: "ch-7", text: "Nollywood dramatic slow-motion slap reaction", tag: "fun" },
      { id: "ch-8", text: "Checking your bank app after December outings", tag: "fun" },
      { id: "ch-9", text: "Carrying heavy nylon bags up three flights of stairs", tag: "fun" },
      { id: "ch-10", text: "Trying to flirt politely while eating messy suya", tag: "spicy" },
      { id: "ch-11", text: "Walking past someone you owe a WhatsApp reply", tag: "spicy" },
      { id: "ch-12", text: "Burna Boy stage entrance at Eko Hotel", tag: "fun" },
    ],
  },
  {
    id: "game-real-talk",
    slug: "real_talk_swap",
    name: "Real Talk Pair Swap",
    category: "Genuine Connection",
    engineType: "offline",
    vibeTag: "connection",
    description:
      "Pairs two people who don't talk every day with one thoughtful, zero-cringe prompt + a 5-minute Screen-Down walk.",
    format: "group",
    phoneInvolvement: "low",
    participantCount: "Random pairs (via Pair Generator)",
    durationMinutes: 15,
    instructions:
      "Check your pair in the People tab, read the prompt, then put your phone in your pocket for 5 minutes and actually talk.",
    scoringRules: "Participation points (+5 pts) for finishing the 5-minute swap.",
    requiredMaterials: "Random Pair reveal + 5-min Screen-Down",
    prompts: [
      { id: "rt-1", text: "What's something people at work always assume about you that's completely wrong?", tag: "connection" },
      { id: "rt-2", text: "What was the best unexpected plot twist of your 2026?", tag: "connection" },
      { id: "rt-3", text: "If money wasn't a factor for one year, what weird project or skill would you obsess over?", tag: "connection" },
      { id: "rt-4", text: "What's one small thing that instantly improves your mood on a rough Lagos week?", tag: "connection" },
      { id: "rt-5", text: "Who outside your family has quietly shaped how you see life?", tag: "connection" },
      { id: "rt-6", text: "What's a green flag in friends or partners you didn't appreciate two years ago?", tag: "spicy" },
      { id: "rt-7", text: "What's an unpopular opinion you genuinely stand by?", tag: "fun" },
      { id: "rt-8", text: "What does a truly great Sunday look like for you?", tag: "connection" },
    ],
  },
  {
    id: "game-music-guessing",
    slug: "music_guessing",
    name: "Afrobeats & Throwback Finish-The-Lyric",
    category: "Music",
    engineType: "offline",
    vibeTag: "fun",
    description:
      "Team music battle using the crew's submitted playlist—guess the song in 5 seconds or finish the next bar.",
    format: "team",
    phoneInvolvement: "low",
    participantCount: "Teams",
    durationMinutes: 20,
    instructions:
      "Speaker plays 5 seconds of a track from the Flux Babies Setlist. First squad member to raise a hand & name Artist + Title (or sing the next line) takes the point.",
    scoringRules: "+10 pts for Artist & Title; +5 bonus pts if your team harmonizes the chorus.",
    requiredMaterials: "Bluetooth speaker + Flux Babies Playlist",
    prompts: [
      { id: "mg-1", text: "Round 1: 2010–2016 Naija Throwbacks (Wizkid, D'banj, P-Square, Wande Coal)", tag: "fun" },
      { id: "mg-2", text: "Round 2: Alté & Chill Vibes (Tems, Cruel Santino, Odunsi, Show Dem Camp)", tag: "connection" },
      { id: "mg-3", text: "Round 3: Street Hop & Detty December Anthems (Asake, Seyi Vibez, Davido)", tag: "fun" },
    ],
  },
  {
    id: "game-photo-scavenger",
    slug: "photo_scavenger",
    name: "Park Photo Scavenger Hunt",
    category: "Outdoor Creative",
    engineType: "offline",
    vibeTag: "fun",
    description:
      "10-minute team photo sprint around Ndubuisi Kanu Park. Drop your shots straight into the Shared Drive Album!",
    format: "team",
    phoneInvolvement: "low",
    participantCount: "Teams",
    durationMinutes: 15,
    instructions:
      "Each squad has 10 minutes to stage all 5 shots around the park, then upload them to the Shared Drive Album (More tab) for judging.",
    scoringRules: "+10 pts per completed prompt + +15 pts bonus for Best Overall Shot.",
    requiredMaterials: "1 camera/phone per team + Shared Drive Album link",
    prompts: [
      { id: "ps-1", text: "Recreate an iconic Afrobeats or classic album cover on the lawn.", tag: "fun" },
      { id: "ps-2", text: "Nollywood dramatic poster pose ('Betrayal in Ikeja').", tag: "fun" },
      { id: "ps-3", text: "An action mid-air jump shot where everyone looks effortlessly cool.", tag: "fun" },
      { id: "ps-4", text: "A fake 'Forbes 30 Under 30 Founders' serious bench portrait.", tag: "fun" },
      { id: "ps-5", text: "Sneak a genuine candid laugh shot of another squad without them noticing.", tag: "connection" },
    ],
  },
  {
    id: "game-lagos-trivia",
    slug: "lagos_trivia",
    name: "Lagos & Pop-Culture Rapid Trivia",
    category: "Trivia",
    engineType: "offline",
    vibeTag: "fun",
    description:
      "Fast 10-question team showdown on Lagos lore, Nigerian pop culture, and Flux inside jokes.",
    format: "team",
    phoneInvolvement: "low",
    participantCount: "Teams",
    durationMinutes: 15,
    instructions:
      "Organiser reads each question aloud. Teams huddle for 15 seconds and shout or write their final answer before the reveal.",
    scoringRules: "+10 points per correct answer.",
    requiredMaterials: "Organiser answer key + Scoreboard",
    prompts: [
      { id: "lt-1", text: "What year did Wizkid release 'Superstar'?", answer: "2011", tag: "fun" },
      { id: "lt-2", text: "Which Lagos local government area is Ndubuisi Kanu Park located in?", answer: "Ikeja (Alausa)", tag: "fun" },
      { id: "lt-3", text: "In the Flux group chat, what did Amuza insist 'tax fraud' is actually called?", answer: "Tax planning", tag: "fun" },
      { id: "lt-4", text: "Which 2024 Nigerian film did David joke everyone was attending the premiere of?", answer: "Children of Blood and Bone", tag: "fun" },
      { id: "lt-5", text: "Complete the classic Lagos bus warning: 'Enter with your ___!'", answer: "Change", tag: "fun" },
      { id: "lt-6", text: "Which Tems & Wizkid track became the first Nigerian song to reach US Top 10?", answer: "Essence", tag: "fun" },
      { id: "lt-7", text: "According to Ayomide, ₦200 is not a picnic token—what is it?", answer: "Paper", tag: "fun" },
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
    title: "Best Dressed — Came to Oppress",
    description: "Did not dress for grass; dressed for a magazine cover.",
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
    description: "Quiet on Slack/WhatsApp, completely unhinged at the park.",
    sortOrder: 4,
  },
  {
    id: "aw-5",
    title: "Social Butterfly",
    description: "Spoke to literally everybody and forged three new alliances.",
    sortOrder: 5,
  },
  {
    id: "aw-6",
    title: "Most Competitive",
    description: "Treated friendly picnic games like the Olympic finals.",
    sortOrder: 6,
  },
  {
    id: "aw-7",
    title: "Overall Flux Babies MVP",
    description: "The undisputed heart and soul of December 23, 2026.",
    sortOrder: 7,
  },
];
