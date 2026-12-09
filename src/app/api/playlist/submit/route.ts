import { NextResponse } from "next/server";
import { z } from "zod";
import { requireGuest } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const songSchema = z.object({
  title: z.string().trim().min(1, "Track title is required").max(120),
  artist: z.string().trim().min(1, "Artist name is required").max(120),
  category: z.enum(["arrival", "food", "games", "throwbacks", "wind_down"]),
  spotifyUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .default("")
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("https://open.spotify.com/") ||
        val.startsWith("https://spotify.link/") ||
        val.startsWith("spotify:track:"),
      "If provided, link must be a valid Spotify URL"
    ),
  spotifyTrackId: z.string().trim().max(40).optional().default(""),
  artworkUrl: z
    .string()
    .trim()
    .max(400)
    .optional()
    .default("")
    .refine(
      (val) => val === "" || val.startsWith("https://"),
      "Artwork URL must use https://"
    ),
});

export async function POST(req: Request) {
  const auth = await requireGuest();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = songSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid song submission." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  const res = await repo.submitSong(auth.guest.id, parsed.data);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }

  return NextResponse.json({ ok: true, id: res.id }, { status: 201 });
}
