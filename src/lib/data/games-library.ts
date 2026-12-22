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
    category: "Banter",
    engineType: "digital_assisted",
    vibeTag: "fun",
    description:
      "The star game. 25 rapid-fire votes on who owns each title — pure banter, zero safe answers.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 15,
    instructions:
      "Tap who owns the title before the timer runs out. Results drop automatically when everyone votes.",
    scoringRules: "Pure bragging rights, loud debates, and instant receipts.",
    requiredMaterials: "Phones only",
    prompts: [
      { id: "ml-1", text: "Vanish for 8 business months after saying 'let's link up soon'.", tag: "fun" },
      { id: "ml-2", text: "End up on a Lagos podcast giving terrible relationship advice.", tag: "spicy" },
      { id: "ml-3", text: "Borrow ₦50k and post VI soft-life stories the very next day.", tag: "fun" },
      { id: "ml-4", text: "Act completely unbothered while quietly losing their mind.", tag: "fun" },
      { id: "ml-5", text: "Say 'I'm 5 minutes away' while still looking for their other shoe.", tag: "fun" },
      { id: "ml-6", text: "Relocate abroad and only tell the group chat from Heathrow.", tag: "connection" },
      { id: "ml-7", text: "Argue with a Bolt driver over ₦300 out of pure principle.", tag: "fun" },
      { id: "ml-8", text: "Become everyone's unpaid therapist before the sun goes down.", tag: "connection" },
      { id: "ml-9", text: "Drop the sharpest life advice right after three awful jokes.", tag: "connection" },
      { id: "ml-10", text: "Remember a random detail you mentioned once nine months ago.", tag: "connection" },
      { id: "ml-11", text: "End a whole talking stage because of one cringe voice note.", tag: "spicy" },
      { id: "ml-12", text: "Start group chat chaos and reply 'lmaooo that's crazy'.", tag: "spicy" },
      { id: "ml-13", text: "Accidentally like a 2021 photo while doing deep-dive research on an ex.", tag: "spicy" },
      { id: "ml-14", text: "Go back to a toxic situationship after swearing they were done.", tag: "spicy" },
      { id: "ml-15", text: "Leave a party without telling a single soul and text 'I got home safe' at 2 AM.", tag: "fun" },
      { id: "ml-16", text: "Demand admin rights in every WhatsApp group they join.", tag: "fun" },
      { id: "ml-17", text: "Order the most expensive plate on the menu and ask to split evenly.", tag: "fun" },
      { id: "ml-18", text: "Form gym superhero for 10kg and swear they just needed a spotter.", tag: "fun" },
      { id: "ml-19", text: "Read a 4-paragraph confession text and reply with a single sticker.", tag: "spicy" },
      { id: "ml-20", text: "Stay dead silent in the group chat for 3 weeks, then drop one nuclear joke.", tag: "fun" },
      { id: "ml-21", text: "Accidentally share a screenshot to the exact person it was about.", tag: "spicy" },
      { id: "ml-22", text: "Turn a casual Friday hangout into a full 2-day Lagos adventure.", tag: "fun" },
      { id: "ml-23", text: "Secretly rehearse an argument in the shower for 30 minutes and still lose.", tag: "fun" },
      { id: "ml-24", text: "Show up dressed like a movie premiere to a 'casual on the grass' picnic.", tag: "fun" },
      { id: "ml-25", text: "Get quietly promoted to CEO while everyone thinks they're just chilling.", tag: "connection" },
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
      "20 bold grey-area dilemmas with no easy answer. Pick a side, see the split, and defend your stance.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 15,
    instructions:
      "Lock in A or B before the timer runs out. Once revealed, voter names drop — the smaller side gets 45 seconds to defend themselves!",
    scoringRules: "Pure bragging rights, strong opinions, and loud debates.",
    requiredMaterials: "Phones only",
    prompts: [
      { id: "wyr-1", text: "If an AI tool quietly finishes 80% of your job in 2 hours:", optionA: "Tell your boss and ask for more work", optionB: "Stay quiet and enjoy your free 6 hours", tag: "fun" },
      { id: "wyr-2", text: "Your coworker gets fired unfairly and management offers you their exact role at double pay:", optionA: "Take it — bills don't wait for loyalty", optionB: "Turn it down on principle", tag: "spicy" },
      { id: "wyr-3", text: "Dating a coworker:", optionA: "Fair game if you're both adults", optionB: "Never — keep your peace and paycheck separate", tag: "spicy" },
      { id: "wyr-4", text: "Adult children supporting parents financially ('black tax'):", optionA: "Family first — always send what you can", optionB: "Build your own stability before funding anyone", tag: "connection" },
      { id: "wyr-5", text: "Exaggerating on your CV for a skill you can genuinely learn in 2 weeks:", optionA: "Smart hustle — everyone does it", optionB: "Dishonest — only list what you know cold", tag: "fun" },
      { id: "wyr-6", text: "You find ₦2M cash in an unmarked bag at an empty park:", optionA: "Keep it — zero ID, zero owner", optionB: "Turn it in — my conscience won't rest", tag: "spicy" },
      { id: "wyr-7", text: "Finding out your close friend's partner is cheating:", optionA: "Tell your friend immediately with receipts", optionB: "Warn the partner once, then stay out of it", tag: "spicy" },
      { id: "wyr-8", text: "Cutting off a toxic close family member permanently:", optionA: "Healthy boundary — protect your peace", optionB: "Too extreme — manage distance, don't cut ties", tag: "connection" },
      { id: "wyr-9", text: "Would you rather be:", optionA: "Deeply respected by everyone, loved by a few", optionB: "Deeply loved by everyone, respected by a few", tag: "connection" },
      { id: "wyr-10", text: "Going through your partner's phone:", optionA: "Zero excuses, immediate red flag", optionB: "If my spirit is restless, I'm checking", tag: "spicy" },
      { id: "wyr-11", text: "Your best friend starts a business that's honestly terrible — and asks for feedback:", optionA: "Tell them the blunt truth before they lose money", optionB: "Encourage them gently and let the market teach them", tag: "connection" },
      { id: "wyr-12", text: "Splitting the bill on a first date:", optionA: "Whoever invited pays, period", optionB: "Offer to split — grown adult energy", tag: "spicy" },
      { id: "wyr-13", text: "Lending money to a friend who's terrible at paying back:", optionA: "Say no straight up to save the friendship", optionB: "Give only what you're ready to dash them", tag: "fun" },
      { id: "wyr-14", text: "A waiter forgets to add a ₦45k item to your group's bill:", optionA: "Point it out — it could come out of their salary", optionB: "Pay what's on the receipt and walk out", tag: "spicy" },
      { id: "wyr-15", text: "Career choice for 2027:", optionA: "Double your income with the same intense grind", optionB: "Same pay with 4-day weeks & 8 weeks leave", tag: "connection" },
      { id: "wyr-16", text: "Ghosting someone after 3 genuinely good dates:", optionA: "Cowardly — send a 2-sentence text", optionB: "No reply is a reply, move on", tag: "spicy" },
      { id: "wyr-17", text: "If you could know the exact date you'll die (without changing it):", optionA: "Yes — I'd live every remaining day on purpose", optionB: "Never — that would ruin every day left", tag: "connection" },
      { id: "wyr-18", text: "Staying friends with an ex while in a serious new relationship:", optionA: "Mature and fine with clear boundaries", optionB: "Absolutely not — close that chapter", tag: "spicy" },
      { id: "wyr-19", text: "If your friend is clearly wrong during a public argument:", optionA: "Back them up in public, correct them in private", optionB: "Tell them they're wrong right there", tag: "connection" },
      { id: "wyr-20", text: "Phone risk right now:", optionA: "Last 5 voice notes played on the speaker", optionB: "Last 10 Google searches read aloud", tag: "spicy" },
    ],
  },
  {
    id: "game-who-said-it",
    slug: "who_said_it",
    name: "Who Said It?",
    category: "Mystery",
    engineType: "digital_assisted",
    vibeTag: "connection",
    description:
      "Anonymous fun facts mixed with iconic group chat lines. Spot the guilty face before the reveal.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 10,
    instructions:
      "Read the quote, scan the circle, and guess who dropped it before time runs out.",
    scoringRules: "Correct guessers earn +10 pts when the author is revealed.",
    requiredMaterials: "Phones only",
    prompts: [
      { id: "wsi-chat-1", text: "We don't call it tax fraud — it's called tax planning.", authorName: "Akorede Amuza", tag: "fun" },
      { id: "wsi-chat-2", text: "200 naira is paper, not token.", authorName: "Ayomide Aderotoye", tag: "fun" },
      { id: "wsi-chat-3", text: "I was thinking on inviting the female corper in my office.", authorName: "Akorede Amuza", tag: "spicy" },
      { id: "wsi-chat-4", text: "100,000 per each — that's an actual token.", authorName: "David Olaloyan", tag: "fun" },
      { id: "wsi-chat-5", text: "From 20th me I've closed o.", authorName: "Araoluwa", tag: "fun" },
      { id: "wsi-chat-6", text: "Nobody wants to bring power bank? Chai, Tinubu.", authorName: "Favour Ogbe", tag: "fun" },
      { id: "wsi-chat-7", text: "Kini BJ? Write your name in full sir.", authorName: "Oluwajoba Oladiti", tag: "fun" },
      { id: "wsi-chat-8", text: "I just de crash out, it's not personal.", authorName: "Abolaji Aina", tag: "fun" },
      { id: "wsi-chat-9", text: "It was even a green duvet I was planning on.", authorName: "Akorede Amuza", tag: "fun" },
      { id: "wsi-chat-10", text: "We need a full belly for many activities.", authorName: "Favour Ogbe", tag: "fun" },
    ],
  },
  {
    id: "game-impostor",
    slug: "impostor",
    name: "Impostor (Undercover)",
    category: "Social Deduction",
    engineType: "digital_assisted",
    vibeTag: "fun",
    description:
      "Most of you share one secret word — someone doesn't. Drop 1-word clues, bluff hard, and catch the fake.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 15,
    instructions:
      "Peek at your private card. Go around the circle once with 1-word clues, then vote on your phone. Caught Impostors get one last shot to guess the word!",
    scoringRules: "+10 pts to spotters; +20 pts to surviving Impostors; +5 pts for a Last-Shot guess.",
    requiredMaterials: "Phones and poker faces",
    prompts: [
      { id: "imp-1", text: "Shawarma", categoryHint: "Food", tag: "fun" },
      { id: "imp-2", text: "Situationship", categoryHint: "Dating", tag: "spicy" },
      { id: "imp-3", text: "Burna Boy", categoryHint: "Music", tag: "fun" },
      { id: "imp-4", text: "Power Bank", categoryHint: "Tech", tag: "fun" },
      { id: "imp-5", text: "Salary Alert", categoryHint: "Work", tag: "fun" },
      { id: "imp-6", text: "Owambe", categoryHint: "Events", tag: "fun" },
      { id: "imp-7", text: "Dentist", categoryHint: "Health", tag: "fun" },
      { id: "imp-8", text: "Airbnb", categoryHint: "Travel", tag: "fun" },
      { id: "imp-9", text: "Party Jollof", categoryHint: "Food", tag: "fun" },
      { id: "imp-10", text: "Gym Crush", categoryHint: "Fitness", tag: "spicy" },
      { id: "imp-11", text: "Group Chat", categoryHint: "Social", tag: "fun" },
      { id: "imp-12", text: "Netflix & Chill", categoryHint: "Vibe", tag: "spicy" },
      { id: "imp-13", text: "Monday Standup", categoryHint: "Work", tag: "fun" },
      { id: "imp-14", text: "Voice Note", categoryHint: "Messaging", tag: "fun" },
      { id: "imp-15", text: "Chicken Republic", categoryHint: "Food", tag: "fun" },
      { id: "imp-16", text: "Detty December", categoryHint: "Lagos", tag: "fun" },
      { id: "imp-17", text: "First Date", categoryHint: "Dating", tag: "spicy" },
      { id: "imp-18", text: "Traffic Warden", categoryHint: "Lagos", tag: "fun" },
      { id: "imp-19", text: "Remote Work", categoryHint: "Work", tag: "fun" },
      { id: "imp-20", text: "Spotify Wrapped", categoryHint: "Music", tag: "fun" },
      { id: "imp-21", text: "Wedding Guest", categoryHint: "Events", tag: "fun" },
      { id: "imp-22", text: "Small Chops", categoryHint: "Food", tag: "fun" },
      { id: "imp-23", text: "Midnight Suya", categoryHint: "Food", tag: "fun" },
      { id: "imp-24", text: "Bank Transfer", categoryHint: "Money", tag: "fun" },
      { id: "imp-25", text: "Power Outage", categoryHint: "Lagos", tag: "fun" },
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
      "Three stories — two real, one pure cap. Put one friend in the hot seat and try to catch the lie.",
    format: "individual",
    phoneInvolvement: "medium",
    participantCount: "Everyone takes a turn",
    durationMinutes: 10,
    instructions:
      "Speaker tells 3 stories out loud and secretly locks their lie on their phone. Everyone else guesses #1, #2, or #3!",
    scoringRules: "+10 pts for spotting the lie; +20 pts if the speaker fools most of the circle.",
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
      "Everyone plays — no narrator sits out. Hidden roles, quiet nights, tense debates, and dramatic reveals.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "6–12 players",
    durationMinutes: 20,
    instructions:
      "Peek at your role and tap Ready. At Night everyone taps silently on their phone; by Day argue face-to-face and vote someone out!",
    scoringRules: "Winning side: +20 pts (+25 if you survive). Doctor save: +10. Detective catch: +5.",
    requiredMaterials: "Phones only",
    prompts: [
      { id: "mf-1", text: "Trust nobody. Watch the room. Protect the Town — or run it.", tag: "fun" },
    ],
  },
  {
    id: "game-real-talk",
    slug: "real_talk_swap",
    name: "Circle Real Talk",
    category: "Conversations",
    engineType: "offline",
    vibeTag: "connection",
    description:
      "Pass the mic around the mat — flip a card from the deck for honest, funny, zero-cringe conversations.",
    format: "group",
    phoneInvolvement: "low",
    participantCount: "Whole circle",
    durationMinutes: 10,
    instructions:
      "Flip one card at a time from the shuffled deck. Everyone gives a quick answer — or pick 2–3 people to go deep before moving on.",
    scoringRules: "No scores — just good vibes and real gist.",
    requiredMaterials: "Just the deck & good ears",
    prompts: [
      { id: "rt-1", text: "What was the most unexpected plot twist of your 2026?", tag: "connection" },
      { id: "rt-2", text: "What's something you're quietly proud of this year that you never posted online?", tag: "connection" },
      { id: "rt-3", text: "What did people totally misjudge about you the first time they met you?", tag: "connection" },
      { id: "rt-4", text: "If money wasn't a factor for 12 months, what would you disappear to build or learn?", tag: "connection" },
      { id: "rt-5", text: "What's a habit or mindset you completely outgrew in the last 2 years?", tag: "connection" },
      { id: "rt-6", text: "What's the funniest or most chaotic thing that happened to you at work this year?", tag: "fun" },
      { id: "rt-7", text: "What's an unpopular Lagos habit or opinion you defend with your full chest?", tag: "fun" },
      { id: "rt-8", text: "What did you want to become as a kid vs. what you're actually doing now?", tag: "fun" },
      { id: "rt-9", text: "What's a completely irrational fear or pet peeve you still have?", tag: "fun" },
      { id: "rt-10", text: "Who in your life gives the best honest advice — and why do you trust them?", tag: "connection" },
      { id: "rt-11", text: "If you had to move to any other city in the world next month, where are you landing?", tag: "fun" },
      { id: "rt-12", text: "What's one small thing you bought this year that unexpectedly improved your daily life?", tag: "fun" },
      { id: "rt-13", text: "What's a skill you wish you had learned 5 years ago?", tag: "connection" },
      { id: "rt-14", text: "What's the worst financial decision you made that taught you the best lesson?", tag: "spicy" },
      { id: "rt-15", text: "In one sentence, what kind of energy are you refusing to carry into 2027?", tag: "connection" },
    ],
  },
  {
    id: "game-charades",
    slug: "charades",
    name: "Charades",
    category: "Team Action",
    engineType: "digital_assisted",
    vibeTag: "fun",
    description:
      "45-second team relay! 4 words per actor (20 per team). Only the Actor and Opposing Team Referees see the word — zero cheating, zero spoilers.",
    format: "team",
    phoneInvolvement: "low",
    participantCount: "Teams",
    durationMinutes: 15,
    instructions:
      "Each teammate acts for 45 seconds (4 words per actor, 20 words per team from separate decks). Your guessers see NO words — the Opposing Team watches as Referees and taps +10 when your squad shouts it right!",
    scoringRules: "+10 team points per guessed word (4 words per actor, 20 per team).",
    requiredMaterials: "Phones only",
    prompts: [
      { id: "ch-1", text: "Swatting a mosquito", tag: "fun" },
      { id: "ch-2", text: "Eating hot Amala", tag: "fun" },
      { id: "ch-3", text: "Gym bench press", tag: "fun" },
      { id: "ch-4", text: "Cooking Indomie", tag: "fun" },
      { id: "ch-5", text: "Burna Boy", tag: "fun" },
      { id: "ch-6", text: "Taking a selfie", tag: "fun" },
      { id: "ch-7", text: "Cutting onions", tag: "fun" },
      { id: "ch-8", text: "Dodging rain", tag: "fun" },
      { id: "ch-9", text: "Losing your phone", tag: "fun" },
      { id: "ch-10", text: "Waking up late", tag: "fun" },
      { id: "ch-11", text: "Police checkpoint", tag: "fun" },
      { id: "ch-12", text: "Barber cutting hair", tag: "fun" },
      { id: "ch-13", text: "Marriage proposal", tag: "fun" },
      { id: "ch-14", text: "Scoring a penalty", tag: "fun" },
      { id: "ch-15", text: "Singing in the shower", tag: "fun" },
      { id: "ch-16", text: "Dead phone battery", tag: "fun" },
      { id: "ch-17", text: "Running for a bus", tag: "fun" },
      { id: "ch-18", text: "Dancing Zanku", tag: "fun" },
      { id: "ch-19", text: "Brushing teeth", tag: "fun" },
      { id: "ch-20", text: "Drinking hot tea", tag: "fun" },
      { id: "ch-21", text: "Sneaking in late", tag: "fun" },
      { id: "ch-22", text: "Getting chased by a dog", tag: "fun" },
      { id: "ch-23", text: "Winning the lottery", tag: "fun" },
      { id: "ch-24", text: "Opening a tight jar", tag: "fun" },
      { id: "ch-25", text: "Riding a bull", tag: "fun" },
      { id: "ch-26", text: "Tying a gele", tag: "fun" },
      { id: "ch-27", text: "Driving in Lagos traffic", tag: "fun" },
      { id: "ch-28", text: "Pounding yam", tag: "fun" },
      { id: "ch-29", text: "Stubbing your toe", tag: "fun" },
      { id: "ch-30", text: "Blowing out candles", tag: "fun" },
      { id: "ch-31", text: "Walking a tightrope", tag: "fun" },
      { id: "ch-32", text: "Flipping pancakes", tag: "fun" },
      { id: "ch-33", text: "Parallel parking", tag: "fun" },
      { id: "ch-34", text: "Stepping on a Lego", tag: "fun" },
      { id: "ch-35", text: "Ironing a hot shirt", tag: "fun" },
      { id: "ch-36", text: "Catching a giant fish", tag: "fun" },
      { id: "ch-37", text: "Moonwalking", tag: "fun" },
      { id: "ch-38", text: "Taking a cold shower", tag: "fun" },
      { id: "ch-39", text: "Negotiating market price", tag: "fun" },
      { id: "ch-40", text: "Falling asleep in a meeting", tag: "fun" },
    ],
  },
  {
    id: "game-lagos-trivia",
    slug: "lagos_trivia",
    name: "Knowledge Rival",
    category: "Trivia",
    engineType: "digital_assisted",
    vibeTag: "fun",
    description:
      "4-minute, 30-question huddle race! Split into opposite corners, nominate 1 Team Captain, and whisper your way to the trophy.",
    format: "team",
    phoneInvolvement: "medium",
    participantCount: "Teams",
    durationMinutes: 10,
    instructions:
      "Huddle separately so the other team can't hear your answers! Nominate 1 Team Captain to tap A, B, C, or D as you race through 30 questions in 4 minutes.",
    scoringRules: "+10 pts per correct answer. +20 Speed Bonus for the first team to finish (min 10 right)!",
    requiredMaterials: "Phones only",
    prompts: [
      { id: "lt-1", text: "Which planet is known as the Red Planet?", optionA: "Venus", optionB: "Mars", optionC: "Jupiter", optionD: "Saturn", answer: "B", tag: "fun" },
      { id: "lt-2", text: "What is the largest ocean on Earth?", optionA: "Atlantic", optionB: "Indian", optionC: "Arctic", optionD: "Pacific", answer: "D", tag: "fun" },
      { id: "lt-3", text: "What year did Wizkid drop his debut album 'Superstar'?", optionA: "2009", optionB: "2010", optionC: "2011", optionD: "2012", answer: "C", tag: "fun" },
      { id: "lt-4", text: "In the Flux group chat, what did Amuza insist 'tax fraud' is actually called?", optionA: "Creative math", optionB: "Tax planning", optionC: "Fiscal vibes", optionD: "Smart accounting", answer: "B", tag: "fun" },
      { id: "lt-5", text: "What is the chemical symbol for Gold?", optionA: "Go", optionB: "Gd", optionC: "Au", optionD: "Ag", answer: "C", tag: "fun" },
      { id: "lt-6", text: "Which country won the 2022 FIFA World Cup?", optionA: "France", optionB: "Argentina", optionC: "Brazil", optionD: "Morocco", answer: "B", tag: "fun" },
      { id: "lt-7", text: "Which Burna Boy album won the 2021 Grammy for Best Global Music Album?", optionA: "African Giant", optionB: "Twice as Tall", optionC: "Love, Damini", optionD: "Outside", answer: "B", tag: "fun" },
      { id: "lt-8", text: "According to Ayomide Aderotoye, ₦200 is not a picnic token — what is it?", optionA: "Change", optionB: "Transport fare", optionC: "Paper", optionD: "Snack money", answer: "C", tag: "fun" },
      { id: "lt-9", text: "What is the capital city of Canada?", optionA: "Toronto", optionB: "Vancouver", optionC: "Ottawa", optionD: "Montreal", answer: "C", tag: "fun" },
      { id: "lt-10", text: "What does HTTP stand for?", optionA: "HyperText Transfer Protocol", optionB: "High Traffic Text Pipe", optionC: "Host Terminal Transport Port", optionD: "Hybrid Transfer Tech Path", answer: "A", tag: "fun" },
      { id: "lt-11", text: "Which mammal is capable of true sustained flight?", optionA: "Flying squirrel", optionB: "Bat", optionC: "Sugar glider", optionD: "Penguin", answer: "B", tag: "fun" },
      { id: "lt-12", text: "When Ayomide asked 'Food or snacks guys?', what was Joba's instant 1-word reply?", optionA: "Food", optionB: "Snacks", optionC: "Small chops", optionD: "Both", answer: "D", tag: "fun" },
      { id: "lt-13", text: "How many continents are there on Earth?", optionA: "5", optionB: "6", optionC: "7", optionD: "8", answer: "C", tag: "fun" },
      { id: "lt-14", text: "Which Wizkid & Tems song became the first Nigerian track in the US Billboard Hot 100 Top 10?", optionA: "Ojuelegba", optionB: "Ginger", optionC: "Essence", optionD: "Free Mind", answer: "C", tag: "fun" },
      { id: "lt-15", text: "How many minutes are in a standard football match excluding stoppage time?", optionA: "80", optionB: "90", optionC: "100", optionD: "120", answer: "B", tag: "fun" },
      { id: "lt-16", text: "What exact name did David change the WhatsApp group to before Ayomide reset it?", optionA: "Pic :Taylor swift girls", optionB: "Soft Life Squad", optionC: "Detty Dec Divas", optionD: "Ikeja Royals", answer: "A", tag: "spicy" },
      { id: "lt-17", text: "Which Lagos LGA is Ndubuisi Kanu Park located in?", optionA: "Ikeja", optionB: "Lekki", optionC: "Surulere", optionD: "Yaba", answer: "A", tag: "fun" },
      { id: "lt-18", text: "Which element do humans breathe in that is essential to survive?", optionA: "Hydrogen", optionB: "Nitrogen", optionC: "Oxygen", optionD: "Helium", answer: "C", tag: "fun" },
      { id: "lt-19", text: "Who is the Nigerian artist behind 'Lonely At The Top'?", optionA: "Rema", optionB: "Asake", optionC: "Seyi Vibez", optionD: "Omah Lay", answer: "B", tag: "fun" },
      { id: "lt-20", text: "When Ayomide warned against 'funny Gucci bedsheets', what did Amuza say he was bringing?", optionA: "White linen", optionB: "Green duvet", optionC: "Ankara throw", optionD: "Blue mat", answer: "B", tag: "fun" },
      { id: "lt-21", text: "What is the hardest naturally occurring mineral on Earth?", optionA: "Quartz", optionB: "Ruby", optionC: "Diamond", optionD: "Topaz", answer: "C", tag: "fun" },
      { id: "lt-22", text: "Which country is home to the Great Pyramid of Giza?", optionA: "Morocco", optionB: "Egypt", optionC: "Jordan", optionD: "Ethiopia", answer: "B", tag: "fun" },
      { id: "lt-23", text: "How many players from one team are on the court in a basketball game?", optionA: "4", optionB: "5", optionC: "6", optionD: "7", answer: "B", tag: "fun" },
      { id: "lt-24", text: "Which weight did David expose Abolaji fighting for his life on at the gym?", optionA: "10kg", optionB: "25kg", optionC: "40kg", optionD: "50kg", answer: "A", tag: "fun" },
      { id: "lt-25", text: "Which African country has won the most AFCON titles?", optionA: "Nigeria", optionB: "Cameroon", optionC: "Egypt", optionD: "Ghana", answer: "C", tag: "fun" },
      { id: "lt-26", text: "What is the only food that naturally never spoils — even after thousands of years?", optionA: "Rice", optionB: "Honey", optionC: "Salt pork", optionD: "Olive oil", answer: "B", tag: "fun" },
      { id: "lt-27", text: "How many bones does a shark have in its entire body?", optionA: "0", optionB: "42", optionC: "108", optionD: "206", answer: "A", tag: "fun" },
      { id: "lt-28", text: "If you pass the person in 2nd place in a race, what place are you in?", optionA: "1st", optionB: "2nd", optionC: "3rd", optionD: "Last", answer: "B", tag: "fun" },
      { id: "lt-29", text: "Which animal has three hearts and blue blood?", optionA: "Squid", optionB: "Jellyfish", optionC: "Octopus", optionD: "Whale", answer: "C", tag: "fun" },
      { id: "lt-30", text: "Which month of the year has 28 days?", optionA: "February only", optionB: "Every month", optionC: "April & June", optionD: "December", answer: "B", tag: "fun" },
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
      "Bonus game! Listen to a random preview from the crew's playlist and guess who sneaked it in.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 10,
    instructions:
      "Hit play on the preview card, watch who's mouthing every word, and guess the DJ before the reveal.",
    scoringRules: "Correct guessers earn +10 pts when the submitter is revealed.",
    requiredMaterials: "Approved playlist + speaker + phones",
    prompts: [
      { id: "wdt-fallback-1", text: "Tracks load straight from the crew's approved Spotify submissions.", tag: "fun" },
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

export const CURATED_NICKNAMES: string[] = [
  "Ikeja Royalty",
  "Soft Life CEO",
  "Jollof Sommelier",
  "Mainland Icon",
  "Detty Dec Legend",
  "Vibe Director",
  "Picnic Diplomat",
  "Grass Runway",
  "Steeze Captain",
  "No Stress General",
  "Small Chops Minister",
  "Golden Hour MVP",
  "Plot Twist",
  "Certified Cruise",
];

export const CURATED_SECRET_MISSIONS: string[] = [
  "Get someone to say 'God abeg' out loud before the 2nd game ends without prompting them directly.",
  "Casually convince someone to switch seats with you without explaining why.",
  "Start a 30-second debate about Item 7 vs. Chicken Republic out of nowhere.",
  "Compliment 3 different people's outfits using the exact word 'immaculate'.",
  "Get someone to voluntarily hand you their phone for at least 5 seconds.",
  "Sneak the phrase 'in this economy' into 3 completely separate conversations.",
  "Give someone a dramatic, completely deadpan movie-trailer handshake and walk away.",
  "Get 2 people who aren't talking to laugh at the same terrible joke you tell.",
  "Take a candid 'paparazzi' photo of someone laughing without them posing (show them later!).",
  "Convince someone to trade a snack or drink with you like it's a high-stakes business deal.",
  "Use a brand-new made-up nickname for one person at least 3 times until someone repeats it.",
  "Get someone to agree to a completely harmless dare (like doing a 5-second slow-motion walk).",
  "Ask 2 different people what their 'toxic trait' is and keep a straight face while nodding seriously.",
  "Lead a random 3-second toast to literally anything silly (like working power banks or Ikeja shade).",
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
  if (game.slug === "charades" && game.prompts.length < 40) {
    return true;
  }
  if (
    game.slug === "lagos_trivia" &&
    (game.prompts.length < 30 || game.name !== "Knowledge Rival")
  ) {
    return true;
  }
  const markers = LEGACY_GAME_MARKERS[game.slug];
  if (!markers) return false;
  const blob = `${game.name}\n${game.prompts.map((p) => p.text).join("\n")}`;
  return markers.some((marker) => blob.includes(marker));
}
