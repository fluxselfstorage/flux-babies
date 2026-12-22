"use client";

import { useState } from "react";
import { Camera, Check, ExternalLink, MessageSquareQuote, Music, Share2, Trophy } from "lucide-react";
import type { GuestDashboardDTO } from "@/lib/types";

export function TimeCapsuleRecap({ data }: { data: GuestDashboardDTO }) {
  const [copied, setCopied] = useState(false);

  const myTeam = data.revealedTeams.find((t) =>
    t.members.some((m) => m.guestId === data.self.id)
  );
  const myTeamScore = myTeam
    ? data.leaderboard.teams.find((t) => t.teamId === myTeam.id)?.points ?? 0
    : null;
  const mySoloPoints =
    data.leaderboard.individuals.find((p) => p.guestId === data.self.id)
      ?.points ?? 0;
  const topTeamCandidate = data.leaderboard.teams[0] ?? null;
  const winningTeam =
    topTeamCandidate && topTeamCandidate.points > 0 ? topTeamCandidate : null;
  const revealedAwards = data.awards.filter(
    (a) => a.isRevealed && a.winnerName
  );
  const topQuotes = data.parkQuotes.slice(0, 3);
  const topSongs = data.playlist.approvedSongs.slice(0, 5);

  async function handleShare() {
    const lines = [
      `Flux Babies Wrapped · Dec 23, 2026`,
      `Ndubuisi Kanu Park, Ikeja`,
      data.self.nickname ? `Alias: ${data.self.nickname}` : "",
      myTeam ? `Team: ${myTeam.name} (${myTeamScore ?? 0} pts)` : "",
      mySoloPoints > 0 ? `Solo Points: ${mySoloPoints} pts` : "",
      winningTeam ? `Winning Team: ${winningTeam.name}` : "",
      `Playlist: ${data.playlist.approvedSongs.length} secret drops`,
      topQuotes[0] ? `Quote of the Day: "${topQuotes[0].quoteText}" — ${topQuotes[0].saidBy}` : "",
    ].filter(Boolean);
    const text = lines.join("\n");

    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: "Flux Babies Wrapped", text });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2400);
      }
    } catch {
      // User dismissed share sheet or clipboard unavailable — do not show false success
    }
  }

  return (
    <div className="rounded-2xl bg-white border border-[#E5E7EB] text-[#111827] overflow-hidden shadow-xs">
      <div className="bg-[#0E2A1F] text-white p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-emerald-300">
              Dec 23, 2026 · Ndubuisi Kanu Park
            </p>
            <h2 className="font-display text-xl font-extrabold tracking-tight">
              Flux Babies Wrapped
            </h2>
          </div>
          <span className="rounded-full bg-white/12 px-2.5 py-1 text-[10px] font-mono text-emerald-200">
            FB·26
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className="rounded-xl bg-white/10 px-3 py-2.5">
            <p className="text-[10px] uppercase tracking-wider text-white/65">
              Your Alias
            </p>
            <p className="font-display text-sm font-bold truncate mt-0.5">
              {data.self.nickname || "Sealed"}
            </p>
          </div>
          <div className="rounded-xl bg-white/10 px-3 py-2.5">
            <p className="text-[10px] uppercase tracking-wider text-white/65">
              Solo Points
            </p>
            <p className="font-mono text-sm font-bold text-emerald-300 mt-0.5">
              {mySoloPoints} pts
            </p>
          </div>
        </div>

        {myTeam && (
          <div className="rounded-xl bg-white/10 px-3 py-2 flex items-center justify-between text-xs">
            <span className="font-medium text-white/85">
              Squad: <strong className="text-white">{myTeam.name}</strong>
            </span>
            <span className="font-mono font-bold text-emerald-300">
              {myTeamScore ?? 0} pts
            </span>
          </div>
        )}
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

        {topQuotes.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#6B7280] flex items-center gap-1.5">
              <MessageSquareQuote className="h-3.5 w-3.5 text-[#0E2A1F]" />
              Best Park Quotes
            </p>
            <div className="rounded-xl bg-[#F4F5F6] divide-y divide-[#E5E7EB]">
              {topQuotes.map((q) => (
                <div key={q.id} className="px-3.5 py-2.5 space-y-0.5 text-xs">
                  <p className="font-medium text-[#111827] leading-snug">
                    “{q.quoteText}”
                  </p>
                  <p className="text-[11px] text-[#6B7280]">— {q.saidBy}</p>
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
                Playlist ({data.playlist.approvedSongs.length} drops)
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

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => void handleShare()}
            className="w-full h-11 rounded-xl bg-[#0E2A1F] hover:bg-[#163C2D] text-white font-semibold text-xs px-4 inline-flex items-center justify-center gap-2 cursor-pointer transition"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copied Wrapped Summary!
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                Share / Copy My Recap
              </>
            )}
          </button>
          {data.event.sharedAlbumUrl && (
            <a
              href={data.event.sharedAlbumUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full h-10 rounded-xl bg-[#F4F5F6] hover:bg-[#E5E7EB] text-[#0E2A1F] font-semibold text-xs px-4 inline-flex items-center justify-center gap-2 transition"
            >
              <Camera className="h-4 w-4" />
              Open Shared Photo Album
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
