"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Clock,
  Disc3,
  ExternalLink,
  Link2,
  Lock,
  Music,
  Plus,
  X,
} from "lucide-react";
import { getSpotifyPlaylistEmbedUrl, parseSpotifyTrackId } from "@/lib/spotify";
import type { GuestDashboardDTO, SongCategory } from "@/lib/types";

const CATEGORIES: Array<{ key: SongCategory | "all"; label: string }> = [
  { key: "all", label: "All" },
  { key: "arrival", label: "Arrival" },
  { key: "food", label: "Food" },
  { key: "games", label: "Games" },
  { key: "throwbacks", label: "Throwbacks" },
  { key: "wind_down", label: "Wind-Down" },
];

const CATEGORY_LABEL: Record<SongCategory, string> = {
  arrival: "Arrival",
  food: "Food",
  games: "Games",
  throwbacks: "Throwback",
  wind_down: "Wind-Down",
};

export function PlaylistTab({
  data,
  onRefresh,
}: {
  data: GuestDashboardDTO;
  onRefresh: () => Promise<void>;
}) {
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [filter, setFilter] = useState<SongCategory | "all">("all");
  const [sheetOpen, setSheetOpen] = useState(false);

  const [spotifyUrl, setSpotifyUrl] = useState("");
  const [spotifyTrackId, setSpotifyTrackId] = useState("");
  const [artworkUrl, setArtworkUrl] = useState("");
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [category, setCategory] = useState<SongCategory>("arrival");
  const [manualOpen, setManualOpen] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [resolveNote, setResolveNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");

  const embedUrl = useMemo(
    () => getSpotifyPlaylistEmbedUrl(data.event.spotifyPlaylistUrl),
    [data.event.spotifyPlaylistUrl]
  );

  const filteredSongs = useMemo(() => {
    if (filter === "all") return data.playlist.approvedSongs;
    return data.playlist.approvedSongs.filter((s) => s.category === filter);
  }, [data.playlist.approvedSongs, filter]);

  function resetSheetForm() {
    setSpotifyUrl("");
    setSpotifyTrackId("");
    setArtworkUrl("");
    setTitle("");
    setArtist("");
    setCategory("arrival");
    setManualOpen(false);
    setResolveNote("");
    setError("");
  }

  async function resolveSpotifyLink(rawUrl: string) {
    const clean = rawUrl.trim();
    if (!clean) return;
    if (!parseSpotifyTrackId(clean)) {
      setError(
        "Paste a valid Spotify track link (e.g. https://open.spotify.com/track/...)."
      );
      return;
    }

    setError("");
    setResolveNote("");
    setResolving(true);
    try {
      const res = await fetch("/api/playlist/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: clean }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not inspect Spotify link.");
        setManualOpen(true);
        return;
      }

      setSpotifyTrackId(json.spotifyTrackId ?? "");
      if (json.spotifyUrl) setSpotifyUrl(json.spotifyUrl);
      if (json.artworkUrl) setArtworkUrl(json.artworkUrl);
      if (json.title) setTitle(json.title);
      if (json.artist) setArtist(json.artist);

      if (!json.title || !json.artist) {
        setManualOpen(true);
      }
      if (json.message) {
        setResolveNote(json.message);
      }
    } catch {
      setManualOpen(true);
      setResolveNote(
        "Spotify lookup timed out — enter Song Title and Artist below."
      );
    } finally {
      setResolving(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) {
      setManualOpen(true);
      setError("Song title and artist are required.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/playlist/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          artist: artist.trim(),
          category,
          spotifyUrl: spotifyUrl.trim(),
          spotifyTrackId: spotifyTrackId.trim(),
          artworkUrl: artworkUrl.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not add song.");
        return;
      }
      resetSheetForm();
      setSheetOpen(false);
      setToast("Song submitted! Waiting for host approval.");
      setTimeout(() => setToast(""), 3500);
      await onRefresh();
    } catch {
      setError("Network error while adding song.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="rounded-2xl bg-[#0E2A1F] p-5 text-white space-y-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold tracking-tight">
              Picnic Playlist
            </h2>
            <p className="text-xs text-white/75 leading-relaxed">
              Add up to {data.event.maxSongsPerGuest} songs you love (
              {data.playlist.remainingQuota} left). Nobody knows who picked
              what.
            </p>
          </div>
          <span className="rounded-full bg-white/12 px-2.5 py-1 text-xs font-semibold text-white shrink-0 tabular-nums">
            {data.playlist.approvedSongs.length} songs
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {data.event.playlistSubmissionsOpen && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              disabled={data.playlist.remainingQuota <= 0}
              onClick={() => {
                resetSheetForm();
                setSheetOpen(true);
              }}
              className="flex-1 h-11 rounded-xl bg-white text-[#0E2A1F] hover:bg-neutral-100 font-semibold text-sm px-4 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer transition"
            >
              <Plus className="h-4 w-4" />
              {data.playlist.remainingQuota > 0
                ? "Add a Song"
                : `All ${data.event.maxSongsPerGuest} Songs Added`}
            </motion.button>
          )}
          {data.event.spotifyPlaylistUrl && (
            <a
              href={data.event.spotifyPlaylistUrl}
              target="_blank"
              rel="noreferrer"
              className="h-11 rounded-xl bg-white/12 hover:bg-white/20 text-white font-semibold text-xs px-4 flex items-center justify-center gap-1.5 transition"
            >
              Spotify
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {toast && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 text-xs font-semibold flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* Official Embedded Spotify Player */}
      {embedUrl && (
        <div className="rounded-2xl bg-white border border-[#E5E7EB] overflow-hidden p-2">
          <iframe
            title="Flux Babies Spotify Playlist"
            src={embedUrl}
            width="100%"
            height="152"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="rounded-xl border-0"
          />
        </div>
      )}

      {/* Guest's Own Picks */}
      {data.playlist.mySubmissions.length > 0 && (
        <div className="rounded-2xl bg-white border border-[#E5E7EB] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#0E2A1F]" />
              Your secret picks
            </p>
            <span className="text-[11px] text-[#6B7280]">Only you see this</span>
          </div>
          <div className="space-y-2">
            {data.playlist.mySubmissions.map((s) => (
              <div
                key={s.id}
                className="rounded-xl bg-[#F4F5F6] px-3 py-2.5 flex items-center justify-between gap-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {s.artworkUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={s.artworkUrl}
                      alt={s.title}
                      className="h-9 w-9 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <div className="h-9 w-9 rounded-lg bg-[#0E2A1F]/10 text-[#0E2A1F] flex items-center justify-center shrink-0">
                      <Music className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-[#111827] truncate">
                      {s.title}
                    </p>
                    <p className="text-[#6B7280] truncate">{s.artist}</p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold flex items-center gap-1 ${
                    s.status === "approved"
                      ? "bg-emerald-50 text-emerald-700"
                      : s.status === "pending"
                      ? "bg-amber-50 text-amber-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {s.status === "pending" ? (
                    <Clock className="h-3 w-3" />
                  ) : s.status === "approved" ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <X className="h-3 w-3" />
                  )}
                  {s.status === "approved"
                    ? "Approved"
                    : s.status === "pending"
                    ? "Pending"
                    : "Declined"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setFilter(c.key)}
            className={`shrink-0 h-8 rounded-full px-3.5 text-xs font-medium transition cursor-pointer ${
              filter === c.key
                ? "bg-[#0E2A1F] text-white"
                : "bg-white text-[#4B5563] border border-[#E5E7EB] hover:bg-neutral-50"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Anonymous Playlist */}
      {filteredSongs.length > 0 ? (
        <div className="rounded-2xl bg-white border border-[#E5E7EB] divide-y divide-[#F3F4F6] overflow-hidden">
          {filteredSongs.map((song, idx) => (
            <div
              key={song.id}
              className="px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <span className="font-mono text-xs font-semibold text-[#9CA3AF] tabular-nums w-5 shrink-0">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                {song.artworkUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={song.artworkUrl}
                    alt={song.title}
                    className="h-10 w-10 rounded-lg object-cover shrink-0 border border-[#E5E7EB]"
                  />
                ) : (
                  <div className="h-10 w-10 rounded-lg bg-[#F4F5F6] text-[#0E2A1F] flex items-center justify-center shrink-0">
                    <Disc3 className="h-4 w-4" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm text-[#111827] truncate leading-snug">
                    {song.title}
                  </p>
                  <div className="flex items-center gap-1.5 text-xs text-[#6B7280] mt-0.5">
                    <span className="truncate">{song.artist}</span>
                    <span>·</span>
                    <span className="shrink-0">
                      {CATEGORY_LABEL[song.category]}
                    </span>
                    {song.isMine && (
                      <span className="rounded-full bg-emerald-50 text-emerald-700 px-1.5 py-0.5 text-[10px] font-semibold shrink-0">
                        Yours
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {song.spotifyUrl && (
                <a
                  href={song.spotifyUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open ${song.title} on Spotify`}
                  className="shrink-0 h-9 w-9 rounded-xl bg-[#F4F5F6] hover:bg-[#E5E7EB] text-[#111827] flex items-center justify-center transition"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-[#E5E7EB] p-6 text-center text-sm text-[#6B7280]">
          No songs in this vibe yet. Tap &ldquo;+ Add a Song&rdquo; to kick it
          off.
        </div>
      )}

      {/* Add Song Bottom Sheet */}
      {isClient &&
        createPortal(
          <AnimatePresence>
            {sheetOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSheetOpen(false)}
                className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
              >
                <motion.div
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", stiffness: 360, damping: 34 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-[430px] rounded-t-3xl sm:rounded-2xl bg-white text-[#111827] p-5 pb-8 max-h-[90dvh] overflow-y-auto space-y-4 shadow-xl"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-[#6B7280]">
                        {data.playlist.remainingQuota} left · stays anonymous
                      </p>
                      <h3 className="font-display text-lg font-bold">
                        Add a Song
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSheetOpen(false)}
                      aria-label="Close song form"
                      className="h-9 w-9 rounded-full bg-[#F4F5F6] hover:bg-[#E5E7EB] flex items-center justify-center cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-3.5">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="song-spotify"
                        className="block text-xs font-medium text-[#4B5563]"
                      >
                        Spotify Track Link
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" />
                          <input
                            id="song-spotify"
                            type="url"
                            value={spotifyUrl}
                            onChange={(e) => {
                              const next = e.target.value;
                              setSpotifyUrl(next);
                              if (parseSpotifyTrackId(next)) {
                                void resolveSpotifyLink(next);
                              }
                            }}
                            placeholder="https://open.spotify.com/track/..."
                            className="w-full h-11 rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] pl-9 pr-3 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E2A1F]"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={resolving || !spotifyUrl.trim()}
                          onClick={() => void resolveSpotifyLink(spotifyUrl)}
                          className="shrink-0 h-11 rounded-xl bg-[#0E2A1F] text-white px-3.5 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          {resolving ? "..." : "Fetch"}
                        </button>
                      </div>
                    </div>

                    {/* Clean Track Preview Card (No Sparkles / No Auto-Detected Badge) */}
                    {(title || artworkUrl) && (
                      <div className="rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] p-3 flex items-center gap-3">
                        {artworkUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={artworkUrl}
                            alt={title || "Song artwork"}
                            className="h-12 w-12 rounded-lg object-cover shrink-0"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-lg bg-[#0E2A1F]/10 text-[#0E2A1F] flex items-center justify-center shrink-0">
                            <Music className="h-5 w-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sm text-[#111827] truncate">
                            {title || "Song Ready"}
                          </p>
                          <p className="text-xs text-[#6B7280] truncate">
                            {artist || "Enter artist below"}
                          </p>
                        </div>
                      </div>
                    )}

                    {resolveNote && (
                      <p className="rounded-xl bg-[#F4F5F6] px-3 py-2 text-xs text-[#4B5563]">
                        {resolveNote}
                      </p>
                    )}

                    <div className="space-y-1.5">
                      <label
                        htmlFor="song-cat"
                        className="block text-xs font-medium text-[#4B5563]"
                      >
                        Moment
                      </label>
                      <select
                        id="song-cat"
                        value={category}
                        onChange={(e) =>
                          setCategory(e.target.value as SongCategory)
                        }
                        className="w-full h-11 rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] px-3.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E2A1F]"
                      >
                        <option value="arrival">Arrival &amp; Warm-Up</option>
                        <option value="food">Food &amp; Chill</option>
                        <option value="games">Games &amp; Energy</option>
                        <option value="throwbacks">Throwbacks</option>
                        <option value="wind_down">Wind-Down</option>
                      </select>
                    </div>

                    {!manualOpen ? (
                      <button
                        type="button"
                        onClick={() => setManualOpen(true)}
                        className="text-xs font-semibold text-[#0E2A1F] hover:underline cursor-pointer"
                      >
                        Type or edit song title &amp; artist manually
                      </button>
                    ) : (
                      <div className="space-y-3 pt-1">
                        <div className="space-y-1.5">
                          <label
                            htmlFor="song-title"
                            className="block text-xs font-medium text-[#4B5563]"
                          >
                            Song Title
                          </label>
                          <input
                            id="song-title"
                            required
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g. Essence"
                            className="w-full h-11 rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] px-3.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E2A1F]"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="song-artist"
                            className="block text-xs font-medium text-[#4B5563]"
                          >
                            Artist
                          </label>
                          <input
                            id="song-artist"
                            required
                            value={artist}
                            onChange={(e) => setArtist(e.target.value)}
                            placeholder="e.g. Wizkid ft. Tems"
                            className="w-full h-11 rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] px-3.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E2A1F]"
                          />
                        </div>
                      </div>
                    )}

                    {error && (
                      <p className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                        {error}
                      </p>
                    )}

                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.98 }}
                      disabled={submitting || resolving}
                      className="w-full h-12 rounded-xl bg-[#0E2A1F] hover:bg-[#163C2D] text-white font-semibold text-sm disabled:opacity-50 cursor-pointer transition"
                    >
                      {submitting ? "Adding..." : "Add to Playlist"}
                    </motion.button>
                  </form>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
