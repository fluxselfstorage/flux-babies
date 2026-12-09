"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarClock,
  Camera,
  Check,
  ExternalLink,
  Gamepad2,
  Home,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  MoreHorizontal,
  Music,
  QrCode,
  Shirt,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useLiveEventSync } from "@/hooks/useLiveEventSync";
import type { GuestDashboardDTO, RsvpStatus } from "@/lib/types";
import { CountdownCard } from "@/components/guest/CountdownCard";
import { ContributionAccountCard } from "@/components/guest/ContributionAccountCard";
import { FestivalPassCard } from "@/components/guest/FestivalPassCard";
import { ScreenDownOverlay } from "@/components/guest/ScreenDownOverlay";
import { SecretMissionCard } from "@/components/guest/SecretMissionCard";
import { TeamRevealCard } from "@/components/guest/TeamRevealCard";
import { SurpriseDropCard } from "@/components/guest/SurpriseDropCard";
import { PlaylistTab } from "@/components/guest/PlaylistTab";
import { PeopleTab } from "@/components/guest/PeopleTab";
import { GamesTab } from "@/components/guest/GamesTab";
import { LivePollCard } from "@/components/guest/LivePollCard";
import { LeaderboardAwardsSection } from "@/components/guest/LeaderboardAwardsSection";
import { TimeCapsuleRecap } from "@/components/guest/TimeCapsuleRecap";

type NavTab = "home" | "games" | "people" | "playlist" | "more";

export function GuestDashboard({
  initialData,
}: {
  initialData: GuestDashboardDTO;
}) {
  const router = useRouter();
  const { data, isOnline, isSyncing, isUsingCache, refresh } = useLiveEventSync({
    endpoint: "/api/guest/state",
    initialData,
    onUnauthorized: () => {
      router.replace("/");
      router.refresh();
    },
  });

  const [tab, setTab] = useState<NavTab>("home");
  const [rsvpStatus, setRsvpStatus] = useState<RsvpStatus>(
    data.self.rsvpStatus
  );
  const [funFact, setFunFact] = useState(data.self.funFact);
  const [savingRsvp, setSavingRsvp] = useState(false);
  const [rsvpSaved, setRsvpSaved] = useState(false);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem("fb_bring_checked");
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, boolean>;
        const timer = setTimeout(() => setCheckedItems(parsed), 0);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  function toggleChecklistItem(item: string) {
    const next = { ...checkedItems, [item]: !checkedItems[item] };
    setCheckedItems(next);
    try {
      localStorage.setItem("fb_bring_checked", JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  }

  const pinnedAnnouncements = data.announcements.filter((a) => a.isPinned);
  const myTeam = data.revealedTeams.find((t) =>
    t.members.some((m) => m.guestId === data.self.id)
  );

  async function handleSaveRsvp(e: React.FormEvent) {
    e.preventDefault();
    setSavingRsvp(true);
    try {
      const res = await fetch("/api/guest/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rsvpStatus, funFact }),
      });
      if (res.ok) {
        setRsvpSaved(true);
        setTimeout(() => setRsvpSaved(false), 2500);
        await refresh();
      }
    } finally {
      setSavingRsvp(false);
    }
  }

  async function handleToggleMission() {
    const res = await fetch("/api/guest/mission/toggle", { method: "POST" });
    if (res.ok) {
      await refresh();
    }
  }

  async function handleSignOut() {
    await fetch("/api/guest/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  const navItems: Array<{
    key: NavTab;
    label: string;
    icon: typeof Home;
  }> = [
    { key: "home", label: "Home", icon: Home },
    { key: "games", label: "Games", icon: Gamepad2 },
    { key: "people", label: "People", icon: Users },
    { key: "playlist", label: "Playlist", icon: Music },
    { key: "more", label: "More", icon: MoreHorizontal },
  ];

  return (
    <div className="min-h-screen forest-grain text-[#F4F0E6]">
      <ScreenDownOverlay
        active={data.event.screenDownActive}
        title={data.event.screenDownTitle}
        instructions={data.event.screenDownInstructions}
      />

      {/* Solid Top Editorial Header — zero bleed-through when scrolling */}
      <header className="sticky top-0 z-30 bg-[#0B2118] border-b border-white/15 shadow-[0_10px_28px_-14px_rgba(0,0,0,0.75)]">
        <div className="mx-auto max-w-[440px] px-4 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8F558] truncate">
              {data.self.nickname
                ? `${data.self.displayName} // ${data.self.nickname}`
                : data.self.displayName}
            </p>
            <h1 className="font-display text-lg font-extrabold tracking-tight truncate">
              {data.event.name}
            </h1>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => void refresh()}
            className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 border cursor-pointer ${
              isOnline && !isUsingCache
                ? "bg-[#143B2B] border-white/15 text-[#C8F558]"
                : "bg-[#F4F0E6] border-[#111827]/20 text-[#111827]"
            }`}
          >
            {isOnline ? (
              <Wifi className="h-3 w-3" />
            ) : (
              <WifiOff className="h-3 w-3" />
            )}
            {!isOnline
              ? "CACHED"
              : isSyncing
              ? "SYNCING"
              : "LIVE"}
          </motion.button>
        </div>
      </header>

      {/* Main Content with Tab Choreography */}
      <main className="mx-auto max-w-[440px] px-4 pt-4 safe-bottom-pad">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-4"
          >
            {tab === "home" && (
              <div className="space-y-4">
                {/* Tactile Festival Pass / Ticket Stub */}
                <FestivalPassCard self={data.self} />

                {/* Active Surprise Drop with Slot-Reel Roulette */}
                {data.activeSurprise && (
                  <SurpriseDropCard
                    surprise={data.activeSurprise}
                    attendees={data.attendees}
                  />
                )}

                {/* Pinned Announcements */}
                {pinnedAnnouncements.map((ann) => (
                  <motion.div
                    key={ann.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl bg-[#143B2B] border border-[#C8F558]/40 p-4 flex items-start gap-3"
                  >
                    <Megaphone className="h-4 w-4 text-[#C8F558] shrink-0 mt-1" />
                    <div className="space-y-1">
                      <p className="font-display font-bold text-sm text-[#F4F0E6]">
                        {ann.title}
                      </p>
                      <p className="text-xs text-[#F4F0E6]/80 leading-relaxed">
                        {ann.body}
                      </p>
                    </div>
                  </motion.div>
                ))}

                {/* Where We're Sitting Live Spot Finder */}
                {data.event.parkSpotNote && (
                  <div className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 p-4 flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#143B2B] flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        WHERE WE&apos;RE SITTING
                      </p>
                      <p className="text-sm font-semibold leading-snug">
                        {data.event.parkSpotNote}
                      </p>
                    </div>
                    {(data.event.parkSpotMapUrl || data.event.venueMapsUrl) && (
                      <a
                        href={
                          data.event.parkSpotMapUrl || data.event.venueMapsUrl
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 rounded-xl bg-[#0B2118] text-[#C8F558] px-3 py-2 font-mono text-[11px] font-bold uppercase"
                      >
                        PIN
                      </a>
                    )}
                  </div>
                )}

                {/* Current Stage High-Contrast Warm Paper Card */}
                <motion.div
                  key={data.activeStage.stageKey}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[#0B2118] text-[#C8F558] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider font-bold">
                      NOW · {data.activeStage.scheduledTime}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#4B5563]">
                      STAGE 0{data.activeStage.sortOrder}
                    </span>
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-extrabold tracking-tight">
                      {data.activeStage.title}
                    </h2>
                    <p className="text-sm text-[#111827]/80 mt-1.5 leading-relaxed">
                      {data.activeStage.instructions}
                    </p>
                  </div>
                  {data.nextStage && (
                    <div className="border-t border-[#111827]/12 pt-3 flex items-center justify-between text-xs font-mono">
                      <span className="text-[#4B5563]">UP NEXT</span>
                      <span className="font-bold text-[#0B2118]">
                        {data.nextStage.title} · {data.nextStage.scheduledTime}
                      </span>
                    </div>
                  )}
                </motion.div>

                {/* Pre-Event Countdown, Dress Code, Aza, Checklist & Lean RSVP OR Park Gate QR Prompt */}
                {data.event.activeStageKey === "before_arrival" ? (
                  <>
                    <CountdownCard targetDate={data.event.eventDate} compact />

                    {/* Dress Code Strip */}
                    {data.event.dressCode && (
                      <div className="rounded-xl bg-[#143B2B] border border-[#C8F558]/30 px-4 py-3 flex items-center gap-3">
                        <Shirt className="h-4 w-4 text-[#C8F558] shrink-0" />
                        <div className="min-w-0">
                          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#C8F558]">
                            FIT VIBE // DRESS CODE
                          </p>
                          <p className="text-xs font-semibold text-[#F4F0E6] mt-0.5">
                            {data.event.dressCode}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* 1-Tap Contribution Account (Aza) Card */}
                    <ContributionAccountCard
                      bankName={data.event.contributionBankName}
                      accountNumber={data.event.contributionAccountNumber}
                      accountName={data.event.contributionAccountName}
                      amountNote={data.event.contributionAmountNote}
                    />

                    {/* Pre-Event What to Bring Checklist */}
                    {data.event.bringChecklist.length > 0 && (
                      <div className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 overflow-hidden">
                        <div className="px-4 py-3 border-b border-[#111827]/12 flex items-center justify-between">
                          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#4B5563]">
                            WHAT TO BRING CHECKLIST
                          </span>
                          <span className="font-mono text-[10px] font-bold text-[#0B2118]">
                            {
                              data.event.bringChecklist.filter(
                                (i) => checkedItems[i]
                              ).length
                            }
                            /{data.event.bringChecklist.length}
                          </span>
                        </div>
                        <div className="divide-y divide-[#111827]/10">
                          {data.event.bringChecklist.map((item) => {
                            const checked = Boolean(checkedItems[item]);
                            return (
                              <button
                                key={item}
                                type="button"
                                onClick={() => toggleChecklistItem(item)}
                                className="w-full px-4 py-3 flex items-center gap-3 text-left text-sm cursor-pointer hover:bg-white/60 transition"
                              >
                                <motion.span
                                  animate={{ scale: checked ? [1, 1.18, 1] : 1 }}
                                  transition={{ duration: 0.22 }}
                                  className={`h-5 w-5 rounded border flex items-center justify-center shrink-0 transition ${
                                    checked
                                      ? "bg-[#0B2118] border-[#0B2118] text-[#C8F558]"
                                      : "bg-white border-[#111827]/25"
                                  }`}
                                >
                                  {checked && <Check className="h-3.5 w-3.5" />}
                                </motion.span>
                                <span
                                  className={`transition ${
                                    checked
                                      ? "line-through text-[#4B5563] opacity-70"
                                      : "font-medium"
                                  }`}
                                >
                                  {item}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Lean RSVP + Secret Ammo Form (zero dietary field) */}
                    <form
                      onSubmit={handleSaveRsvp}
                      className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 p-5 space-y-4"
                    >
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#143B2B] font-bold">
                          PRE-EVENT RSVP
                        </p>
                        <h3 className="font-display text-lg font-extrabold tracking-tight">
                          Are you pulling up Dec 23?
                        </h3>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { val: "going", label: "I'm In" },
                            { val: "maybe", label: "Maybe" },
                            { val: "not_going", label: "Out" },
                          ] as const
                        ).map((opt) => (
                          <motion.button
                            key={opt.val}
                            type="button"
                            whileTap={{ scale: 0.94 }}
                            onClick={() => setRsvpStatus(opt.val)}
                            className={`min-h-12 rounded-xl text-xs font-bold transition cursor-pointer border ${
                              rsvpStatus === opt.val
                                ? "bg-[#0B2118] text-[#C8F558] border-[#0B2118]"
                                : "bg-white text-[#111827] border-[#111827]/15"
                            }`}
                          >
                            {opt.label}
                          </motion.button>
                        ))}
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="secret-ammo"
                          className="text-xs font-semibold text-[#4B5563] flex items-center justify-between gap-2"
                        >
                          <span>
                            Secret Ammo (1 Unpopular Opinion or Fun Fact)
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#0B2118]">
                            <Lock className="h-3 w-3" /> ORGANISERS ONLY
                          </span>
                        </label>
                        <textarea
                          id="secret-ammo"
                          rows={2}
                          maxLength={280}
                          value={funFact}
                          onChange={(e) => setFunFact(e.target.value)}
                          placeholder="Drop 1 unpopular opinion or wild fact nobody at Flux knows about you..."
                          className="w-full rounded-xl bg-white border border-[#111827]/15 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2118]"
                        />
                      </div>

                      <motion.button
                        type="submit"
                        whileTap={{ scale: 0.97 }}
                        disabled={savingRsvp}
                        className="w-full min-h-12 rounded-xl bg-[#C8F558] text-[#0B2118] font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {rsvpSaved ? (
                          <>
                            <Check className="h-4 w-4" /> Saved!
                          </>
                        ) : savingRsvp ? (
                          "Saving..."
                        ) : (
                          "Update RSVP"
                        )}
                      </motion.button>
                    </form>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setTab("playlist")}
                      className="w-full min-h-13 rounded-xl bg-[#143B2B] border border-[#C8F558]/40 text-[#C8F558] font-display font-bold text-sm px-4 flex items-center justify-between cursor-pointer"
                    >
                      <span>Drop your 3 secret Spotify tracks</span>
                      <Music className="h-4 w-4" />
                    </motion.button>
                  </>
                ) : !data.self.checkedInAt ? (
                  <div className="rounded-2xl bg-[#C8F558] text-[#0B2118] border border-[#0B2118]/20 p-5 space-y-2.5">
                    <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em]">
                      <QrCode className="h-4 w-4" />
                      PHYSICAL PARK CHECK-IN REQUIRED
                    </div>
                    <h3 className="font-display text-xl font-extrabold tracking-tight">
                      Scan the Gate QR at Ndubuisi Kanu Park
                    </h3>
                    <p className="text-sm font-medium leading-relaxed">
                      No remote check-ins from Lagos traffic! Scan the
                      organiser&apos;s physical Park QR at the picnic mat to
                      unlock your classified mission and enter team drops.
                    </p>
                  </div>
                ) : null}

                {/* Revealed Team Drumroll + Squad Card */}
                <TeamRevealCard
                  myTeam={myTeam}
                  currentGuestId={data.self.id}
                  teamRevealKey={data.teamRevealKey}
                  allTeams={data.revealedTeams}
                  onSeeAllTeams={() => setTab("people")}
                />

                {/* Active Game Quick Jump */}
                {data.activeGame && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setTab("games")}
                    className="w-full rounded-2xl bg-[#C8F558] text-[#0B2118] border border-[#0B2118]/20 p-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em]">
                        LIVE GAME NOW
                      </p>
                      <p className="font-display text-lg font-extrabold">
                        {data.activeGame.game.name}
                      </p>
                    </div>
                    <span className="rounded-xl bg-[#0B2118] text-[#C8F558] px-3 py-2 font-mono text-xs font-bold shrink-0">
                      PLAY →
                    </span>
                  </motion.button>
                )}

                {/* Open Live Polls on Home */}
                {data.polls
                  .filter((p) => p.status === "open")
                  .map((poll) => (
                    <LivePollCard key={poll.id} poll={poll} onRefresh={refresh} />
                  ))}

                {/* Awards Voting / Results Banner */}
                {(data.event.awardsVotingOpen ||
                  data.event.activeStageKey === "awards") && (
                  <button
                    type="button"
                    onClick={() => setTab("more")}
                    className="w-full rounded-2xl bg-[#143B2B] border border-[#C8F558]/40 p-4 flex items-center justify-between gap-3 text-left text-[#F4F0E6] cursor-pointer"
                  >
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8F558]">
                        END-OF-DAY AWARDS
                      </p>
                      <p className="font-display text-base font-extrabold">
                        {data.event.awardsVotingOpen
                          ? "Awards voting is open — cast your picks"
                          : "View live leaderboard & award winners"}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#C8F558] shrink-0">
                      OPEN →
                    </span>
                  </button>
                )}

                {/* Closing Time Capsule Recap on Home */}
                {data.event.activeStageKey === "closing" && (
                  <TimeCapsuleRecap data={data} />
                )}

                {/* Classified Secret Mission Card (Hold-to-Peek 3D Flip) */}
                <SecretMissionCard
                  nickname={data.self.nickname}
                  secretMission={data.self.secretMission}
                  missionCompleted={data.self.missionCompleted}
                  missionsUnlocked={data.self.missionsUnlocked}
                  onToggleComplete={handleToggleMission}
                />
              </div>
            )}

            {tab === "games" && (
              <GamesTab
                data={data}
                onToggleMission={handleToggleMission}
                onRefresh={refresh}
              />
            )}

            {tab === "people" && <PeopleTab data={data} onRefresh={refresh} />}

            {tab === "playlist" && (
              <PlaylistTab data={data} onRefresh={refresh} />
            )}

            {tab === "more" && (
              <div className="space-y-4">
                {/* Live Leaderboard & Flux Babies Awards */}
                <LeaderboardAwardsSection data={data} onRefresh={refresh} />

                {/* Shareable Time Capsule Recap */}
                <TimeCapsuleRecap data={data} />

                {/* 1-Tap Contribution Account (Aza) */}
                <ContributionAccountCard
                  bankName={data.event.contributionBankName}
                  accountNumber={data.event.contributionAccountNumber}
                  accountName={data.event.contributionAccountName}
                  amountNote={data.event.contributionAmountNote}
                />

                {/* Venue, Dress Code & Live Spot Finder */}
                <div className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 p-5 space-y-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#143B2B] font-bold">
                    VENUE &amp; LIVE SPOT
                  </p>
                  <h2 className="font-display text-xl font-extrabold tracking-tight">
                    {data.event.venueName}
                  </h2>
                  <p className="text-sm text-[#4B5563]">
                    {data.event.venueAddress}
                  </p>
                  {data.event.dressCode && (
                    <div className="rounded-xl bg-[#E5DFD0]/80 p-3 text-xs font-medium">
                      <strong className="font-mono uppercase text-[10px] block text-[#0B2118] mb-0.5">
                        Dress Code / Fit Vibe:
                      </strong>
                      {data.event.dressCode}
                    </div>
                  )}
                  {data.event.parkSpotNote && (
                    <div className="rounded-xl bg-[#E5DFD0]/80 p-3 text-xs font-medium">
                      <strong className="font-mono uppercase text-[10px] block text-[#0B2118] mb-0.5">
                        Where We&apos;re Sitting:
                      </strong>
                      {data.event.parkSpotNote}
                    </div>
                  )}
                  <a
                    href={data.event.parkSpotMapUrl || data.event.venueMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full min-h-12 rounded-xl bg-[#0B2118] text-[#C8F558] font-display font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <MapPin className="h-4 w-4" />
                    Open in Google Maps
                  </a>
                </div>

                {/* Memories / Shared Google Drive / Photos Album */}
                <div className="rounded-2xl bg-[#143B2B] border border-[#C8F558]/40 p-5 space-y-3 text-[#F4F0E6]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8F558]">
                      MEMORIES // FULL-RES ARCHIVE
                    </span>
                    <Camera className="h-4 w-4 text-[#C8F558]" />
                  </div>
                  <h3 className="font-display text-lg font-extrabold tracking-tight">
                    Shared Picnic Photo &amp; Video Dump
                  </h3>
                  <p className="text-xs text-[#F4F0E6]/75 leading-relaxed">
                    Drop full-resolution camera and phone shots straight into
                    the crew&apos;s shared folder so nobody loses quality to
                    WhatsApp compression.
                  </p>
                  {data.event.sharedAlbumUrl ? (
                    <a
                      href={data.event.sharedAlbumUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full min-h-11 rounded-xl bg-[#C8F558] text-[#0B2118] font-display font-extrabold text-xs px-4 inline-flex items-center justify-center gap-2"
                    >
                      Open Shared Album
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <p className="font-mono text-[11px] text-[#C8F558]/80">
                      Organiser will post the album link on picnic day.
                    </p>
                  )}
                </div>

                {/* Run of Show */}
                <div className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 overflow-hidden">
                  <div className="px-4 py-3.5 border-b border-[#111827]/12 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#143B2B] font-bold">
                    <CalendarClock className="h-4 w-4" />
                    PICNIC RUN OF SHOW
                  </div>
                  <div className="divide-y divide-[#111827]/10">
                    {data.stages.map((stage) => {
                      const isActive =
                        stage.stageKey === data.event.activeStageKey;
                      return (
                        <div
                          key={stage.id}
                          className={`px-4 py-3 flex items-center justify-between gap-2 ${
                            isActive
                              ? "bg-[#0B2118] text-[#F4F0E6]"
                              : "text-[#111827]"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-sm truncate">
                              {stage.title}
                            </p>
                            <p
                              className={`text-xs truncate ${
                                isActive ? "text-[#C8F558]" : "text-[#4B5563]"
                              }`}
                            >
                              {stage.subtitle}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] font-semibold">
                            {stage.scheduledTime}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full min-h-12 rounded-xl border border-white/20 hover:bg-white/10 text-[#F4F0E6] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out on This Device
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Fixed 5-Tab Bottom Navigation with Shared-Element Gliding Pill — NEVER links to /admin */}
      <nav
        aria-label="Guest Navigation"
        className="fixed bottom-0 inset-x-0 z-40 bg-[#071610] border-t border-white/15 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto max-w-[440px] grid grid-cols-5 px-2 py-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`relative min-h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition cursor-pointer ${
                  active
                    ? "text-[#0B2118]"
                    : "text-[#F4F0E6]/70 hover:text-[#F4F0E6]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="guest-nav-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[#C8F558]"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
