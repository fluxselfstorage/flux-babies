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
      "The star game. 25 rapid-fire anonymous votes covering every personality in the crew — quiet observers, latecomers, romantics, and chaos agents.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 30,
    instructions:
      "Tap who owns the title before the timer runs out. Auto-Pilot reveals the winner and vote breakdown automatically.",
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
      "No fence-sitting. Sharp, dicey adult Lagos dilemmas where voter names drop on reveal — and the minority gets 45 seconds to defend themselves.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 20,
    instructions:
      "Lock in A or B before the timer ends. On reveal, names drop under each side — the minority (or both sides on a 50/50 deadlock) gets 45 seconds to defend their stance!",
    scoringRules: "Pure bragging rights, exposed opinions, and loud debates.",
    requiredMaterials: "Phones only",
    prompts: [
      { id: "wyr-1", text: "Dating a coworker:", optionA: "Fair game if you're both adults", optionB: "Never — keep your peace and paycheck separate", tag: "spicy" },
      { id: "wyr-2", text: "Going through your partner's phone:", optionA: "Zero excuses, immediate red flag", optionB: "If my spirit is restless, I'm checking", tag: "spicy" },
      { id: "wyr-3", text: "Ghosting after 3 genuinely good dates:", optionA: "Cowardly — send a 2-sentence text", optionB: "No reply is a reply, move on", tag: "spicy" },
      { id: "wyr-4", text: "Someone replies 'I forgot' after 4 full days:", optionA: "Real adult life — I do it too", optionB: "You saw it and chose peace over me", tag: "fun" },
      { id: "wyr-5", text: "Finding out your close friend's partner is cheating:", optionA: "Tell them immediately with receipts", optionB: "Warn the partner once, then stay out", tag: "spicy" },
      { id: "wyr-6", text: "Splitting the bill on a first date:", optionA: "Whoever invited pays, period", optionB: "Offer to split — adult energy", tag: "spicy" },
      { id: "wyr-7", text: "Career choice for 2027:", optionA: "Double your income with the same grind", optionB: "Same pay with 4-day weeks & 8 weeks leave", tag: "connection" },
      { id: "wyr-8", text: "Phone risk right now:", optionA: "Last 5 voice notes played on the speaker", optionB: "Last 10 Google searches read aloud", tag: "spicy" },
      { id: "wyr-9", text: "Being friends with an ex while in a new relationship:", optionA: "Mature and fine if boundaries are clear", optionB: "Absolutely not — close that chapter", tag: "spicy" },
      { id: "wyr-10", text: "Group chat curse:", optionA: "Read receipts permanently forced ON everywhere", optionB: "Every 'I'm outside' text sends your live GPS pin", tag: "fun" },
      { id: "wyr-11", text: "Love vs. money reality check:", optionA: "Broke but deeply in love for 3 years", optionB: "Single with ₦150M liquid and zero drama", tag: "spicy" },
      { id: "wyr-12", text: "December survival cheat code:", optionA: "Zero Lagos traffic for an entire year", optionB: "Zero fuel, Uber, or Bolt costs for 2 years", tag: "fun" },
      { id: "wyr-13", text: "Posting your relationship online:", optionA: "Hard launch — show the world", optionB: "Soft launch until the ring lands", tag: "spicy" },
      { id: "wyr-14", text: "Honest feedback from friends:", optionA: "Tell me the brutal truth immediately", optionB: "Deliver it softly when I'm ready", tag: "connection" },
      { id: "wyr-15", text: "Lagos rent dilemma:", optionA: "Live on the Island with 30-min commute and high rent", optionB: "Save half your salary on the Mainland forever", tag: "fun" },
      { id: "wyr-16", text: "If someone lies about a small thing to avoid an argument:", optionA: "Forgivable white lie — keep the peace", optionB: "A lie is a lie — now I trust nothing", tag: "spicy" },
    ],
  },
  {
    id: "game-who-said-it",
    slug: "who_said_it",
    name: "Who Said It?",
    category: "RSVP & Chat Mystery",
    engineType: "digital_assisted",
    vibeTag: "connection",
    description:
      "Mixes private RSVP secret fun facts with iconic quotes straight from the Flux WhatsApp group chat. Guess who said it before the reveal!",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 15,
    instructions:
      "Read the quote, scan the circle for guilty faces, and lock in the author. Could be from RSVP — or straight from the group chat!",
    scoringRules: "Correct guessers earn +10 points when Auto-Pilot exposes the author.",
    requiredMaterials: "RSVP fun facts + Flux chat lore + phones",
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
      "Everyone sees the same secret word except 2 Impostors (who only get a 1-word category hint). Give 1-word clues, vote them out, and survive the Last-Shot guess!",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 20,
    instructions:
      "Hold your private card to peek. Go around the circle once with 1-word clues, then vote on your phone (Impostors vote too!). If caught, the Impostor shouts one last word guess — Civilians confirm if they nailed it.",
    scoringRules: "+10 pts for spotting an Impostor; +20 pts for surviving Impostors; +5 pts for a Last-Shot word guess.",
    requiredMaterials: "Phones for secret card & voting, sharp poker faces",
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
      "One person takes the Hot Seat and tells 3 stories — two real, one pure cap. The speaker secretly locks their lie on their phone while everyone else votes.",
    format: "individual",
    phoneInvolvement: "medium",
    participantCount: "All guests (1 spotlight at a time)",
    durationMinutes: 15,
    instructions:
      "Hot Seat speaker: read your 3 statements out loud, then secretly tap which one is your LIE (#1, #2, or #3). Everyone else interrogates and votes — Auto-Pilot reveals and scores automatically!",
    scoringRules: "Correct guessers earn +10 pts; fooling the majority earns the speaker +20 pts.",
    requiredMaterials: "Phones only — zero host needed",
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
      "100% App-Moderated Zero-Host Mafia! Everyone plays — no narrator needed. Secret Night actions, Doctor saves, Detective clues, and live Day Votes.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "6–12 checked-in guests",
    durationMinutes: 25,
    instructions:
      "Peek at your role (Mafia see their partner!). On Night phase, everyone taps silently on their phone — even Villagers get a decoy suspect button so nobody gets exposed. Day phase reveals what happened, argue offline, then vote someone out!",
    scoringRules: "Winning side: +20 pts (+25 pts if you survive!). Doctor save: +10 pts. Detective Mafia catch: +5 pts.",
    requiredMaterials: "Phones only — app moderates everything",
    prompts: [
      { id: "mf-1", text: "Trust nobody. Watch the room. Protect the Town — or run it.", tag: "fun" },
    ],
  },
  {
    id: "game-real-talk",
    slug: "real_talk_swap",
    name: "Real Talk Pair Swap",
    category: "Cruise Deck",
    engineType: "offline",
    vibeTag: "connection",
    description:
      "Mixed M/F pairs & trios with a swipeable 12-card Cruise-style deck — honest dating perspectives, Lagos adulting, and real conversation.",
    format: "group",
    phoneInvolvement: "low",
    participantCount: "Mixed pairs & trios (via People tab)",
    durationMinutes: 15,
    instructions:
      "Check your pair/trio in the People tab, take a 5–10 minute walk around the park, and swipe through the Cruise-style deck together.",
    scoringRules: "No scores — just genuine, zero-cringe conversation.",
    requiredMaterials: "Mixed Pairing reveal + swipeable card deck",
    prompts: [
      { id: "rt-1", text: "What did you honestly think about me the first week we met vs. right now?", tag: "connection" },
      { id: "rt-2", text: "What's a green flag in dating that people in Lagos seriously underrate?", tag: "spicy" },
      { id: "rt-3", text: "What's the biggest lesson your last relationship or talking stage taught you?", tag: "spicy" },
      { id: "rt-4", text: "Describe a version of yourself you completely outgrew in the last 2 years.", tag: "connection" },
      { id: "rt-5", text: "What's something you're quietly proud of in 2026 that you never posted online?", tag: "connection" },
      { id: "rt-6", text: "What's your non-negotiable dealbreaker that would instantly end a first date?", tag: "spicy" },
      { id: "rt-7", text: "What do people assume about you before they actually get to know you?", tag: "connection" },
      { id: "rt-8", text: "How do you actually know when someone genuinely likes you — not just passing time?", tag: "spicy" },
      { id: "rt-9", text: "What's a boundary you used to feel guilty about setting that now protects your peace?", tag: "connection" },
      { id: "rt-10", text: "If money wasn't a factor for 12 months, what would you quietly disappear to build or learn?", tag: "connection" },
      { id: "rt-11", text: "In friendship or love, are you quicker to confront an issue or pull back quietly?", tag: "connection" },
      { id: "rt-12", text: "What was the most unexpected plot twist of your 2026?", tag: "connection" },
    ],
  },
  {
    id: "game-charades",
    slug: "charades",
    name: "Charades (Lagos Edition)",
    category: "Team Action",
    engineType: "digital_assisted",
    vibeTag: "fun",
    description:
      "Zero-Host team acting! The Actor sees the prompt ONLY on their phone while the opposing team holds the 'They Got It! (+10 pts)' button — zero cheating.",
    format: "team",
    phoneInvolvement: "low",
    participantCount: "Your 2 permanent teams",
    durationMinutes: 20,
    instructions:
      "On your team's turn, one player taps 'Step Up as Actor' to reveal the secret prompt and 60s timer. Only the OPPOSING team can tap 'They Got It! (+10 pts)' once guessed!",
    scoringRules: "+10 team points per guessed prompt within 60 seconds.",
    requiredMaterials: "Phones only — zero host needed",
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
      { id: "ch-11", text: "Doing 10kg bench press with zero spotter and fighting for your life", tag: "fun" },
      { id: "ch-12", text: "Squeezing inside a camera bag to go kidnap Damson Idris", tag: "fun" },
      { id: "ch-13", text: "Waving at someone who was actually waving at the person behind you", tag: "fun" },
      { id: "ch-14", text: "Trying to quietly eat shawarma in a silent office", tag: "fun" },
      { id: "ch-15", text: "Acting rich at a Lekki restaurant until the bill arrives", tag: "spicy" },
      { id: "ch-16", text: "Receiving a 'We need to talk' text while at work", tag: "spicy" },
    ],
  },
  {
    id: "game-lagos-trivia",
    slug: "lagos_trivia",
    name: "General Knowledge & Flux Lore Trivia",
    category: "Trivia",
    engineType: "digital_assisted",
    vibeTag: "fun",
    description:
      "25 fast A/B/C/D showdown questions mixing General Knowledge, Nigerian Pop Culture, and iconic Flux WhatsApp group chat lore — permanent 2 teams!",
    format: "team",
    phoneInvolvement: "medium",
    participantCount: "Your 2 permanent teams",
    durationMinutes: 20,
    instructions:
      "First teammate to tap A, B, C, or D locks in your team's answer within 25 seconds. Auto-Pilot reveals the right answer and adds +10 pts to the Team Scoreboard!",
    scoringRules: "+10 team points per correct answer.",
    requiredMaterials: "Phones only — zero host needed",
    prompts: [
      { id: "lt-1", text: "In the Flux group chat, what did Amuza insist 'tax fraud' is actually called?", optionA: "Creative math", optionB: "Tax planning", optionC: "Fiscal vibes", optionD: "Smart accounting", answer: "B", tag: "fun" },
      { id: "lt-2", text: "According to Ayomide Aderotoye, ₦200 is not a picnic token — what is it?", optionA: "Change", optionB: "Transport fare", optionC: "Paper", optionD: "Snack money", answer: "C", tag: "fun" },
      { id: "lt-3", text: "When Ayomide asked 'Food or snacks guys?', what was Joba's instant 1-word reply?", optionA: "Food", optionB: "Snacks", optionC: "Small chops", optionD: "Both", answer: "D", tag: "fun" },
      { id: "lt-4", text: "Which 2024/2026 film premiere did David cry everyone else was attending?", optionA: "Black Panther", optionB: "Children of Blood and Bone", optionC: "Dune 3", optionD: "Wicked", answer: "B", tag: "fun" },
      { id: "lt-5", text: "What exact name did David change the WhatsApp group to before Ayomide reset it?", optionA: "Pic :Taylor swift girls", optionB: "Soft Life Squad", optionC: "Detty Dec Divas", optionD: "Ikeja Royals", answer: "A", tag: "spicy" },
      { id: "lt-6", text: "When Ayomide warned 'not those funny Gucci bedsheets', what did Amuza say he was bringing?", optionA: "White linen", optionB: "Green duvet", optionC: "Ankara throw", optionD: "Blue mat", answer: "B", tag: "fun" },
      { id: "lt-7", text: "Ayomide joked about squeezing into David's camera bag to kidnap which celebrity?", optionA: "Michael B. Jordan", optionB: "Burna Boy", optionC: "Damson Idris", optionD: "Idris Elba", answer: "C", tag: "fun" },
      { id: "lt-8", text: "According to Ayomide's food math, how much is Chicken Republic compared to Item 7's ₦4k plate?", optionA: "₦4k for 2", optionB: "₦6k for 1", optionC: "₦2.5k for 2", optionD: "₦5k for 3", answer: "A", tag: "fun" },
      { id: "lt-9", text: "Which planet is known as the Red Planet?", optionA: "Venus", optionB: "Mars", optionC: "Jupiter", optionD: "Saturn", answer: "B", tag: "fun" },
      { id: "lt-10", text: "What is the largest ocean on Earth?", optionA: "Atlantic", optionB: "Indian", optionC: "Arctic", optionD: "Pacific", answer: "D", tag: "fun" },
      { id: "lt-11", text: "What is the chemical symbol for Gold?", optionA: "Go", optionB: "Gd", optionC: "Au", optionD: "Ag", answer: "C", tag: "fun" },
      { id: "lt-12", text: "How many continents are there on Earth?", optionA: "5", optionB: "6", optionC: "7", optionD: "8", answer: "C", tag: "fun" },
      { id: "lt-13", text: "Which country won the 2022 FIFA World Cup?", optionA: "France", optionB: "Argentina", optionC: "Brazil", optionD: "Morocco", answer: "B", tag: "fun" },
      { id: "lt-14", text: "What does HTTP stand for?", optionA: "HyperText Transfer Protocol", optionB: "High Traffic Text Pipe", optionC: "Host Terminal Transport Port", optionD: "Hybrid Transfer Tech Path", answer: "A", tag: "fun" },
      { id: "lt-15", text: "Which mammal is capable of true sustained flight?", optionA: "Flying squirrel", optionB: "Bat", optionC: "Sugar glider", optionD: "Penguin", answer: "B", tag: "fun" },
      { id: "lt-16", text: "What is the capital of Canada?", optionA: "Toronto", optionB: "Vancouver", optionC: "Ottawa", optionD: "Montreal", answer: "C", tag: "fun" },
      { id: "lt-17", text: "How many minutes are in a standard football (soccer) match excluding stoppage time?", optionA: "80", optionB: "90", optionC: "100", optionD: "120", answer: "B", tag: "fun" },
      { id: "lt-18", text: "What year did Wizkid drop his debut album 'Superstar'?", optionA: "2009", optionB: "2010", optionC: "2011", optionD: "2012", answer: "C", tag: "fun" },
      { id: "lt-19", text: "Which Burna Boy album won the 2021 Grammy for Best Global Music Album?", optionA: "African Giant", optionB: "Twice as Tall", optionC: "Love, Damini", optionD: "Outside", answer: "B", tag: "fun" },
      { id: "lt-20", text: "Which Wizkid & Tems song became the first Nigerian track in the US Billboard Hot 100 Top 10?", optionA: "Ojuelegba", optionB: "Ginger", optionC: "Essence", optionD: "Free Mind", answer: "C", tag: "fun" },
      { id: "lt-21", text: "Which Lagos LGA is Ndubuisi Kanu Park located in?", optionA: "Ikeja", optionB: "Lekki", optionC: "Surulere", optionD: "Yaba", answer: "A", tag: "fun" },
      { id: "lt-22", text: "Complete the classic Lagos danfo warning: 'Enter with your ___!'", optionA: "Phone", optionB: "Change", optionC: "Mask", optionD: "Ticket", answer: "B", tag: "fun" },
      { id: "lt-23", text: "Who is the Nigerian artist behind 'Lonely At The Top'?", optionA: "Rema", optionB: "Asake", optionC: "Seyi Vibez", optionD: "Omah Lay", answer: "B", tag: "fun" },
      { id: "lt-24", text: "What iconic Lagos bridge connects Lagos Island directly to the Mainland near Oworonshoki?", optionA: "Carter Bridge", optionB: "Eko Bridge", optionC: "Third Mainland Bridge", optionD: "Lekki-Ikoyi Link", answer: "C", tag: "fun" },
      { id: "lt-25", text: "Which weight did David expose Abolaji fighting for his life on at the gym?", optionA: "10kg", optionB: "25kg", optionC: "40kg", optionD: "50kg", answer: "A", tag: "fun" },
    ],
  },
  {
    id: "game-who-dropped-track",
    slug: "who_dropped_track",
    name: "Who Dropped This Track?",
    category: "Music Mystery · Bonus",
    engineType: "digital_assisted",
    vibeTag: "fun",
    description:
      "Optional bonus game! Plays a random preview from the crew's 8 secret Spotify picks — guess who sneaked that song onto the playlist.",
    format: "group",
    phoneInvolvement: "medium",
    participantCount: "All checked-in guests",
    durationMinutes: 15,
    instructions:
      "Hit play on the preview card (or listen on the Bluetooth speaker), clock who is mouthing every word, and lock in your vote before Auto-Pilot reveals the DJ.",
    scoringRules: "Correct guessers earn +10 points when the submitter is exposed.",
    requiredMaterials: "Approved playlist + Bluetooth speaker + phones",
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
  const markers = LEGACY_GAME_MARKERS[game.slug];
  if (!markers) return false;
  const blob = `${game.name}\n${game.prompts.map((p) => p.text).join("\n")}`;
  return markers.some((marker) => blob.includes(marker));
}
