"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Disc3,
  ExternalLink,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { shuffleArray } from "@/lib/randomiser";
import { canonicalSpotifyTrackUrl, parseSpotifyTrackId } from "@/lib/spotify";
import type { AdminDashboardDTO } from "@/lib/types";
import {
  BTN_DESTRUCTIVE,
  BTN_ICON_DESTRUCTIVE,
  BTN_ICON_SECONDARY,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLS,
  INPUT_CLS,
  LABEL_CLS,
} from "@/components/admin/AdminUi";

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
          message: `Synced and shuffled ${json.syncedCount} approved tracks into Spotify.`,
        });
      } else {
        setSyncNotice({
          ok: false,
          message:
            json.message ??
            "Could not auto-sync Spotify. Use Copy Shuffled Links below instead.",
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
        message: "No approved songs have Spotify links to copy yet.",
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
      message: `Copied ${urls.length} shuffled Spotify links — paste directly into your Spotify playlist.`,
    });
    setTimeout(() => setCopiedLinks(false), 2600);
  }

  return (
    <div className="space-y-5">
      {/* Pending Approval Queue */}
      <section className={`${CARD_CLS} space-y-4`}>
        <div>
          <h2 className="font-display text-base font-bold text-neutral-900">
            Pending Approval ({pendingSongs.length})
          </h2>
          <p className="text-xs text-neutral-500">
            New songs submitted by guests appear here first before showing on
            the picnic playlist.
          </p>
        </div>

        {pendingSongs.length === 0 ? (
          <p className="text-xs text-neutral-500">
            All caught up — no pending songs right now.
          </p>
        ) : (
          <div className="divide-y divide-neutral-100 border-t border-neutral-100">
            {pendingSongs.map((song) => (
              <div
                key={song.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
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
                    <div className="h-10 w-10 rounded-lg bg-[#F4F5F6] flex items-center justify-center shrink-0">
                      <Disc3 className="h-4 w-4 text-neutral-500" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-neutral-900 truncate">
                      {song.title} — {song.artist}
                    </p>
                    <p className="text-xs text-neutral-500">
                      Submitted by{" "}
                      <strong className="text-neutral-700">
                        {song.submittedByName}
                      </strong>{" "}
                      · {song.category}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleModerate(song.id, "approved")}
                    className={`${BTN_PRIMARY} h-9 px-3 text-xs`}
                  >
                    <Check className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleModerate(song.id, "rejected")}
                    className={`${BTN_DESTRUCTIVE} h-9 px-3 text-xs`}
                  >
                    <X className="h-3.5 w-3.5" /> Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Approved Songs + Copy Shuffled Links */}
      <section className={`${CARD_CLS} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-neutral-900">
              Approved Songs ({approvedSongs.length})
            </h3>
            <p className="text-xs text-neutral-500">
              Submitter names stay hidden from guests.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={approvedSongs.length === 0}
              onClick={() => void handleCopyShuffledLinks()}
              className={BTN_PRIMARY}
            >
              {copiedLinks ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copiedLinks ? "Copied Links" : "Copy Shuffled Links"}
            </button>
            <button
              type="button"
              disabled={syncing || approvedSongs.length === 0}
              onClick={() => void handleSyncSpotify()}
              className={BTN_SECONDARY}
            >
              <RefreshCw
                className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`}
              />
              {syncing ? "Syncing..." : "Sync to Spotify"}
            </button>
          </div>
        </div>

        {syncNotice && (
          <div
            className={`rounded-xl px-4 py-3 text-xs font-medium border ${
              syncNotice.ok
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-amber-50 border-amber-200 text-amber-900"
            }`}
          >
            {syncNotice.message}
          </div>
        )}

        <div className="divide-y divide-neutral-100 border-t border-neutral-100">
          {approvedSongs.map((song) => (
            <div
              key={song.id}
              className="py-3 flex items-center justify-between gap-3"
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
                  <div className="h-10 w-10 rounded-lg bg-[#F4F5F6] flex items-center justify-center shrink-0">
                    <Disc3 className="h-4 w-4 text-neutral-500" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-neutral-900 truncate">
                    {song.title} — {song.artist}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {song.category} · Picked by{" "}
                    <strong className="text-neutral-700">
                      {song.submittedByName}
                    </strong>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {song.spotifyUrl && (
                  <a
                    href={song.spotifyUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${song.title} on Spotify`}
                    className={BTN_ICON_SECONDARY}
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
                  className={BTN_ICON_DESTRUCTIVE}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Spotify Settings */}
      <form onSubmit={handleSaveSettings} className={`${CARD_CLS} space-y-4`}>
        <div>
          <h3 className="font-display text-base font-bold text-neutral-900">
            Playlist Settings
          </h3>
          <p className="text-xs text-neutral-500">
            Configure the embedded Spotify playlist and per-guest song limit.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label htmlFor="playlist-spotify-url" className={LABEL_CLS}>
              Spotify Playlist URL
            </label>
            <input
              id="playlist-spotify-url"
              type="url"
              value={spotifyUrl}
              onChange={(e) => setSpotifyUrl(e.target.value)}
              placeholder="https://open.spotify.com/playlist/..."
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label htmlFor="playlist-max-songs" className={LABEL_CLS}>
              Max Songs per Guest
            </label>
            <input
              id="playlist-max-songs"
              type="number"
              min={1}
              max={25}
              value={maxSongs}
              onChange={(e) => setMaxSongs(e.target.value)}
              className={INPUT_CLS}
            />
          </div>
        </div>

        <button type="submit" disabled={saving} className={BTN_PRIMARY}>
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </form>
    </div>
  );
}
