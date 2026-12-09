"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  Award,
  ExternalLink,
  Gamepad2,
  LogOut,
  Music,
  Radio,
  RotateCcw,
  Shuffle,
  Sparkles,
  Users,
} from "lucide-react";
import { useLiveEventSync } from "@/hooks/useLiveEventSync";
import type { AdminDashboardDTO } from "@/lib/types";
import { LiveControlPanel } from "@/components/admin/LiveControlPanel";
import { SurprisePanel } from "@/components/admin/SurprisePanel";
import { GuestsQrPanel } from "@/components/admin/GuestsQrPanel";
import { RandomiserPanel } from "@/components/admin/RandomiserPanel";
import { PlaylistModPanel } from "@/components/admin/PlaylistModPanel";
import { GamesRunnerPanel } from "@/components/admin/GamesRunnerPanel";
import { PollsAwardsPanel } from "@/components/admin/PollsAwardsPanel";

type AdminTab =
  | "live"
  | "games"
  | "polls"
  | "surprises"
  | "guests"
  | "randomiser"
  | "playlist"
  | "logs";

export function AdminControlRoom({
  initialData,
}: {
  initialData: AdminDashboardDTO;
}) {
  const router = useRouter();
  const { data, isOnline, refresh } = useLiveEventSync({
    endpoint: "/api/admin/state",
    initialData,
    onUnauthorized: () => {
      router.replace("/admin/login");
      router.refresh();
    },
  });

  const [tab, setTab] = useState<AdminTab>("live");

  const pendingSongsCount = data.songs.filter(
    (s) => s.status === "pending"
  ).length;
  const checkedInCount = data.guests.filter((g) => Boolean(g.checkedInAt)).length;

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  async function handleDemoReset() {
    await fetch("/api/admin/demo/reset", { method: "POST" });
    await refresh();
  }

  const tabs: Array<{
    key: AdminTab;
    label: string;
    icon: typeof Radio;
    badge?: number;
  }> = [
    { key: "live", label: "Live Control", icon: Radio },
    { key: "games", label: "Games", icon: Gamepad2 },
    { key: "polls", label: "Polls & Awards", icon: Award },
    { key: "surprises", label: "Surprises", icon: Sparkles },
    { key: "guests", label: "Guests & QR", icon: Users },
    { key: "randomiser", label: "Randomiser", icon: Shuffle },
    {
      key: "playlist",
      label: "Playlist",
      icon: Music,
      badge: pendingSongsCount || undefined,
    },
    { key: "logs", label: "Activity", icon: Activity },
  ];

  return (
    <div className="min-h-screen bg-[#0E2A1F] text-[#F7F5EE]">
      {/* Top Status Bar */}
      <header className="sticky top-0 z-30 bg-[#091C14]/95 backdrop-blur-md border-b border-white/10 no-print">
        <div className="mx-auto max-w-6xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-extrabold">
                  Flux Babies Control Room
                </span>
                <span className="rounded-full bg-[#BEF264] text-[#091C14] px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase">
                  {data.mode === "demo" ? "Demo Mode" : "Live Supabase"}
                </span>
              </div>
              <p className="text-xs text-[#F7F5EE]/70">
                Organiser: {data.admin.displayName} · {checkedInCount}/
                {data.guests.length} at park ·{" "}
                {isOnline ? "Synced" : "Offline"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="min-h-10 rounded-xl bg-[#143B2B] border border-white/10 px-3.5 text-xs font-semibold text-[#BEF264] inline-flex items-center gap-1.5"
            >
              Guest View <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-10 rounded-xl bg-white/10 hover:bg-white/15 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="mx-auto max-w-6xl px-4 pb-2.5 flex gap-2 overflow-x-auto no-scrollbar sm:flex-wrap">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`shrink-0 min-h-10 rounded-xl px-3.5 text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer ${
                  active
                    ? "bg-[#BEF264] text-[#091C14]"
                    : "bg-[#143B2B] text-[#F7F5EE]/80 hover:text-[#F7F5EE]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
                {t.badge !== undefined && (
                  <span className="rounded-full bg-[#091C14] text-[#BEF264] px-1.5 py-0.5 text-[10px] font-mono">
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {tab === "live" && (
          <LiveControlPanel data={data} onRefresh={refresh} />
        )}
        {tab === "games" && (
          <GamesRunnerPanel data={data} onRefresh={refresh} />
        )}
        {tab === "polls" && (
          <PollsAwardsPanel data={data} onRefresh={refresh} />
        )}
        {tab === "surprises" && (
          <SurprisePanel data={data} onRefresh={refresh} />
        )}
        {tab === "guests" && (
          <GuestsQrPanel data={data} onRefresh={refresh} />
        )}
        {tab === "randomiser" && (
          <RandomiserPanel data={data} onRefresh={refresh} />
        )}
        {tab === "playlist" && (
          <PlaylistModPanel data={data} onRefresh={refresh} />
        )}
        {tab === "logs" && (
          <div className="space-y-4">
            {data.mode === "demo" && (
              <div className="rounded-3xl bg-[#143B2B] border border-[#BEF264]/30 p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-display font-bold text-base">
                    Demo Mode Reset
                  </p>
                  <p className="text-xs text-[#F7F5EE]/75">
                    Restore the original 11 crew members, songs, and Before
                    Arrival stage.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDemoReset}
                  className="min-h-11 rounded-2xl bg-[#BEF264] text-[#091C14] font-display font-bold text-xs px-4 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset Demo State
                </button>
              </div>
            )}

            <div className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-3">
              <h2 className="font-display text-xl font-extrabold">
                Activity Audit Log
              </h2>
              <div className="space-y-2">
                {data.activityLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-2xl bg-white border border-[#EAE5D9] px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-bold">{log.actorName}</span>{" "}
                      <span className="text-[#4B5563]">· {log.action}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[#4B5563]">
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
