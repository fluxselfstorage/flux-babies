import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { syncTracksToSpotifyPlaylist } from "@/lib/spotify-sync";

export async function POST() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const repo = getRepository();
  const payload = await repo.getApprovedSpotifySyncPayload();
  const result = await syncTracksToSpotifyPlaylist(
    payload.trackIds,
    payload.playlistUrl
  );

  return NextResponse.json(
    {
      ok: result.ok,
      configured: result.configured,
      ...(result.message ? { message: result.message } : {}),
      ...(result.syncedCount !== undefined
        ? { syncedCount: result.syncedCount }
        : {}),
      ...(result.playlistId ? { playlistId: result.playlistId } : {}),
    },
    { status: result.status }
  );
}
