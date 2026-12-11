import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { shuffleArray } from "@/lib/randomiser";
import { parseSpotifyPlaylistId, parseSpotifyTrackId } from "@/lib/spotify";

export async function POST() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN?.trim();

  const repo = getRepository();
  const dashboard = await repo.getAdminDashboard(auth.admin);
  const rawEnvPlaylist = process.env.SPOTIFY_PLAYLIST_ID?.trim() ?? "";
  const playlistId =
    parseSpotifyPlaylistId(rawEnvPlaylist) ||
    rawEnvPlaylist ||
    parseSpotifyPlaylistId(dashboard.event.spotifyPlaylistUrl) ||
    "";

  if (!clientId || !clientSecret || !refreshToken || !playlistId) {
    return NextResponse.json({
      ok: false,
      configured: false,
      message:
        "Spotify API credentials aren't configured in .env yet (SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN, SPOTIFY_PLAYLIST_ID). Use 'Copy Shuffled Spotify Links' to paste straight into Spotify Desktop in 2 seconds!",
    });
  }

  const trackIds = dashboard.songs
    .filter((s) => s.status === "approved")
    .map((s) => s.spotifyTrackId || parseSpotifyTrackId(s.spotifyUrl) || "")
    .filter((id): id is string => Boolean(id));

  if (trackIds.length === 0) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        message: "No approved tracks have Spotify track links yet.",
      },
      { status: 400 }
    );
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
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          message:
            "Spotify token refresh failed. Check SPOTIFY_REFRESH_TOKEN or use 'Copy Shuffled Spotify Links'.",
        },
        { status: 502 }
      );
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    const accessToken = tokenJson.access_token;
    if (!accessToken) {
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          message: "Spotify did not return an access token.",
        },
        { status: 502 }
      );
    }

    const shuffledUris = shuffleArray(Array.from(new Set(trackIds))).map(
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
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          message: `Spotify rejected the playlist update (${replaceRes.status}). Ensure the token owner owns or collaborates on this playlist.${errDetail ? ` (${errDetail.slice(0, 140)})` : ""}`,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      configured: true,
      syncedCount: firstBatch.length,
      playlistId,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        message:
          "Could not reach Spotify right now — use 'Copy Shuffled Spotify Links' as backup.",
      },
      { status: 502 }
    );
  }
}
