import { after, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import {
  isSpotifySyncConfigured,
  syncTracksToSpotifyPlaylist,
} from "@/lib/spotify-sync";

const modSchema = z.object({
  status: z.enum(["pending", "approved", "rejected"]),
});

function scheduleSpotifySync(repo: ReturnType<typeof getRepository>) {
  if (!isSpotifySyncConfigured()) return;
  after(async () => {
    try {
      const payload = await repo.getApprovedSpotifySyncPayload();
      await syncTracksToSpotifyPlaylist(payload.trackIds, payload.playlistUrl);
    } catch {
      // Best-effort non-blocking Spotify sync
    }
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = modSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid song status required." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const repo = getRepository();
  await repo.moderateSong(auth.admin.displayName, id, parsed.data.status);
  scheduleSpotifySync(repo);
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const repo = getRepository();
  await repo.deleteSong(auth.admin.displayName, id);
  scheduleSpotifySync(repo);
  return NextResponse.json({ ok: true });
}
