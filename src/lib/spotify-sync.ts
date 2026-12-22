import "server-only";
import { shuffleArray } from "@/lib/randomiser";
import { parseSpotifyPlaylistId } from "@/lib/spotify";

export function isSpotifySyncConfigured(): boolean {
  return Boolean(
    process.env.SPOTIFY_CLIENT_ID?.trim() &&
      process.env.SPOTIFY_CLIENT_SECRET?.trim() &&
      process.env.SPOTIFY_REFRESH_TOKEN?.trim()
  );
}

export interface SpotifySyncResult {
  ok: boolean;
  configured: boolean;
  status: number;
  message?: string;
  syncedCount?: number;
  playlistId?: string;
}

export async function syncTracksToSpotifyPlaylist(
  trackIds: string[],
  fallbackPlaylistUrl = ""
): Promise<SpotifySyncResult> {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN?.trim();

  const rawEnvPlaylist = process.env.SPOTIFY_PLAYLIST_ID?.trim() ?? "";
  const playlistId =
    parseSpotifyPlaylistId(rawEnvPlaylist) ||
    rawEnvPlaylist ||
    parseSpotifyPlaylistId(fallbackPlaylistUrl) ||
    "";

  if (!clientId || !clientSecret || !refreshToken || !playlistId) {
    return {
      ok: false,
      configured: false,
      status: 200,
      message:
        "Spotify API credentials aren't configured in .env yet (SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN, SPOTIFY_PLAYLIST_ID). Use 'Copy Shuffled Spotify Links' to paste straight into Spotify Desktop in 2 seconds!",
    };
  }

  const cleanTrackIds = Array.from(
    new Set(trackIds.map((id) => id.trim()).filter(Boolean))
  );

  if (cleanTrackIds.length === 0) {
    return {
      ok: false,
      configured: true,
      status: 400,
      message: "No approved tracks have Spotify track links yet.",
    };
  }

  try {
    const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString(
      "base64"
    );
    const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!tokenRes.ok) {
      return {
        ok: false,
        configured: true,
        status: 502,
        message:
          "Spotify token refresh failed. Check SPOTIFY_REFRESH_TOKEN or use 'Copy Shuffled Spotify Links'.",
      };
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    const accessToken = tokenJson.access_token;
    if (!accessToken) {
      return {
        ok: false,
        configured: true,
        status: 502,
        message: "Spotify did not return an access token.",
      };
    }

    const shuffledUris = shuffleArray(cleanTrackIds).map(
      (id) => `spotify:track:${id}`
    );

    const firstBatch = shuffledUris.slice(0, 100);
    const replaceRes = await fetch(
      `https://api.spotify.com/v1/playlists/${encodeURIComponent(playlistId)}/items`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ uris: firstBatch }),
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!replaceRes.ok) {
      const errDetail = await replaceRes.text().catch(() => "");
      return {
        ok: false,
        configured: true,
        status: 502,
        message: `Spotify rejected the playlist update (${replaceRes.status}). Ensure the token owner owns or collaborates on this playlist.${errDetail ? ` (${errDetail.slice(0, 140)})` : ""}`,
      };
    }

    return {
      ok: true,
      configured: true,
      status: 200,
      syncedCount: firstBatch.length,
      playlistId,
    };
  } catch {
    return {
      ok: false,
      configured: true,
      status: 502,
      message:
        "Could not reach Spotify right now — use 'Copy Shuffled Spotify Links' as backup.",
    };
  }
}
