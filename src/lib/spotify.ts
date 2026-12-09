/**
 * Spotify URL/URI parsing, embed URL builders, and oEmbed title/artist helpers.
 */

const BASE62_ID_RE = /^[A-Za-z0-9]{22}$/;

export function parseSpotifyTrackId(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;

  if (raw.startsWith("spotify:track:")) {
    const id = raw.slice("spotify:track:".length).split(/[?:]/)[0]?.trim() ?? "";
    return BASE62_ID_RE.test(id) ? id : null;
  }

  try {
    const parsed = new URL(raw);
    if (
      parsed.hostname !== "open.spotify.com" &&
      parsed.hostname !== "play.spotify.com"
    ) {
      return null;
    }
    const parts = parsed.pathname.split("/").filter(Boolean);
    const trackIdx = parts.indexOf("track");
    if (trackIdx === -1 || trackIdx + 1 >= parts.length) return null;
    const id = parts[trackIdx + 1];
    return BASE62_ID_RE.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function canonicalSpotifyTrackUrl(trackId: string): string {
  return `https://open.spotify.com/track/${trackId}`;
}

export function parseSpotifyPlaylistId(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;

  if (raw.startsWith("spotify:playlist:")) {
    const id =
      raw.slice("spotify:playlist:".length).split(/[?:]/)[0]?.trim() ?? "";
    return BASE62_ID_RE.test(id) ? id : null;
  }

  try {
    const parsed = new URL(raw);
    if (
      parsed.hostname !== "open.spotify.com" &&
      parsed.hostname !== "play.spotify.com"
    ) {
      return null;
    }
    const parts = parsed.pathname.split("/").filter(Boolean);
    const idx = parts.indexOf("playlist");
    if (idx === -1 || idx + 1 >= parts.length) return null;
    const id = parts[idx + 1];
    return BASE62_ID_RE.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function getSpotifyPlaylistEmbedUrl(url: string): string | null {
  const id = parseSpotifyPlaylistId(url);
  if (!id) return null;
  return `https://open.spotify.com/embed/playlist/${id}?theme=0`;
}

export function getSpotifyTrackEmbedUrl(trackIdOrUrl: string): string | null {
  const trimmed = trackIdOrUrl.trim();
  const id = BASE62_ID_RE.test(trimmed)
    ? trimmed
    : parseSpotifyTrackId(trimmed);
  if (!id) return null;
  return `https://open.spotify.com/embed/track/${id}?theme=0`;
}

export function parseSpotifyOEmbedTitle(
  rawTitle: string,
  authorName?: string
): { title: string; artist: string } {
  const cleanTitle = rawTitle.trim();
  const cleanAuthor = (authorName ?? "").trim();

  if (cleanAuthor) {
    return { title: cleanTitle, artist: cleanAuthor };
  }

  const songAndLyricsMatch = cleanTitle.match(
    /^(.+?)\s+-\s+song(?:\s+and\s+lyrics)?\s+by\s+(.+?)(?:\s*\|\s*Spotify)?$/i
  );
  if (songAndLyricsMatch) {
    return {
      title: songAndLyricsMatch[1].trim(),
      artist: songAndLyricsMatch[2].trim(),
    };
  }

  const byMatch = cleanTitle.match(/^(.+?)\s+by\s+(.+)$/i);
  if (byMatch) {
    return {
      title: byMatch[1].trim(),
      artist: byMatch[2].trim(),
    };
  }

  return { title: cleanTitle, artist: "" };
}
