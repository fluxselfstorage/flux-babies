"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Clock,
  Disc3,
  ExternalLink,
  Link2,
  Lock,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { getSpotifyPlaylistEmbedUrl, parseSpotifyTrackId } from "@/lib/spotify";
import type { GuestDashboardDTO, SongCategory } from "@/lib/types";

const CATEGORIES: Array<{ key: SongCategory | "all"; label: string }> = [
  { key: "all", label: "All Tracks" },
  { key: "arrival", label: "Arrival" },
  { key: "food", label: "Food" },
  { key: "games", label: "Games" },
  { key: "throwbacks", label: "Throwbacks" },
  { key: "wind_down", label: "Wind-Down" },
];

const CATEGORY_LABEL: Record<SongCategory, string> = {
  arrival: "ARRIVAL",
  food: "FOOD",
  games: "GAMES",
  throwbacks: "THROWBACK",
  wind_down: "WIND-DOWN",
};

export function PlaylistTab({
  data,
  onRefresh,
}: {
  data: GuestDashboardDTO;
  onRefresh: () => Promise<void>;
}) {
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
        "Spotify lookup timed out — enter Track Title & Artist manually below."
      );
    } finally {
      setResolving(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) {
      setManualOpen(true);
      setError("Track Title and Artist are required.");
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
        setError(json.error ?? "Could not submit song.");
        return;
      }
      resetSheetForm();
      setSheetOpen(false);
      setToast("Secret drop locked in! Waiting for organiser approval.");
      setTimeout(() => setToast(""), 3500);
      await onRefresh();
    } catch {
      setError("Network error while submitting song.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Editorial Vinyl Sleeve Header */}
      <div className="rounded-2xl bg-[#143B2B] border border-white/15 p-5 text-[#F4F0E6] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8F558] flex items-center gap-1.5">
              <Lock className="h-3 w-3" />
              SECRET SETLIST // ANONYMOUS DROPS
            </p>
            <h2 className="font-display text-2xl font-extrabold tracking-tight mt-0.5">
              Flux Babies Setlist
            </h2>
            <p className="text-xs text-[#F4F0E6]/75 mt-1">
              {data.playlist.remainingQuota} of {data.event.maxSongsPerGuest}{" "}
              secret drops remaining. Submitters stay hidden until we play{" "}
              <em>Who Dropped This Track?</em>
            </p>
          </div>
          <span className="font-mono text-xs font-bold border border-[#C8F558]/40 text-[#C8F558] px-2.5 py-1 rounded shrink-0">
            {data.playlist.approvedSongs.length} TRACKS
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {data.event.playlistSubmissionsOpen && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              disabled={data.playlist.remainingQuota <= 0}
              onClick={() => {
                resetSheetForm();
                setSheetOpen(true);
              }}
              className="flex-1 min-h-12 rounded-xl bg-[#C8F558] text-[#0B2118] font-display font-extrabold text-sm px-4 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {data.playlist.remainingQuota > 0
                ? "Drop Secret Spotify Track"
                : `${data.event.maxSongsPerGuest} Secret Drops Used`}
            </motion.button>
          )}
          {data.event.spotifyPlaylistUrl && (
            <a
              href={data.event.spotifyPlaylistUrl}
              target="_blank"
              rel="noreferrer"
              className="min-h-12 rounded-xl border border-white/20 hover:bg-white/10 text-[#F4F0E6] font-mono font-bold text-xs px-4 flex items-center justify-center gap-2"
            >
              SPOTIFY
              <ExternalLink className="h-3.5 w-3.5 text-[#C8F558]" />
            </a>
          )}
        </div>
      </div>

      {toast && (
        <div className="rounded-xl bg-[#C8F558] text-[#0B2118] px-4 py-3 text-xs font-bold flex items-center gap-2">
          <Check className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Official Embedded Spotify Player */}
      {embedUrl && (
        <div className="rounded-2xl bg-[#0B2118] border border-white/15 overflow-hidden p-2">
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

      {/* Guest's Own 3 Secret Drops */}
      {data.playlist.mySubmissions.length > 0 && (
        <div className="rounded-2xl bg-[#143B2B] border border-[#C8F558]/35 p-4 space-y-2.5 text-[#F4F0E6]">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8F558] flex items-center gap-1.5">
              <Lock className="h-3 w-3" />
              YOUR {data.event.maxSongsPerGuest} SECRET DROPS
            </p>
            <span className="font-mono text-[10px] text-[#F4F0E6]/70">
              ONLY YOU SEE THIS
            </span>
          </div>
          {data.playlist.mySubmissions.map((s) => (
            <div
              key={s.id}
              className="rounded-xl bg-[#0B2118] px-3 py-2.5 flex items-center justify-between gap-2.5 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {s.artworkUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={s.artworkUrl}
                    alt={s.title}
                    className="h-9 w-9 rounded object-cover shrink-0"
                  />
                ) : (
                  <div className="h-9 w-9 rounded bg-[#143B2B] flex items-center justify-center shrink-0">
                    <Disc3 className="h-4 w-4 text-[#C8F558]" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-semibold truncate">{s.title}</p>
                  <p className="text-[#F4F0E6]/65 truncate">{s.artist}</p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-md px-2.5 py-1 font-mono text-[10px] font-bold uppercase flex items-center gap-1 ${
                  s.status === "approved"
                    ? "bg-[#C8F558] text-[#0B2118]"
                    : s.status === "pending"
                    ? "bg-[#C8F558]/20 text-[#C8F558]"
                    : "bg-red-500/20 text-red-200"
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
                  ? "In Review"
                  : "Rejected"}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setFilter(c.key)}
            className={`shrink-0 min-h-9 rounded-lg px-3.5 font-mono text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
              filter === c.key
                ? "bg-[#C8F558] text-[#0B2118]"
                : "bg-[#143B2B] text-[#F4F0E6]/80 border border-white/15"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Anonymous Numbered Crew Setlist (NO submitters, NO voting) */}
      {filteredSongs.length > 0 ? (
        <div className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 divide-y divide-[#111827]/12 overflow-hidden">
          {filteredSongs.map((song, idx) => (
            <motion.div
              key={song.id}
              layout
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              className="px-4 py-3.5 flex items-center justify-between gap-3 bg-[#F4F0E6]"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <span className="font-mono text-sm font-bold text-[#0B2118]/50 tabular-nums shrink-0">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                {song.artworkUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={song.artworkUrl}
                    alt={song.title}
                    className="h-10 w-10 rounded-lg object-cover shrink-0 border border-[#111827]/10"
                  />
                ) : (
                  <div className="h-10 w-10 rounded-lg bg-[#0B2118] text-[#C8F558] flex items-center justify-center shrink-0">
                    <Disc3 className="h-4 w-4" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold tracking-wider text-[#143B2B]">
                      {CATEGORY_LABEL[song.category]}
                    </span>
                    {song.isMine && (
                      <span className="rounded bg-[#0B2118] text-[#C8F558] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase">
                        YOUR DROP
                      </span>
                    )}
                  </div>
                  <p className="font-display font-bold text-base truncate leading-snug">
                    {song.title}
                  </p>
                  <p className="text-xs text-[#4B5563] truncate">
                    {song.artist}
                  </p>
                </div>
              </div>

              {song.spotifyUrl && (
                <a
                  href={song.spotifyUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open ${song.title} on Spotify`}
                  className="shrink-0 h-10 w-10 rounded-xl bg-[#E5DFD0] hover:bg-[#d8d0bc] text-[#0B2118] flex items-center justify-center"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-[#143B2B]/70 border border-white/15 p-6 text-center text-sm text-[#F4F0E6]/75">
          No approved tracks in this slot yet. Drop a secret track!
        </div>
      )}

      {/* Spring-Physics Zero-Typing Spotify Paste Sheet (portaled above iframes/headers) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {sheetOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center"
              >
                <motion.div
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", stiffness: 320, damping: 32 }}
                  className="w-full max-w-[440px] rounded-t-3xl sm:rounded-2xl bg-[#F4F0E6] text-[#111827] p-5 pb-8 max-h-[90vh] overflow-y-auto space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-widest text-[#4B5563]">
                        SECRET DROP ({data.playlist.remainingQuota} LEFT)
                      </p>
                      <h3 className="font-display text-xl font-extrabold">
                        Paste a Spotify Track Link
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSheetOpen(false)}
                      aria-label="Close song form"
                      className="h-10 w-10 rounded-xl bg-[#E5DFD0] flex items-center justify-center cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-3.5">
                    <div className="space-y-1">
                      <label
                        htmlFor="song-spotify"
                        className="text-xs font-semibold text-[#4B5563]"
                      >
                        Spotify Track Link
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4B5563]" />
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
                            className="w-full min-h-12 rounded-xl bg-white border border-[#111827]/15 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2118]"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={resolving || !spotifyUrl.trim()}
                          onClick={() => void resolveSpotifyLink(spotifyUrl)}
                          className="shrink-0 min-h-12 rounded-xl bg-[#0B2118] text-[#C8F558] px-3.5 font-mono text-xs font-bold uppercase disabled:opacity-50 cursor-pointer"
                        >
                          {resolving ? "..." : "Fetch"}
                        </button>
                      </div>
                    </div>

                    {/* Live Track Preview Card */}
                    {(title || artworkUrl) && (
                      <div className="rounded-xl bg-[#0B2118] text-[#F4F0E6] p-3.5 flex items-center gap-3">
                        {artworkUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={artworkUrl}
                            alt={title || "Spotify Track"}
                            className="h-12 w-12 rounded-lg object-cover shrink-0"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-lg bg-[#143B2B] flex items-center justify-center shrink-0">
                            <Disc3 className="h-5 w-5 text-[#C8F558]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-[9px] uppercase tracking-widest text-[#C8F558] flex items-center gap-1">
                            <Sparkles className="h-3 w-3" /> AUTO-DETECTED TRACK
                          </p>
                          <p className="font-display font-bold text-sm truncate">
                            {title || "Track Ready"}
                          </p>
                          <p className="text-xs text-[#F4F0E6]/75 truncate">
                            {artist || "Enter artist below"}
                          </p>
                        </div>
                      </div>
                    )}

                    {resolveNote && (
                      <p className="rounded-xl bg-white border border-[#111827]/15 px-3 py-2 text-xs text-[#4B5563]">
                        {resolveNote}
                      </p>
                    )}

                    <div className="space-y-1">
                      <label
                        htmlFor="song-cat"
                        className="text-xs font-semibold text-[#4B5563]"
                      >
                        Picnic Moment *
                      </label>
                      <select
                        id="song-cat"
                        value={category}
                        onChange={(e) =>
                          setCategory(e.target.value as SongCategory)
                        }
                        className="w-full min-h-12 rounded-xl bg-white border border-[#111827]/15 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2118]"
                      >
                        <option value="arrival">Arrival &amp; Warm-Up</option>
                        <option value="food">Food &amp; Conversation</option>
                        <option value="games">Games &amp; Energy</option>
                        <option value="throwbacks">Throwbacks</option>
                        <option value="wind_down">Wind-Down</option>
                      </select>
                    </div>

                    {!manualOpen ? (
                      <button
                        type="button"
                        onClick={() => setManualOpen(true)}
                        className="text-xs font-mono font-bold underline text-[#143B2B] cursor-pointer"
                      >
                        Enter or edit title &amp; artist manually
                      </button>
                    ) : (
                      <div className="space-y-3 pt-1">
                        <div className="space-y-1">
                          <label
                            htmlFor="song-title"
                            className="text-xs font-semibold text-[#4B5563]"
                          >
                            Track Title *
                          </label>
                          <input
                            id="song-title"
                            required
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g. Unavailable"
                            className="w-full min-h-12 rounded-xl bg-white border border-[#111827]/15 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2118]"
                          />
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor="song-artist"
                            className="text-xs font-semibold text-[#4B5563]"
                          >
                            Artist *
                          </label>
                          <input
                            id="song-artist"
                            required
                            value={artist}
                            onChange={(e) => setArtist(e.target.value)}
                            placeholder="e.g. Davido"
                            className="w-full min-h-12 rounded-xl bg-white border border-[#111827]/15 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2118]"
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
                      whileTap={{ scale: 0.97 }}
                      disabled={submitting || resolving}
                      className="w-full min-h-12 rounded-xl bg-[#0B2118] text-[#C8F558] font-display text-base font-bold disabled:opacity-50 cursor-pointer"
                    >
                      {submitting ? "Dropping..." : "Lock Secret Track"}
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
