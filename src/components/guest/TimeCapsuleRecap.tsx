"use client";

import { Camera, ExternalLink, Music, Trophy } from "lucide-react";
import type { GuestDashboardDTO } from "@/lib/types";

export function TimeCapsuleRecap({ data }: { data: GuestDashboardDTO }) {
  const winningTeam = data.leaderboard.teams[0] ?? null;
  const revealedAwards = data.awards.filter(
    (a) => a.isRevealed && a.winnerName
  );
  const topSongs = data.playlist.approvedSongs.slice(0, 5);

  return (
    <div className="rounded-2xl bg-white border border-[#E5E7EB] text-[#111827] overflow-hidden">
      <div className="bg-[#0E2A1F] text-white p-4 space-y-1">
        <p className="text-xs font-medium text-emerald-300">
          Dec 23, 2026 · Ndubuisi Kanu Park
        </p>
        <h2 className="font-display text-lg font-bold tracking-tight">
          Flux Babies Recap
        </h2>
        <p className="text-xs text-white/75">
          Highlights, winners, and songs from the picnic.
        </p>
      </div>

      <div className="p-4 space-y-4">
        {winningTeam && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-[#0E2A1F] p-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-emerald-700">
                Top Team
              </p>
              <p className="font-display text-base font-bold">
                {winningTeam.name}
              </p>
            </div>
            <div className="text-right">
              <Trophy className="h-4 w-4 ml-auto text-emerald-700" />
              <p className="font-mono text-xs font-bold">
                {winningTeam.points} pts
              </p>
            </div>
          </div>
        )}

        {revealedAwards.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#6B7280]">
              Award Winners
            </p>
            <div className="rounded-xl bg-[#F4F5F6] divide-y divide-[#E5E7EB]">
              {revealedAwards.map((a) => (
                <div
                  key={a.id}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-[#4B5563] truncate">{a.title}</span>
                  <span className="font-semibold text-[#0E2A1F] shrink-0">
                    {a.winnerName}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {topSongs.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#6B7280] flex items-center gap-1.5">
                <Music className="h-3.5 w-3.5 text-[#0E2A1F]" />
                Top Songs
              </p>
              {data.event.spotifyPlaylistUrl && (
                <a
                  href={data.event.spotifyPlaylistUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-[#0E2A1F] hover:underline"
                >
                  Spotify
                </a>
              )}
            </div>
            <div className="rounded-xl bg-[#F4F5F6] divide-y divide-[#E5E7EB]">
              {topSongs.map((s, idx) => (
                <div
                  key={s.id}
                  className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate font-medium text-[#111827]">
                    <span className="font-mono text-[#9CA3AF] mr-2">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    {s.title} — {s.artist}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {data.event.sharedAlbumUrl && (
          <a
            href={data.event.sharedAlbumUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full h-11 rounded-xl bg-[#0E2A1F] hover:bg-[#163C2D] text-white font-semibold text-xs px-4 inline-flex items-center justify-center gap-2 transition"
          >
            <Camera className="h-4 w-4" />
            Open Shared Photo Album
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </div>
  );
}
