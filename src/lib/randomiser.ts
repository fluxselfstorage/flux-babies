import type {
  GamePrompt,
  GuestRecord,
  MafiaRole,
  PairingMemberRecord,
  PoolItem,
  SongSubmissionRecord,
} from "./types";

export const DEFAULT_TEAM_NAMES = [
  "Team Agbado",
  "Team Palm Wine",
  "Team Soft Life",
  "Team Ikeja Heat",
];

export const DEFAULT_TEAM_COLORS = [
  "#143B2B",
  "#2B593F",
  "#1F4E5F",
  "#5A3E28",
];

export function normalizeGuestName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ");
}

export function normalizeSongKey(artist: string, title: string): string {
  const clean = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, " ");
  return `${clean(artist)}::${clean(title)}`;
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface BalancedTeamAssignment {
  teamIndex: number;
  teamName: string;
  color: string;
  members: Array<{
    guestId: string;
    isLocked: boolean;
  }>;
}

/**
 * Generates balanced teams strictly from checked-in guests.
 * Preserves locked assignments (for guests still checked in) and distributes
 * remaining guests so team sizes differ by at most 1.
 */
export function generateBalancedTeams(
  guests: GuestRecord[],
  teamCount: number,
  lockedMap: Map<string, number>, // guestId -> teamIndex (0..teamCount-1)
  teamNames: string[] = DEFAULT_TEAM_NAMES,
  teamColors: string[] = DEFAULT_TEAM_COLORS
): BalancedTeamAssignment[] {
  const count = Math.max(2, Math.min(4, teamCount));
  const eligible = guests.filter((g) => Boolean(g.checkedInAt));

  const teams: BalancedTeamAssignment[] = Array.from(
    { length: count },
    (_, idx) => ({
      teamIndex: idx,
      teamName: teamNames[idx] || DEFAULT_TEAM_NAMES[idx] || `Team ${idx + 1}`,
      color:
        teamColors[idx] || DEFAULT_TEAM_COLORS[idx] || "#143B2B",
      members: [],
    })
  );

  if (eligible.length === 0) return teams;

  const eligibleIds = new Set(eligible.map((g) => g.id));
  const assignedIds = new Set<string>();

  // Place locked guests first
  for (const [guestId, teamIdx] of lockedMap.entries()) {
    if (!eligibleIds.has(guestId)) continue;
    const clampedIdx = Math.max(0, Math.min(count - 1, teamIdx));
    teams[clampedIdx].members.push({ guestId, isLocked: true });
    assignedIds.add(guestId);
  }

  // Distribute unlocked guests into the smallest team each time (with shuffled order)
  const unlocked = shuffleArray(
    eligible.filter((g) => !assignedIds.has(g.id))
  );

  for (const guest of unlocked) {
    let minSize = Infinity;
    let candidateIndexes: number[] = [];
    teams.forEach((team, idx) => {
      if (team.members.length < minSize) {
        minSize = team.members.length;
        candidateIndexes = [idx];
      } else if (team.members.length === minSize) {
        candidateIndexes.push(idx);
      }
    });
    const chosenIdx =
      candidateIndexes[Math.floor(Math.random() * candidateIndexes.length)];
    teams[chosenIdx].members.push({ guestId: guest.id, isLocked: false });
  }

  return teams;
}

export interface GeneratedPairingGroup {
  groupIndex: number;
  guestIds: string[];
}

function buildPastPairSet(pastMembers: PairingMemberRecord[]): Set<string> {
  const byRoundAndGroup = new Map<string, string[]>();
  for (const m of pastMembers) {
    const key = `${m.roundId}:${m.groupIndex}`;
    const list = byRoundAndGroup.get(key) ?? [];
    list.push(m.guestId);
    byRoundAndGroup.set(key, list);
  }
  const pairs = new Set<string>();
  for (const group of byRoundAndGroup.values()) {
    for (let i = 0; i < group.length; i += 1) {
      for (let j = i + 1; j < group.length; j += 1) {
        const [a, b] = [group[i], group[j]].sort();
        pairs.add(`${a}|${b}`);
      }
    }
  }
  return pairs;
}

function scoreGroupsAgainstHistory(
  groups: string[][],
  pastPairs: Set<string>
): number {
  let repeats = 0;
  for (const group of groups) {
    for (let i = 0; i < group.length; i += 1) {
      for (let j = i + 1; j < group.length; j += 1) {
        const [a, b] = [group[i], group[j]].sort();
        if (pastPairs.has(`${a}|${b}`)) repeats += 1;
      }
    }
  }
  return repeats;
}

const FEMALE_FIRST_NAMES = new Set(["araoluwa", "favour", "oluwajoba"]);

function isFemaleCohortGuest(guest: GuestRecord): boolean {
  const norm = normalizeGuestName(guest.displayName);
  if (norm === "ayomide aderotoye") return true;
  const first = norm.split(" ")[0] ?? "";
  return FEMALE_FIRST_NAMES.has(first);
}

/**
 * Generates random pairs or small groups from checked-in guests,
 * running randomized trials to minimize repeated pairings from past rounds.
 * When groupSize === 2 for a mixed cohort where female guests are fewer than
 * male guests, builds balanced mixed pairs/trios (e.g. 4F + 6M -> 2 pairs + 2 trios).
 */
export function generateSmartPairings(
  guests: GuestRecord[],
  groupSize: number,
  pastMembers: PairingMemberRecord[]
): { groups: GeneratedPairingGroup[]; repeatCount: number } {
  const size = Math.max(2, Math.min(6, groupSize));
  const eligible = guests.filter((g) => Boolean(g.checkedInAt));
  if (eligible.length === 0) {
    return { groups: [], repeatCount: 0 };
  }
  if (eligible.length <= size) {
    return {
      groups: [{ groupIndex: 0, guestIds: eligible.map((g) => g.id) }],
      repeatCount: scoreGroupsAgainstHistory(
        [eligible.map((g) => g.id)],
        buildPastPairSet(pastMembers)
      ),
    };
  }

  const pastPairs = buildPastPairSet(pastMembers);
  let bestGroups: string[][] = [];
  let bestScore = Infinity;

  const females = eligible.filter(isFemaleCohortGuest);
  const males = eligible.filter((g) => !isFemaleCohortGuest(g));
  const useMixedGroups =
    size === 2 &&
    females.length >= 2 &&
    males.length >= 2 &&
    females.length < males.length;

  const trials = 160;
  for (let t = 0; t < trials; t += 1) {
    let groups: string[][] = [];
    if (useMixedGroups) {
      const shuffledF = shuffleArray(females.map((g) => g.id));
      const shuffledM = shuffleArray(males.map((g) => g.id));
      groups = shuffledF.map((fId, idx) => [fId, shuffledM[idx]]);
      for (let i = shuffledF.length; i < shuffledM.length; i += 1) {
        groups[i % groups.length].push(shuffledM[i]);
      }
    } else {
      const shuffled = shuffleArray(eligible.map((g) => g.id));
      for (let i = 0; i < shuffled.length; i += size) {
        groups.push(shuffled.slice(i, i + size));
      }
      // Avoid a lone 1-person remainder by folding into previous group
      if (groups.length > 1 && groups[groups.length - 1].length === 1) {
        const lone = groups.pop()!;
        groups[groups.length - 1].push(lone[0]);
      }
    }
    const repeats = scoreGroupsAgainstHistory(groups, pastPairs);
    if (repeats < bestScore) {
      bestScore = repeats;
      bestGroups = groups;
      if (bestScore === 0) break;
    }
  }

  return {
    groups: bestGroups.map((guestIds, idx) => ({
      groupIndex: idx,
      guestIds,
    })),
    repeatCount: bestScore === Infinity ? 0 : bestScore,
  };
}

/**
 * Assigns unique pool strings (missions or nicknames) as drafts,
 * preserving locked guests and existing drafts unless forceReroll is true.
 */
export function assignUniquePoolDrafts(
  guests: GuestRecord[],
  pool: PoolItem[],
  field: "secretMissionDraft" | "nicknameDraft",
  forceReroll: boolean
): Map<string, string> {
  const activeTexts = pool.filter((p) => p.isActive).map((p) => p.text);
  const result = new Map<string, string>();
  const usedTexts = new Set<string>();

  for (const g of guests) {
    const existing = g[field];
    if (g.missionLocked || (!forceReroll && existing)) {
      if (existing) {
        result.set(g.id, existing);
        usedTexts.add(existing);
      }
    }
  }

  const available = shuffleArray(
    activeTexts.filter((text) => !usedTexts.has(text))
  );
  const fallbackPool = shuffleArray([...activeTexts]);

  for (const g of guests) {
    if (result.has(g.id)) continue;
    const next = available.shift() ?? fallbackPool.shift() ?? "";
    if (next) {
      result.set(g.id, next);
      usedTexts.add(next);
    }
  }

  return result;
}

/**
 * Finds the team ID with the fewest current members (breaking ties by sortOrder)
 * so a latecomer can be dropped straight in without rerolling anyone else.
 */
export function findSmallestTeamId(
  teams: Array<{ id: string; sortOrder: number }>,
  members: Array<{ teamId: string }>
): string | null {
  if (teams.length === 0) return null;
  const counts = new Map<string, number>();
  for (const t of teams) counts.set(t.id, 0);
  for (const m of members) {
    if (counts.has(m.teamId)) {
      counts.set(m.teamId, (counts.get(m.teamId) ?? 0) + 1);
    }
  }

  const sorted = [...teams].sort((a, b) => {
    const diff = (counts.get(a.id) ?? 0) - (counts.get(b.id) ?? 0);
    return diff !== 0 ? diff : a.sortOrder - b.sortOrder;
  });
  return sorted[0]?.id ?? null;
}

/**
 * Privately assigns Mafia / Werewolf roles across checked-in guests.
 * Scales Mafia count cleanly with group size (1 Mafia for <6, 2 Mafia for 6-10, 3 for 11+).
 */
export function dealMafiaRoles(
  guests: GuestRecord[]
): Record<string, MafiaRole> {
  const checkedIn = guests.filter((g) => Boolean(g.checkedInAt));
  const pool = checkedIn.length > 0 ? checkedIn : guests;
  const shuffled = shuffleArray(pool);
  const roles: Record<string, MafiaRole> = {};
  if (shuffled.length === 0) return roles;

  const mafiaCount = shuffled.length >= 11 ? 3 : shuffled.length >= 6 ? 2 : 1;
  shuffled.forEach((guest, idx) => {
    if (idx < mafiaCount) {
      roles[guest.id] = "Mafia";
    } else if (idx === mafiaCount && shuffled.length >= 4) {
      roles[guest.id] = "Doctor";
    } else if (idx === mafiaCount + 1 && shuffled.length >= 5) {
      roles[guest.id] = "Detective";
    } else {
      roles[guest.id] = "Villager";
    }
  });
  return roles;
}

/**
 * Privately selects 1–2 random Impostors from checked-in guests
 * (1 Impostor for <7 players, 2 Impostors for 7+ players).
 */
export function dealImpostors(guests: GuestRecord[]): string[] {
  const checkedIn = guests.filter((g) => Boolean(g.checkedInAt));
  const pool = checkedIn.length > 0 ? checkedIn : guests;
  const shuffled = shuffleArray(pool);
  if (shuffled.length === 0) return [];
  const impostorCount = shuffled.length >= 7 ? 2 : 1;
  return shuffled.slice(0, impostorCount).map((g) => g.id);
}

/**
 * Computes auto-awarded points for an Impostor round:
 * - Non-impostors who voted for an impostor earn +10 pts ("Impostor spotted")
 * - Surviving impostors (when at least 1 vote was cast and they did not hold/tie
 *   the highest vote count) earn +20 pts ("Impostor survived").
 */
export function computeImpostorRoundAwards(
  impostorIds: string[],
  responses: Record<string, string>
): Array<{ guestId: string; points: number; note: string }> {
  if (impostorIds.length === 0) return [];
  const entries = Object.entries(responses);
  if (entries.length === 0) return [];

  const impostorSet = new Set(impostorIds);
  const awards: Array<{ guestId: string; points: number; note: string }> = [];
  const voteCounts = new Map<string, number>();

  for (const [voterId, votedGuestId] of entries) {
    voteCounts.set(votedGuestId, (voteCounts.get(votedGuestId) ?? 0) + 1);
    if (!impostorSet.has(voterId) && impostorSet.has(votedGuestId)) {
      awards.push({
        guestId: voterId,
        points: 10,
        note: "Impostor spotted",
      });
    }
  }

  let maxVotes = 0;
  for (const count of voteCounts.values()) {
    if (count > maxVotes) maxVotes = count;
  }

  for (const impId of impostorIds) {
    const votesOnImp = voteCounts.get(impId) ?? 0;
    if (maxVotes === 0 || votesOnImp < maxVotes) {
      awards.push({
        guestId: impId,
        points: 20,
        note: "Impostor survived",
      });
    }
  }

  return awards;
}

const AUTHOR_ALIASES: Record<string, string> = {
  amuza: "akorede",
  febi: "favour",
  joba: "oluwajoba",
  bolaji: "abolaji",
  ara: "araoluwa",
};

function matchGuestByAuthorName(
  guests: GuestRecord[],
  authorName: string
): GuestRecord | undefined {
  const norm = normalizeGuestName(authorName);
  if (!norm) return undefined;
  const exact = guests.find((g) => normalizeGuestName(g.displayName) === norm);
  if (exact) return exact;

  const rawTokens = norm.split(" ").filter(Boolean);
  const mappedTokens = rawTokens.map((t) => AUTHOR_ALIASES[t] ?? t);
  const mappedFull = mappedTokens.join(" ");

  const aliasExact = guests.find(
    (g) => normalizeGuestName(g.displayName) === mappedFull
  );
  if (aliasExact) return aliasExact;

  // Match if all author tokens appear in guest display name (handles "Aina Abolaji" vs "Abolaji Aina")
  if (mappedTokens.length >= 2) {
    const tokenSetMatch = guests.find((g) => {
      const gTokens = new Set(normalizeGuestName(g.displayName).split(" "));
      return mappedTokens.every((t) => gTokens.has(t));
    });
    if (tokenSetMatch) return tokenSetMatch;
  }

  // Single-token fallback (only unambiguous matches against first or last name)
  const target = mappedTokens[0];
  const matches = guests.filter((g) => {
    const gTokens = normalizeGuestName(g.displayName).split(" ");
    return gTokens.includes(target);
  });
  return matches.length === 1 ? matches[0] : matches[0];
}

/**
 * Picks an anonymous quote from RSVP Secret Ammo (funFact) and/or Flux WhatsApp
 * group chat prompts, avoiding repeating used quotes until the whole deck cycles
 * and preferring a different author than the previous round when possible.
 */
export function pickWhoSaidItFact(
  guests: GuestRecord[],
  excludeAuthorId?: string,
  groupChatPrompts?: GamePrompt[],
  usedQuotes?: string[]
): { authorId: string; quote: string; source: "rsvp" | "group_chat" } | null {
  const pool: Array<{
    authorId: string;
    quote: string;
    source: "rsvp" | "group_chat";
  }> = [];

  const checkedIn = guests.filter((g) => Boolean(g.checkedInAt));
  const eligibleGuests = checkedIn.length > 0 ? checkedIn : guests;

  const rsvpSource = eligibleGuests.filter((g) => g.funFact.trim().length > 0);
  const fallbackRsvp =
    rsvpSource.length > 0
      ? rsvpSource
      : guests.filter((g) => g.funFact.trim().length > 0);
  for (const g of fallbackRsvp) {
    pool.push({ authorId: g.id, quote: g.funFact.trim(), source: "rsvp" });
  }

  if (groupChatPrompts && groupChatPrompts.length > 0) {
    for (const p of groupChatPrompts) {
      if (!p.authorName || !p.text.trim()) continue;
      const matched = matchGuestByAuthorName(eligibleGuests, p.authorName);
      if (matched) {
        pool.push({
          authorId: matched.id,
          quote: p.text.trim(),
          source: "group_chat",
        });
      }
    }
  }

  if (pool.length === 0) return null;

  const usedSet = new Set(usedQuotes ?? []);
  const unusedPool =
    usedSet.size > 0 ? pool.filter((item) => !usedSet.has(item.quote)) : pool;
  const candidatePool = unusedPool.length > 0 ? unusedPool : pool;

  const filtered =
    candidatePool.length > 1 && excludeAuthorId
      ? candidatePool.filter((item) => item.authorId !== excludeAuthorId)
      : candidatePool;
  const chosen = shuffleArray(filtered.length > 0 ? filtered : candidatePool)[0];
  return chosen ?? null;
}

/**
 * Picks an approved song from the crew's secret submissions for "Who Dropped This Track?",
 * avoiding repeating used tracks until the entire playlist cycles and preferring songs
 * submitted by checked-in guests when provided.
 */
export function pickWhoDroppedTrack(
  songs: SongSubmissionRecord[],
  excludeSongId?: string,
  usedSongIds?: string[],
  eligibleGuestIds?: Set<string>
): {
  songId: string;
  title: string;
  artist: string;
  spotifyUrl: string;
  spotifyTrackId: string;
  artworkUrl: string;
  submitterGuestId: string;
} | null {
  const approvedAll = songs.filter((s) => s.status === "approved");
  if (approvedAll.length === 0) return null;

  const eligibleApproved =
    eligibleGuestIds && eligibleGuestIds.size > 0
      ? approvedAll.filter((s) => eligibleGuestIds.has(s.guestId))
      : [];
  const approved =
    eligibleApproved.length > 0 ? eligibleApproved : approvedAll;

  const usedSet = new Set(usedSongIds ?? []);
  const unused =
    usedSet.size > 0 ? approved.filter((s) => !usedSet.has(s.id)) : approved;
  const candidatePool = unused.length > 0 ? unused : approved;

  const filtered =
    candidatePool.length > 1 && excludeSongId
      ? candidatePool.filter((s) => s.id !== excludeSongId)
      : candidatePool;
  const chosen = shuffleArray(filtered.length > 0 ? filtered : candidatePool)[0];
  if (!chosen) return null;

  return {
    songId: chosen.id,
    title: chosen.title,
    artist: chosen.artist,
    spotifyUrl: chosen.spotifyUrl,
    spotifyTrackId: chosen.spotifyTrackId ?? "",
    artworkUrl: chosen.artworkUrl ?? "",
    submitterGuestId: chosen.guestId,
  };
}
