"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ExternalLink,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Music,
  RotateCcw,
  Shuffle,
  Users,
} from "lucide-react";
import { useLiveEventSync } from "@/hooks/useLiveEventSync";
import type { AdminDashboardDTO } from "@/lib/types";
import { BTN_SECONDARY } from "@/components/admin/AdminUi";
import { LiveControlPanel } from "@/components/admin/LiveControlPanel";
import { SurprisePanel } from "@/components/admin/SurprisePanel";
import { GuestsQrPanel } from "@/components/admin/GuestsQrPanel";
import { RandomiserPanel } from "@/components/admin/RandomiserPanel";
import { PlaylistModPanel } from "@/components/admin/PlaylistModPanel";
import { GamesRunnerPanel } from "@/components/admin/GamesRunnerPanel";
import { PollsAwardsPanel } from "@/components/admin/PollsAwardsPanel";

type HostTab = "overview" | "guests" | "teams" | "games" | "playlist";
type GamesSubTab = "runner" | "surprises" | "polls";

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

  const [tab, setTab] = useState<HostTab>("overview");
  const [gamesSubTab, setGamesSubTab] = useState<GamesSubTab>("runner");
  const [resetEpoch, setResetEpoch] = useState(0);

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
    setResetEpoch((n) => n + 1);
  }

  const tabs: Array<{
    key: HostTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "guests", label: "Guests", icon: Users },
    { key: "teams", label: "Teams & Pairs", icon: Shuffle },
    { key: "games", label: "Games & Polls", icon: Gamepad2 },
    {
      key: "playlist",
      label: "Playlist",
      icon: Music,
      badge: pendingSongsCount || undefined,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F5F6] text-neutral-900">
      {/* Calm Sticky Host Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-neutral-200 no-print">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-3.5 pb-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-lg font-bold tracking-tight text-neutral-900">
              Flux Babies · Host
            </h1>
            {data.mode === "demo" && (
              <span className="rounded-full bg-amber-50 border border-amber-200 text-amber-800 px-2.5 py-0.5 text-[11px] font-medium">
                Demo Mode
              </span>
            )}
            {!isOnline && (
              <span className="rounded-full bg-red-50 border border-red-200 text-red-700 px-2.5 py-0.5 text-[11px] font-medium">
                Offline
              </span>
            )}
            <span className="hidden sm:inline text-xs text-neutral-500">
              · {checkedInCount}/{data.guests.length} at park
            </span>
          </div>

          <div className="flex items-center gap-2">
            {data.mode === "demo" && (
              <button
                type="button"
                onClick={handleDemoReset}
                className={`${BTN_SECONDARY} h-9 px-3 text-xs`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo
              </button>
            )}
            <Link
              href="/"
              target="_blank"
              className={`${BTN_SECONDARY} h-9 px-3 text-xs`}
            >
              Guest App <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className={`${BTN_SECONDARY} h-9 px-3 text-xs`}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* 5 Clean Navigation Tabs */}
        <div className="mx-auto max-w-5xl px-4 sm:px-6 flex gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`shrink-0 px-3.5 py-2.5 text-sm font-medium inline-flex items-center gap-2 border-b-2 transition cursor-pointer ${
                  active
                    ? "border-[#0E2A1F] text-[#0E2A1F]"
                    : "border-transparent text-neutral-500 hover:text-neutral-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
                {t.badge !== undefined && (
                  <span className="rounded-full bg-[#0E2A1F] text-white px-1.5 py-0.5 text-[10px] font-semibold leading-none">
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-6">
        {tab === "overview" && (
          <LiveControlPanel
            key={resetEpoch}
            data={data}
            onRefresh={refresh}
          />
        )}

        {tab === "guests" && <GuestsQrPanel data={data} onRefresh={refresh} />}

        {tab === "teams" && <RandomiserPanel data={data} onRefresh={refresh} />}

        {tab === "games" && (
          <div className="space-y-5">
            <div className="inline-flex rounded-xl bg-white border border-neutral-200 p-1 gap-1">
              {(
                [
                  { key: "runner", label: "Game Runner" },
                  { key: "surprises", label: "Surprise Drop" },
                  { key: "polls", label: "Polls & Awards" },
                ] as const
              ).map((sub) => (
                <button
                  key={sub.key}
                  type="button"
                  onClick={() => setGamesSubTab(sub.key)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    gamesSubTab === sub.key
                      ? "bg-[#0E2A1F] text-white"
                      : "text-neutral-600 hover:text-neutral-900"
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {gamesSubTab === "runner" && (
              <GamesRunnerPanel data={data} onRefresh={refresh} />
            )}
            {gamesSubTab === "surprises" && (
              <SurprisePanel data={data} onRefresh={refresh} />
            )}
            {gamesSubTab === "polls" && (
              <PollsAwardsPanel data={data} onRefresh={refresh} />
            )}
          </div>
        )}

        {tab === "playlist" && (
          <PlaylistModPanel data={data} onRefresh={refresh} />
        )}
      </main>
    </div>
  );
}
