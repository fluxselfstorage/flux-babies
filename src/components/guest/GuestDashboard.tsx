"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Gamepad2,
  Home,
  Landmark,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  MoreHorizontal,
  Music,
  Shield,
  Shirt,
  Smartphone,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import { useLiveEventSync } from "@/hooks/useLiveEventSync";
import type { GuestDashboardDTO, RsvpStatus } from "@/lib/types";
import { CountdownCard } from "@/components/guest/CountdownCard";
import { ContributionAccountCard } from "@/components/guest/ContributionAccountCard";
import { ScreenDownOverlay } from "@/components/guest/ScreenDownOverlay";
import { SecretMissionCard } from "@/components/guest/SecretMissionCard";
import { TeamRevealCard } from "@/components/guest/TeamRevealCard";
import { SurpriseDropCard } from "@/components/guest/SurpriseDropCard";
import { LivePollCard } from "@/components/guest/LivePollCard";
import { MiniConfettiBurst } from "@/components/guest/MiniConfettiBurst";

function TabSkeleton() {
  return (
    <div className="rounded-2xl bg-white border border-[#E5E7EB] p-6 space-y-3 animate-pulse">
      <div className="h-4 w-28 rounded bg-[#E5E7EB]" />
      <div className="h-3 w-full rounded bg-[#F3F4F6]" />
      <div className="h-3 w-4/5 rounded bg-[#F3F4F6]" />
    </div>
  );
}

const PlaylistTab = dynamic(
  () =>
    import("@/components/guest/PlaylistTab").then((mod) => mod.PlaylistTab),
  { ssr: false, loading: TabSkeleton }
);
const PeopleTab = dynamic(
  () => import("@/components/guest/PeopleTab").then((mod) => mod.PeopleTab),
  { ssr: false, loading: TabSkeleton }
);
const GamesTab = dynamic(
  () => import("@/components/guest/GamesTab").then((mod) => mod.GamesTab),
  { ssr: false, loading: TabSkeleton }
);
const LeaderboardAwardsSection = dynamic(
  () =>
    import("@/components/guest/LeaderboardAwardsSection").then(
      (mod) => mod.LeaderboardAwardsSection
    ),
  { ssr: false, loading: TabSkeleton }
);
const TimeCapsuleRecap = dynamic(
  () =>
    import("@/components/guest/TimeCapsuleRecap").then(
      (mod) => mod.TimeCapsuleRecap
    ),
  { ssr: false, loading: TabSkeleton }
);

type NavTab = "home" | "games" | "people" | "playlist" | "more";
type HomeModal = null | "rsvp" | "mission" | "pay";

function getFirstName(fullName: string): string {
  const clean = fullName.trim();
  if (!clean) return "Friend";
  return clean.split(/\s+/)[0];
}

function getWarmGreeting(): string {
  if (typeof window === "undefined") return "Hey";
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "FB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatRsvpLabel(status: RsvpStatus): string {
  if (status === "going") return "Going";
  if (status === "not_going") return "Out";
  return "Pending";
}

export function GuestDashboard({
  initialData,
}: {
  initialData: GuestDashboardDTO;
}) {
  const router = useRouter();
  const { data, isOnline, refresh } = useLiveEventSync({
    endpoint: "/api/guest/state",
    initialData,
    onUnauthorized: () => {
      router.replace("/");
      router.refresh();
    },
  });

  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [tab, setTab] = useState<NavTab>("home");
  const [activeModal, setActiveModal] = useState<HomeModal>(null);
  const [rsvpStatus, setRsvpStatus] = useState<RsvpStatus>(
    data.self.rsvpStatus
  );
  const [funFact, setFunFact] = useState(data.self.funFact);
  const [savingRsvp, setSavingRsvp] = useState(false);
  const [rsvpSaved, setRsvpSaved] = useState(false);
  const [rsvpError, setRsvpError] = useState("");
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [pwaTipDismissed, setPwaTipDismissed] = useState(false);
  const [announcementSheetOpen, setAnnouncementSheetOpen] = useState(false);
  const [seenAnnouncementIds, setSeenAnnouncementIds] = useState<string[]>([]);
  const [payTokenOpened, setPayTokenOpened] = useState(false);
  const announcementStorageKey = `fb_seen_announcements_${data.self.id}`;
  const payStorageKey = `fb_pay_opened_${data.self.id}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem("fb_bring_checked");
      const dismissed = localStorage.getItem("fb_pwa_tip_dismissed") === "1";
      const paySeen = localStorage.getItem(payStorageKey) === "1";
      const timer = setTimeout(() => {
        if (saved) {
          setCheckedItems(JSON.parse(saved) as Record<string, boolean>);
        }
        if (dismissed) {
          setPwaTipDismissed(true);
        }
        if (paySeen) {
          setPayTokenOpened(true);
        }
      }, 0);
      return () => clearTimeout(timer);
    } catch {
      // Ignore storage error
    }
  }, [payStorageKey]);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(announcementStorageKey);
        const parsed: unknown = saved ? JSON.parse(saved) : [];
        setSeenAnnouncementIds(
          Array.isArray(parsed)
            ? parsed.filter((id): id is string => typeof id === "string")
            : []
        );
      } catch {
        setSeenAnnouncementIds([]);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [announcementStorageKey]);

  function toggleChecklistItem(item: string) {
    const next = { ...checkedItems, [item]: !checkedItems[item] };
    setCheckedItems(next);
    try {
      localStorage.setItem("fb_bring_checked", JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  }

  function dismissPwaTip() {
    setPwaTipDismissed(true);
    try {
      localStorage.setItem("fb_pwa_tip_dismissed", "1");
    } catch {
      // Ignore storage error
    }
  }

  const firstName = getFirstName(data.self.displayName);
  const initials = getInitials(data.self.displayName);
  const pinnedAnnouncements = data.announcements.filter((a) => a.isPinned);
  const hasUnreadAnnouncements = data.announcements.some(
    (announcement) => !seenAnnouncementIds.includes(announcement.id)
  );
  const checkedInAttendees = data.attendees.filter((attendee) =>
    Boolean(attendee.checkedInAt)
  );
  const myTeam = data.revealedTeams.find((t) =>
    t.members.some((m) => m.guestId === data.self.id)
  );
  const songsUsed = Math.max(
    0,
    data.event.maxSongsPerGuest - data.playlist.remainingQuota
  );
  const openPolls = data.polls.filter((p) => p.status === "open");
  const guidedStep: "rsvp" | "pay" | "playlist" | null =
    data.event.activeStageKey === "before_arrival"
      ? data.self.rsvpStatus === "pending"
        ? "rsvp"
        : !payTokenOpened
        ? "pay"
        : songsUsed === 0
        ? "playlist"
        : null
      : null;

  function openAnnouncementHistory() {
    const announcementIds = data.announcements.map(
      (announcement) => announcement.id
    );
    setSeenAnnouncementIds(announcementIds);
    try {
      localStorage.setItem(
        announcementStorageKey,
        JSON.stringify(announcementIds)
      );
    } catch {
      // Ignore storage errors
    }
    setAnnouncementSheetOpen(true);
  }

  async function handleSaveRsvp(e: React.FormEvent) {
    e.preventDefault();
    setRsvpError("");
    if (rsvpStatus === "going" && !funFact.trim()) {
      setRsvpError("Please drop 1 secret fun fact before confirming.");
      return;
    }
    setSavingRsvp(true);
    try {
      const res = await fetch("/api/guest/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rsvpStatus, funFact }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        setRsvpError(json.error ?? "Could not save RSVP.");
        return;
      }
      setRsvpSaved(true);
      await refresh();
      setTimeout(() => {
        setRsvpSaved(false);
        setActiveModal(null);
      }, 1200);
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

  const heroStatusPill = data.self.checkedInAt
    ? "At the Park"
    : formatRsvpLabel(data.self.rsvpStatus);

  return (
    <div className="min-h-[100dvh] bg-[#F7F5F0] text-[#111827]">
      <ScreenDownOverlay
        active={data.event.screenDownActive}
        title={data.event.screenDownTitle}
        instructions={data.event.screenDownInstructions}
      />

      {/* Warm Homely Top Header */}
      <header className="sticky top-0 z-30 bg-[#F7F5F0]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[430px] px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold tracking-tight text-[#111827] truncate">
              {getWarmGreeting()}, {firstName}
            </h1>
            <p className="text-[11px] font-medium text-[#6B7280] truncate">
              {data.event.activeStageKey === "before_arrival"
                ? "Dec 23 picnic prep · Flux Babies"
                : "Live at Ndubuisi Kanu Park"}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openAnnouncementHistory}
              aria-label="Host announcements"
              aria-haspopup="dialog"
              className="relative h-9 w-9 rounded-full bg-white border border-[#E5E7EB] text-[#0E2A1F] flex items-center justify-center cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {hasUnreadAnnouncements && (
                <span
                  aria-label="Unread announcements"
                  className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab("more")}
              aria-label="Profile and settings"
              className="h-9 w-9 rounded-full bg-[#0E2A1F] text-white text-xs font-bold flex items-center justify-center cursor-pointer shadow-xs"
            >
              {initials}
            </button>
          </div>
        </div>

        {/* Subtle Offline Banner ONLY when offline */}
        {!isOnline && (
          <div className="mx-auto max-w-[430px] px-4 pb-2">
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-medium text-amber-800 flex items-center gap-2">
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
              Offline — showing saved picnic info
            </div>
          </div>
        )}

        {/* Pulsing Live-Game Bar Across All Non-Games Tabs */}
        {data.activeGame && tab !== "games" && (
          <div className="mx-auto max-w-[430px] px-4 pb-2">
            <button
              type="button"
              onClick={() => setTab("games")}
              className="w-full rounded-xl bg-[#0E2A1F] text-white px-3.5 py-2 text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer shadow-xs"
            >
              <span className="flex items-center gap-2 truncate">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="truncate">
                  {data.activeGame.game.name} is LIVE
                </span>
              </span>
              <span className="shrink-0 text-emerald-300 font-bold">
                Tap to join →
              </span>
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[430px] px-4 pt-1 safe-bottom-pad">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-3.5"
          >
            {tab === "home" && (
              <div className="space-y-3.5">
                {/* 1. Deep-Green Balance-Style Hero Card */}
                <section className="rounded-2xl bg-[#0E2A1F] text-white p-4 space-y-3.5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-emerald-300">
                      {data.activeStage.title}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        data.self.checkedInAt ||
                        data.self.rsvpStatus === "going"
                          ? "bg-emerald-500/20 text-emerald-200"
                          : "bg-white/12 text-white/85"
                      }`}
                    >
                      {(data.self.checkedInAt ||
                        data.self.rsvpStatus === "going") && (
                        <CheckCircle2 className="h-3 w-3" />
                      )}
                      {heroStatusPill}
                    </span>
                  </div>

                  {data.event.activeStageKey === "before_arrival" ? (
                    <div className="space-y-2">
                      <CountdownCard targetDate={data.event.eventDate} />
                      <p className="text-[11px] text-white/65">
                        Countdown to Dec 23 · 12:00 PM at Ndubuisi Kanu Park
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <p className="text-sm text-white/90 leading-snug">
                        {data.activeStage.instructions}
                      </p>

                      {myTeam ? (
                        <button
                          type="button"
                          onClick={() => setTab("people")}
                          className="inline-flex items-center gap-2 rounded-xl bg-white/12 hover:bg-white/18 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: myTeam.color }}
                          />
                          Team: {myTeam.name}
                          <ChevronRight className="h-3.5 w-3.5 text-white/70" />
                        </button>
                      ) : !data.self.checkedInAt ? (
                        <div className="rounded-xl bg-white/10 px-3 py-2 text-xs text-emerald-200">
                          Scan the entrance QR at the park to check in and
                          unlock your mission.
                        </div>
                      ) : null}
                    </div>
                  )}
                </section>

                {/* 2. 4-Tile Quick Actions Grid (OPay-Style White Card) */}
                <section className="rounded-2xl bg-white border border-[#E5E7EB] p-3 space-y-2.5">
                  {data.event.activeStageKey === "before_arrival" && (
                    <button
                      type="button"
                      onClick={() => {
                        if (guidedStep === "rsvp") {
                          setRsvpStatus(data.self.rsvpStatus);
                          setFunFact(data.self.funFact);
                          setActiveModal("rsvp");
                        } else if (guidedStep === "pay") {
                          setPayTokenOpened(true);
                          try {
                            localStorage.setItem(payStorageKey, "1");
                          } catch {
                            // Ignore storage error
                          }
                          setActiveModal("pay");
                        } else if (guidedStep === "playlist") {
                          setTab("playlist");
                        }
                      }}
                      disabled={!guidedStep}
                      className={`w-full rounded-xl px-3 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 transition ${
                        guidedStep
                          ? "bg-emerald-50 text-[#0E2A1F] border border-emerald-200 cursor-pointer hover:bg-emerald-100/70"
                          : "bg-[#F4F5F6] text-emerald-700 border border-[#E5E7EB]"
                      }`}
                    >
                      <span className="truncate">
                        {guidedStep === "rsvp"
                          ? "Step 1 of 3 · Tap RSVP to confirm you're coming"
                          : guidedStep === "pay"
                          ? "Step 2 of 3 · Copy Ayomide's OPay to send your token"
                          : guidedStep === "playlist"
                          ? `Step 3 of 3 · Add your ${data.event.maxSongsPerGuest} songs to the Playlist`
                          : "You're all set for Dec 23 ✓"}
                      </span>
                      {guidedStep && (
                        <span className="shrink-0 text-emerald-700">→</span>
                      )}
                    </button>
                  )}
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Tile 1: RSVP */}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        setRsvpStatus(data.self.rsvpStatus);
                        setFunFact(data.self.funFact);
                        setActiveModal("rsvp");
                      }}
                      className={`rounded-xl p-3.5 text-left flex items-center gap-3 transition cursor-pointer ${
                        guidedStep === "rsvp"
                          ? "bg-emerald-50/70 border border-emerald-600/35 tile-guide-glow"
                          : "bg-[#F4F5F6] hover:bg-[#ECEEF0] border border-transparent"
                      }`}
                    >
                      <div className="h-10 w-10 rounded-xl bg-white border border-[#E5E7EB] text-[#0E2A1F] flex items-center justify-center shrink-0">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111827] leading-tight">
                          RSVP
                        </p>
                        <p
                          className={`text-xs font-medium mt-0.5 truncate ${
                            data.self.rsvpStatus === "going"
                              ? "text-emerald-700"
                              : "text-[#6B7280]"
                          }`}
                        >
                          {formatRsvpLabel(data.self.rsvpStatus)}
                        </p>
                      </div>
                    </motion.button>

                    {/* Tile 2: Playlist */}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setTab("playlist")}
                      className={`rounded-xl p-3.5 text-left flex items-center gap-3 transition cursor-pointer ${
                        guidedStep === "playlist"
                          ? "bg-emerald-50/70 border border-emerald-600/35 tile-guide-glow"
                          : "bg-[#F4F5F6] hover:bg-[#ECEEF0] border border-transparent"
                      }`}
                    >
                      <div className="h-10 w-10 rounded-xl bg-white border border-[#E5E7EB] text-[#0E2A1F] flex items-center justify-center shrink-0">
                        <Music className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111827] leading-tight">
                          Playlist
                        </p>
                        <p className="text-xs font-medium text-[#6B7280] mt-0.5 tabular-nums">
                          {songsUsed}/{data.event.maxSongsPerGuest} songs
                        </p>
                      </div>
                    </motion.button>

                    {/* Tile 3: Mission */}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setActiveModal("mission")}
                      className="rounded-xl bg-[#F4F5F6] hover:bg-[#ECEEF0] p-3.5 text-left flex items-center gap-3 transition cursor-pointer"
                    >
                      <div className="relative h-10 w-10 rounded-xl bg-white border border-[#E5E7EB] text-[#0E2A1F] flex items-center justify-center shrink-0">
                        <Shield className="h-5 w-5" />
                        {!data.self.missionsUnlocked && (
                          <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-[#111827] text-white flex items-center justify-center">
                            <Lock className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111827] leading-tight">
                          Mission
                        </p>
                        <p className="text-xs font-medium text-[#6B7280] mt-0.5 truncate">
                          {!data.self.missionsUnlocked
                            ? data.event.activeStageKey !== "before_arrival" &&
                              data.missionProgress?.total
                              ? `${data.missionProgress.completed}/${data.missionProgress.total} done`
                              : "Dec 23"
                            : data.self.missionCompleted
                            ? "Completed"
                            : data.missionProgress?.total
                            ? `${data.missionProgress.completed}/${data.missionProgress.total} done`
                            : "Tap to view"}
                        </p>
                      </div>
                    </motion.button>

                    {/* Tile 4: Pay Token */}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        setPayTokenOpened(true);
                        try {
                          localStorage.setItem(payStorageKey, "1");
                        } catch {
                          // Ignore storage error
                        }
                        setActiveModal("pay");
                      }}
                      className={`rounded-xl p-3.5 text-left flex items-center gap-3 transition cursor-pointer ${
                        guidedStep === "pay"
                          ? "bg-emerald-50/70 border border-emerald-600/35 tile-guide-glow"
                          : "bg-[#F4F5F6] hover:bg-[#ECEEF0] border border-transparent"
                      }`}
                    >
                      <div className="h-10 w-10 rounded-xl bg-white border border-[#E5E7EB] text-[#0E2A1F] flex items-center justify-center shrink-0">
                        <Landmark className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111827] leading-tight">
                          Pay Token
                        </p>
                        <p className="text-xs font-medium text-[#6B7280] mt-0.5 truncate">
                          {data.event.contributionBankName || "Account info"}
                        </p>
                      </div>
                    </motion.button>
                  </div>
                </section>

                {/* 3. Compact Event Info Card */}
                <section className="rounded-2xl bg-white border border-[#E5E7EB] p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-semibold text-[#111827]">
                        Wed Dec 23 · 12:00 PM
                      </p>
                      <p className="text-xs text-[#6B7280] flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#0E2A1F] shrink-0" />
                        <span className="truncate">
                          {data.event.venueName}
                        </span>
                      </p>
                    </div>
                    {(data.event.parkSpotMapUrl || data.event.venueMapsUrl) && (
                      <a
                        href={
                          data.event.parkSpotMapUrl || data.event.venueMapsUrl
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 rounded-lg bg-[#F4F5F6] hover:bg-[#E5E7EB] border border-[#E5E7EB] px-3 py-1.5 text-xs font-semibold text-[#0E2A1F] transition"
                      >
                        Map
                      </a>
                    )}
                  </div>

                  {data.event.dressCode && (
                    <div className="border-t border-[#F3F4F6] pt-2.5 flex items-start gap-2 text-xs">
                      <Shirt className="h-3.5 w-3.5 text-[#0E2A1F] shrink-0 mt-0.5" />
                      <p className="text-[#4B5563] leading-snug">
                        <span className="font-semibold text-[#111827]">
                          Dress Code:
                        </span>{" "}
                        {data.event.dressCode}
                      </p>
                    </div>
                  )}

                  {data.event.parkSpotNote && (
                    <div className="border-t border-[#F3F4F6] pt-2.5 flex items-start gap-2 text-xs">
                      <MapPin className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <p className="text-[#4B5563] leading-snug">
                        <span className="font-semibold text-[#111827]">
                          Where We&apos;re Sitting:
                        </span>{" "}
                        {data.event.parkSpotNote}
                      </p>
                    </div>
                  )}
                </section>

                {/* Compact Live Event-Day Callouts (only when active) */}
                {data.activeSurprise && (
                  <SurpriseDropCard
                    key={data.activeSurprise.id}
                    surprise={data.activeSurprise}
                    checkedInGuests={checkedInAttendees}
                  />
                )}

                {data.activeGame && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setTab("games")}
                    className="w-full rounded-2xl bg-white border border-[#0E2A1F]/25 p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer shadow-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-xl bg-emerald-50 text-[#0E2A1F] flex items-center justify-center shrink-0">
                        <Gamepad2 className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-emerald-700">
                          Live Game Now
                        </p>
                        <p className="font-semibold text-sm text-[#111827] truncate">
                          {data.activeGame.game.name}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#0E2A1F] text-white px-3 py-1.5 text-xs font-semibold shrink-0">
                      Play
                    </span>
                  </motion.button>
                )}

                {pinnedAnnouncements.map((ann) => (
                  <div
                    key={ann.id}
                    className="rounded-2xl bg-white border border-[#E5E7EB] p-3.5 flex items-start gap-3"
                  >
                    <div className="h-8 w-8 rounded-xl bg-[#F4F5F6] text-[#0E2A1F] flex items-center justify-center shrink-0">
                      <Megaphone className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-xs text-[#111827]">
                        {ann.title}
                      </p>
                      <p className="text-xs text-[#6B7280] leading-snug">
                        {ann.body}
                      </p>
                    </div>
                  </div>
                ))}

                {openPolls.map((poll) => (
                  <LivePollCard key={poll.id} poll={poll} onRefresh={refresh} />
                ))}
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
                {/* Dismissible PWA Add to Home Screen Tip */}
                {!pwaTipDismissed && (
                  <div className="rounded-2xl bg-white border border-[#E5E7EB] p-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="h-9 w-9 rounded-xl bg-emerald-50 text-[#0E2A1F] flex items-center justify-center shrink-0">
                        <Smartphone className="h-4 w-4" />
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-[#111827]">
                          Add to Home Screen for full-screen app
                        </p>
                        <p className="text-xs text-[#6B7280] leading-relaxed">
                          On iPhone tap Share → Add to Home Screen. On Android
                          tap the browser menu → Install app.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={dismissPwaTip}
                      aria-label="Dismiss tip"
                      className="h-7 w-7 rounded-full hover:bg-[#F4F5F6] text-[#6B7280] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {/* Revealed Team Card */}
                {myTeam && (
                  <TeamRevealCard
                    key={data.teamRevealKey}
                    myTeam={myTeam}
                    currentGuestId={data.self.id}
                    teamRevealKey={data.teamRevealKey}
                    allTeams={data.revealedTeams}
                    onSeeAllTeams={() => setTab("people")}
                  />
                )}

                {/* What to Bring Checklist */}
                {data.event.bringChecklist.length > 0 && (
                  <div className="rounded-2xl bg-white border border-[#E5E7EB] overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#F3F4F6] flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#111827]">
                        What to Bring
                      </span>
                      <span className="text-xs font-medium text-[#6B7280] tabular-nums">
                        {
                          data.event.bringChecklist.filter(
                            (i) => checkedItems[i]
                          ).length
                        }
                        /{data.event.bringChecklist.length}
                      </span>
                    </div>
                    <div className="divide-y divide-[#F3F4F6]">
                      {data.event.bringChecklist.map((item) => {
                        const checked = Boolean(checkedItems[item]);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => toggleChecklistItem(item)}
                            className="w-full px-4 py-3 flex items-center gap-3 text-left text-sm cursor-pointer hover:bg-[#F9FAFB] transition"
                          >
                            <span
                              className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                                checked
                                  ? "bg-[#0E2A1F] border-[#0E2A1F] text-white"
                                  : "bg-white border-[#D1D5DB]"
                              }`}
                            >
                              {checked && <Check className="h-3.5 w-3.5" />}
                            </span>
                            <span
                              className={`text-sm ${
                                checked
                                  ? "line-through text-[#9CA3AF]"
                                  : "text-[#111827]"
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

                {/* Leaderboard & Awards */}
                <LeaderboardAwardsSection data={data} onRefresh={refresh} />

                {/* Shared Photo Album */}
                <div className="rounded-2xl bg-white border border-[#E5E7EB] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#111827] flex items-center gap-2">
                      <Camera className="h-4 w-4 text-[#0E2A1F]" />
                      Shared Photo &amp; Video Album
                    </span>
                  </div>
                  <p className="text-xs text-[#6B7280] leading-relaxed">
                    Upload full-resolution shots here so nothing gets compressed
                    on WhatsApp.
                  </p>
                  {data.event.sharedAlbumUrl ? (
                    <a
                      href={data.event.sharedAlbumUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full h-11 rounded-xl bg-[#0E2A1F] hover:bg-[#163C2D] text-white font-semibold text-xs px-4 inline-flex items-center justify-center gap-2 transition"
                    >
                      Open Shared Album
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <p className="text-xs text-[#6B7280]">
                      Host will add the shared album link on Dec 23.
                    </p>
                  )}
                </div>

                {/* Schedule */}
                <div className="rounded-2xl bg-white border border-[#E5E7EB] overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#F3F4F6] flex items-center gap-2 text-xs font-semibold text-[#111827]">
                    <CalendarClock className="h-4 w-4 text-[#0E2A1F]" />
                    Picnic Schedule
                  </div>
                  <div className="divide-y divide-[#F3F4F6]">
                    {data.stages.map((stage) => {
                      const isActive =
                        stage.stageKey === data.event.activeStageKey;
                      return (
                        <div
                          key={stage.id}
                          className={`px-4 py-3 flex items-center justify-between gap-2 ${
                            isActive
                              ? "bg-[#0E2A1F] text-white"
                              : "text-[#111827]"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-sm truncate">
                              {stage.title}
                            </p>
                            <p
                              className={`text-xs truncate ${
                                isActive ? "text-emerald-300" : "text-[#6B7280]"
                              }`}
                            >
                              {stage.subtitle}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-medium">
                            {stage.scheduledTime}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Recap (shown once awards/closing begins or points exist) */}
                {(data.event.activeStageKey === "awards" ||
                  data.event.activeStageKey === "closing" ||
                  (data.event.activeStageKey !== "before_arrival" &&
                    (data.leaderboard.teams.some((t) => t.points > 0) ||
                      data.leaderboard.individuals.some((p) => p.points > 0)))) && (
                  <TimeCapsuleRecap data={data} />
                )}

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full h-11 rounded-xl bg-white border border-[#E5E7EB] hover:bg-neutral-50 text-[#4B5563] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Home Modals (RSVP Sheet, Mission Modal, Pay Token Modal) */}
      {isClient &&
        createPortal(
          <AnimatePresence>
            {activeModal && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setActiveModal(null)}
                className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
              >
                <motion.div
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", stiffness: 360, damping: 34 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-[430px] rounded-t-3xl sm:rounded-2xl bg-white text-[#111827] p-5 pb-8 max-h-[88dvh] overflow-y-auto space-y-4 shadow-xl"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold">
                      {activeModal === "rsvp"
                        ? "RSVP & Fun Fact"
                        : activeModal === "mission"
                        ? "Secret Mission"
                        : "Pay Picnic Token"}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveModal(null)}
                      aria-label="Close modal"
                      className="h-9 w-9 rounded-full bg-[#F4F5F6] hover:bg-[#E5E7EB] flex items-center justify-center cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {activeModal === "rsvp" && (
                    <form onSubmit={handleSaveRsvp} className="space-y-4">
                      {rsvpSaved && <MiniConfettiBurst triggerKey="rsvp-saved" />}
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-[#4B5563]">
                          Are you coming on Dec 23?
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {(
                            [
                              { val: "going", label: "I'm In" },
                              { val: "not_going", label: "Out" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.val}
                              type="button"
                              onClick={() => setRsvpStatus(opt.val)}
                              className={`h-11 rounded-xl text-xs font-semibold transition cursor-pointer border ${
                                rsvpStatus === opt.val
                                  ? "bg-[#0E2A1F] text-white border-[#0E2A1F]"
                                  : "bg-[#F4F5F6] text-[#111827] border-[#E5E7EB]"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="modal-fun-fact"
                          className="text-xs font-medium text-[#4B5563] flex items-center justify-between gap-2"
                        >
                          <span>
                            1 secret fun fact (used for Who Said It?)
                            {rsvpStatus === "going" && (
                              <span className="text-red-600 ml-0.5">*</span>
                            )}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#0E2A1F] font-semibold">
                            <Lock className="h-3 w-3" /> Private
                          </span>
                        </label>
                        <textarea
                          id="modal-fun-fact"
                          rows={3}
                          maxLength={280}
                          required={rsvpStatus === "going"}
                          value={funFact}
                          onChange={(e) => {
                            setFunFact(e.target.value);
                            if (rsvpError) setRsvpError("");
                          }}
                          placeholder="Drop 1 secret fact nobody knows about you..."
                          className="w-full rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] p-3 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E2A1F]"
                        />
                        {rsvpError && (
                          <p className="text-xs font-medium text-red-600">
                            {rsvpError}
                          </p>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={savingRsvp}
                        className="w-full h-12 rounded-xl bg-[#0E2A1F] hover:bg-[#163C2D] text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer transition"
                      >
                        {rsvpSaved ? (
                          <>
                            <Check className="h-4 w-4" /> Saved
                          </>
                        ) : savingRsvp ? (
                          "Saving..."
                        ) : (
                          "Save RSVP"
                        )}
                      </button>
                      {rsvpSaved && rsvpStatus === "going" && (
                        <div
                          className="relative flex justify-center overflow-hidden py-1"
                          role="status"
                          aria-live="polite"
                        >
                          <motion.span
                            initial={{ scale: 2.2, opacity: 0, rotate: -10 }}
                            animate={{ scale: 1, opacity: 1, rotate: -3 }}
                            transition={{
                              type: "spring",
                              stiffness: 520,
                              damping: 20,
                            }}
                            className="relative z-10 rounded-lg border-2 border-emerald-700 px-4 py-2 font-display text-sm font-extrabold tracking-[0.12em] text-emerald-800"
                          >
                            CONFIRMED · DEC 23
                          </motion.span>
                          <motion.span
                            aria-hidden="true"
                            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                            animate={{ x: -38, y: -18, opacity: 0, scale: 0.4 }}
                            transition={{ duration: 0.5 }}
                            className="absolute left-1/3 top-1 h-2 w-2 rounded-full bg-emerald-500"
                          />
                          <motion.span
                            aria-hidden="true"
                            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                            animate={{ x: 35, y: -14, opacity: 0, scale: 0.4 }}
                            transition={{ duration: 0.55, delay: 0.04 }}
                            className="absolute right-1/3 top-2 h-1.5 w-1.5 rounded-full bg-[#D6C292]"
                          />
                        </div>
                      )}
                    </form>
                  )}

                  {activeModal === "mission" && (
                    data.self.missionsUnlocked ? (
                      <SecretMissionCard
                        nickname={data.self.nickname}
                        secretMission={data.self.secretMission}
                        missionCompleted={data.self.missionCompleted}
                        missionsUnlocked={data.self.missionsUnlocked}
                        onToggleComplete={handleToggleMission}
                      />
                    ) : (
                      <motion.div
                        animate={{ x: [0, -7, 7, -5, 5, -2, 2, 0] }}
                        transition={{ duration: 0.55, ease: "easeInOut" }}
                        className="rounded-2xl border border-[#E5E7EB] bg-[#F8F6F1] p-5 text-center space-y-3"
                      >
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#0E2A1F] text-[#D6C292]">
                          <Lock className="h-5 w-5" />
                        </div>
                        <p className="font-display text-sm font-bold text-[#0E2A1F]">
                          Mission sealed
                        </p>
                        <p className="text-sm leading-relaxed text-[#4B5563]">
                          Nice try, {firstName} — this only unlocks when you scan
                          the QR at Ndubuisi Kanu Park.
                        </p>
                      </motion.div>
                    )
                  )}

                  {activeModal === "pay" && (
                    <ContributionAccountCard
                      embedded
                      bankName={data.event.contributionBankName}
                      accountNumber={data.event.contributionAccountNumber}
                      accountName={data.event.contributionAccountName}
                      amountNote={data.event.contributionAmountNote}
                    />
                  )}
                </motion.div>
              </motion.div>
            )}
            {announcementSheetOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setAnnouncementSheetOpen(false)}
                className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
              >
                <motion.section
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="announcement-history-title"
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", stiffness: 360, damping: 34 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-[430px] rounded-t-3xl sm:rounded-2xl bg-white text-[#111827] p-5 pb-8 max-h-[86dvh] flex flex-col gap-4 shadow-xl"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-[#6B7280]">
                        Host updates
                      </p>
                      <h2
                        id="announcement-history-title"
                        className="font-display text-lg font-bold"
                      >
                        Announcements
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAnnouncementSheetOpen(false)}
                      aria-label="Close announcements"
                      className="h-9 w-9 rounded-full bg-[#F4F5F6] hover:bg-[#E5E7EB] flex items-center justify-center"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="overflow-y-auto space-y-2">
                    {data.announcements.length > 0 ? (
                      data.announcements.map((announcement) => (
                        <article
                          key={announcement.id}
                          className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-semibold">
                              {announcement.title}
                            </h3>
                            {announcement.isPinned && (
                              <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                                Pinned
                              </span>
                            )}
                          </div>
                          <p className="text-xs leading-relaxed text-[#4B5563]">
                            {announcement.body}
                          </p>
                        </article>
                      ))
                    ) : (
                      <p className="rounded-xl bg-[#F4F5F6] px-4 py-6 text-center text-sm text-[#6B7280]">
                        No announcements yet.
                      </p>
                    )}
                  </div>
                </motion.section>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Clean Warm Bottom Tab Bar */}
      <nav
        aria-label="Guest Navigation"
        className="fixed bottom-0 inset-x-0 z-40 bg-[#FFFEFA]/95 backdrop-blur-sm border-t border-[#E7E3DA] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto max-w-[430px] grid grid-cols-5 px-2 py-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <motion.button
                key={item.key}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setTab(item.key)}
                className={`relative min-h-12 rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition cursor-pointer ${
                  active
                    ? "text-[#0E2A1F] font-semibold"
                    : "text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="guest-nav-indicator"
                    transition={{ type: "spring", stiffness: 420, damping: 30 }}
                    className="absolute inset-x-1.5 inset-y-0.5 rounded-xl bg-emerald-50/90 border border-emerald-200/60 -z-10"
                  />
                )}
                <span className="relative">
                  <Icon className="h-[18px] w-[18px]" />
                  {item.key === "games" && data.activeGame && (
                    <span
                      aria-label="Game is live"
                      className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-[#FFFEFA] animate-pulse"
                    />
                  )}
                </span>
                <span>{item.label}</span>
              </motion.button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
