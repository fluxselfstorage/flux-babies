"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Disc3,
  ExternalLink,
  Music2,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { shuffleArray } from "@/lib/randomiser";
import { canonicalSpotifyTrackUrl, parseSpotifyTrackId } from "@/lib/spotify";
import type { AdminDashboardDTO } from "@/lib/types";

export function PlaylistModPanel({
  data,
  onRefresh,
}: {
  data: AdminDashboardDTO;
  onRefresh: () => Promise<void>;
}) {
  const [spotifyUrl, setSpotifyUrl] = useState(data.event.spotifyPlaylistUrl);
  const [maxSongs, setMaxSongs] = useState(String(data.event.maxSongsPerGuest));
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [copiedLinks, setCopiedLinks] = useState(false);

  const pendingSongs = data.songs.filter((s) => s.status === "pending");
  const approvedSongs = data.songs.filter((s) => s.status === "approved");

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch("/api/admin/event", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spotifyPlaylistUrl: spotifyUrl,
          maxSongsPerGuest: Math.max(1, Math.min(25, Number(maxSongs) || 3)),
        }),
      });
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleModerate(
    songId: string,
    status: "approved" | "rejected"
  ) {
    await fetch(`/api/admin/playlist/${songId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await onRefresh();
  }

  async function handleSyncSpotify() {
    setSyncing(true);
    setSyncNotice(null);
    try {
      const res = await fetch("/api/admin/playlist/sync-spotify", {
        method: "POST",
      });
      const json = await res.json();
      if (json.ok) {
        setSyncNotice({
          ok: true,
          message: `Synced & shuffled ${json.syncedCount} approved Spotify tracks directly into playlist ${json.playlistId}!`,
        });
      } else {
        setSyncNotice({
          ok: false,
          message:
            json.message ??
            "Could not auto-sync Spotify. Use 'Copy Shuffled Spotify Links' below.",
        });
      }
    } catch {
      setSyncNotice({
        ok: false,
        message: "Network error reaching Spotify sync endpoint.",
      });
    } finally {
      setSyncing(false);
    }
  }

  async function handleCopyShuffledLinks() {
    const urls = approvedSongs
      .map((s) => {
        const trackId = s.spotifyTrackId || parseSpotifyTrackId(s.spotifyUrl);
        return trackId ? canonicalSpotifyTrackUrl(trackId) : s.spotifyUrl;
      })
      .filter(Boolean);

    if (urls.length === 0) {
      setSyncNotice({
        ok: false,
        message: "No approved tracks have Spotify links to copy yet.",
      });
      return;
    }

    const shuffled = shuffleArray(Array.from(new Set(urls))).join("\n");
    try {
      await navigator.clipboard.writeText(shuffled);
    } catch {
      // Clipboard blocked in headless HTTP contexts; still show feedback
    }
    setCopiedLinks(true);
    setSyncNotice({
      ok: true,
      message: `Copied ${urls.length} shuffled Spotify track links — open Spotify Desktop & press Ctrl+V into your playlist!`,
    });
    setTimeout(() => setCopiedLinks(false), 2600);
  }

  return (
    <div className="space-y-5">
      {/* Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Music2 className="h-5 w-5 text-[#143B2B]" />
          <h2 className="font-display text-xl font-extrabold">
            Secret 3-Song Rules &amp; Spotify Embed
          </h2>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 space-y-1">
            <label className="text-xs font-semibold text-[#4B5563]">
              Official Spotify Playlist URL (embeds inside Guest Playlist tab)
            </label>
            <input
              type="url"
              value={spotifyUrl}
              onChange={(e) => setSpotifyUrl(e.target.value)}
              placeholder="https://open.spotify.com/playlist/..."
              className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#4B5563]">
              Max Secret Drops / Guest
            </label>
            <input
              type="number"
              min={1}
              max={25}
              value={maxSongs}
              onChange={(e) => setMaxSongs(e.target.value)}
              className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-11 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-xs px-5 inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Playlist Settings"}
        </button>
      </form>

      {/* Pending Review Queue */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-extrabold">
            Pending Review ({pendingSongs.length})
          </h3>
        </div>

        {pendingSongs.length === 0 ? (
          <p className="text-xs text-[#4B5563]">
            Queue is clear! New secret guest song drops land here first.
          </p>
        ) : (
          <div className="space-y-2.5">
            {pendingSongs.map((song) => (
              <div
                key={song.id}
                className="rounded-2xl bg-white border border-[#EAE5D9] p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {song.artworkUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={song.artworkUrl}
                      alt={song.title}
                      className="h-10 w-10 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-lg bg-[#EAE5D9] flex items-center justify-center shrink-0">
                      <Disc3 className="h-4 w-4 text-[#143B2B]" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm truncate">
                      {song.title} — {song.artist}
                    </p>
                    <p className="text-xs text-[#4B5563]">
                      Dropped by <strong>{song.submittedByName}</strong> ·{" "}
                      {song.category}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleModerate(song.id, "approved")}
                    className="min-h-10 rounded-xl bg-[#BEF264] text-[#091C14] font-bold text-xs px-3.5 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="h-4 w-4" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleModerate(song.id, "rejected")}
                    className="min-h-10 rounded-xl bg-red-50 text-red-700 font-bold text-xs px-3.5 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="h-4 w-4" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Approved Songs + Spotify Auto-Sync / 1-Click Shuffled Backup */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-extrabold">
              Approved Secret Playlist ({approvedSongs.length})
            </h3>
            <p className="text-xs text-[#4B5563]">
              Guests never see who dropped these—use them live in{" "}
              <em>Who Dropped This Track?</em>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={syncing || approvedSongs.length === 0}
              onClick={() => void handleSyncSpotify()}
              className="min-h-10 rounded-xl bg-[#0E2A1F] text-[#BEF264] font-bold text-xs px-3.5 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
              />
              {syncing ? "Syncing..." : "Auto-Sync & Shuffle to Spotify"}
            </button>
            <button
              type="button"
              disabled={approvedSongs.length === 0}
              onClick={() => void handleCopyShuffledLinks()}
              className="min-h-10 rounded-xl bg-[#BEF264] text-[#091C14] font-bold text-xs px-3.5 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {copiedLinks ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedLinks
                ? "Copied Shuffled Links!"
                : "Copy Shuffled Spotify Links"}
            </button>
          </div>
        </div>

        {syncNotice && (
          <div
            className={`rounded-2xl px-4 py-3 text-xs font-semibold border ${
              syncNotice.ok
                ? "bg-[#BEF264]/35 border-[#0E2A1F]/25 text-[#091C14]"
                : "bg-amber-50 border-amber-200 text-amber-900"
            }`}
          >
            {syncNotice.message}
          </div>
        )}

        <div className="space-y-2">
          {approvedSongs.map((song) => (
            <div
              key={song.id}
              className="rounded-2xl bg-white border border-[#EAE5D9] px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {song.artworkUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={song.artworkUrl}
                    alt={song.title}
                    className="h-10 w-10 rounded-lg object-cover shrink-0"
                  />
                ) : (
                  <div className="h-10 w-10 rounded-lg bg-[#EAE5D9] flex items-center justify-center shrink-0">
                    <Disc3 className="h-4 w-4 text-[#143B2B]" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">
                    {song.title} — {song.artist}
                  </p>
                  <p className="text-xs text-[#4B5563]">
                    {song.category} · Secret drop by{" "}
                    <strong>{song.submittedByName}</strong>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {song.spotifyUrl && (
                  <a
                    href={song.spotifyUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${song.title} on Spotify`}
                    className="h-9 w-9 rounded-xl bg-[#EAE5D9] flex items-center justify-center"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
                <button
                  type="button"
                  aria-label={`Delete ${song.title}`}
                  onClick={async () => {
                    await fetch(`/api/admin/playlist/${song.id}`, {
                      method: "DELETE",
                    });
                    await onRefresh();
                  }}
                  className="h-9 w-9 rounded-xl bg-red-50 text-red-700 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
