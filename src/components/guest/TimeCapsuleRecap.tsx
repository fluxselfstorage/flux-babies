"use client";

import { Camera, ExternalLink, Music, Quote, Trophy } from "lucide-react";
import type { GuestDashboardDTO } from "@/lib/types";

export function TimeCapsuleRecap({ data }: { data: GuestDashboardDTO }) {
  const winningTeam = data.leaderboard.teams[0] ?? null;
  const revealedAwards = data.awards.filter(
    (a) => a.isRevealed && a.winnerName
  );
  const topSongs = data.playlist.approvedSongs.slice(0, 5);
  const topQuotes = data.parkQuotes.slice(0, 4);

  return (
    <div className="rounded-2xl bg-[#0B2118] border-2 border-[#C8F558] text-[#F4F0E6] overflow-hidden">
      <div className="p-5 border-b border-white/15 space-y-1.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C8F558]">
          DEC 23, 2026 // NDUBUISI KANU PARK
        </p>
        <h2 className="font-display text-2xl font-extrabold tracking-tight">
          Flux Babies Time Capsule
        </h2>
        <p className="text-xs text-[#F4F0E6]/75">
          Everything we played, shouted, voted, and laughed about today.
        </p>
      </div>

      <div className="p-5 space-y-5">
        {/* Winning Squad */}
        {winningTeam && (
          <div className="rounded-xl bg-[#C8F558] text-[#0B2118] p-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider">
                PICNIC CHAMPIONS
              </p>
              <p className="font-display text-xl font-extrabold">
                {winningTeam.name}
              </p>
            </div>
            <div className="text-right">
              <Trophy className="h-5 w-5 ml-auto" />
              <p className="font-mono text-xs font-extrabold">
                {winningTeam.points} pts
              </p>
            </div>
          </div>
        )}

        {/* Revealed Awards */}
        {revealedAwards.length > 0 && (
          <div className="space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8F558]">
              AWARD WINNERS
            </p>
            <div className="rounded-xl bg-[#143B2B] divide-y divide-white/10">
              {revealedAwards.map((a) => (
                <div
                  key={a.id}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-[#F4F0E6]/80 truncate">{a.title}</span>
                  <span className="font-bold text-[#C8F558] shrink-0">
                    {a.winnerName}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top Soundtrack */}
        {topSongs.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8F558] flex items-center gap-1.5">
                <Music className="h-3.5 w-3.5" />
                TOP SOUNDTRACK
              </p>
              {data.event.spotifyPlaylistUrl && (
                <a
                  href={data.event.spotifyPlaylistUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[10px] underline text-[#C8F558]"
                >
                  Spotify
                </a>
              )}
            </div>
            <div className="rounded-xl bg-[#F4F0E6] text-[#111827] divide-y divide-[#111827]/10">
              {topSongs.map((s, idx) => (
                <div
                  key={s.id}
                  className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate font-semibold">
                    <span className="font-mono text-[#4B5563] mr-2">
                      0{idx + 1}
                    </span>
                    {s.title} — {s.artist}
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase text-[#143B2B] shrink-0">
                    {s.category.replace("_", " ")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Overheard Highlights */}
        {topQuotes.length > 0 && (
          <div className="space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8F558] flex items-center gap-1.5">
              <Quote className="h-3.5 w-3.5" />
              OVERHEARD HIGHLIGHTS
            </p>
            <div className="space-y-2">
              {topQuotes.map((q) => (
                <div
                  key={q.id}
                  className="rounded-xl bg-[#143B2B] px-3.5 py-2.5 text-xs space-y-1"
                >
                  <p className="font-semibold italic">
                    &ldquo;{q.quoteText}&rdquo;
                  </p>
                  <p className="font-mono text-[10px] text-[#C8F558]">
                    — {q.saidBy}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Shared Drive Photo Dump CTA */}
        {data.event.sharedAlbumUrl && (
          <a
            href={data.event.sharedAlbumUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full min-h-12 rounded-xl bg-[#C8F558] text-[#0B2118] font-display font-extrabold text-sm px-4 inline-flex items-center justify-center gap-2"
          >
            <Camera className="h-4 w-4" />
            Open Shared Google Drive Photo Album
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </div>
    </div>
  );
}
