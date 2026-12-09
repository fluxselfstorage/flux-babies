import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const stageKeyEnum = z.enum([
  "before_arrival",
  "check_in",
  "introductions",
  "food",
  "team_reveal",
  "games",
  "awards",
  "closing",
]);

const patchSchema = z.object({
  activeStageKey: stageKeyEnum.optional(),
  checkInOpen: z.boolean().optional(),
  screenDownActive: z.boolean().optional(),
  screenDownTitle: z.string().max(100).optional(),
  screenDownInstructions: z.string().max(300).optional(),
  playlistSubmissionsOpen: z.boolean().optional(),
  maxSongsPerGuest: z.number().int().min(1).max(25).optional(),
  spotifyPlaylistUrl: z.string().max(300).optional(),
  dressCode: z.string().max(200).optional(),
  contributionBankName: z.string().max(80).optional(),
  contributionAccountNumber: z.string().max(30).optional(),
  contributionAccountName: z.string().max(100).optional(),
  contributionAmountNote: z.string().max(160).optional(),
  parkSpotNote: z.string().max(300).optional(),
  parkSpotMapUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .refine(
      (v) => v === undefined || v === "" || v.startsWith("https://"),
      "Spot map link must start with https://"
    ),
  bringChecklist: z.array(z.string().trim().min(1).max(120)).max(12).optional(),
  sharedAlbumUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .refine(
      (v) => v === undefined || v === "" || v.startsWith("https://"),
      "Shared album link must start with https://"
    ),
  includeSpicyPrompts: z.boolean().optional(),
  leaderboardVisible: z.boolean().optional(),
  awardsVotingOpen: z.boolean().optional(),
  regenerateGateCode: z.boolean().optional(),
  stageUpdate: z
    .object({
      stageKey: stageKeyEnum,
      title: z.string().max(80).optional(),
      subtitle: z.string().max(100).optional(),
      instructions: z.string().max(400).optional(),
      scheduledTime: z.string().max(50).optional(),
    })
    .optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid event update." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  const event = await repo.updateEvent(auth.admin.displayName, parsed.data);
  return NextResponse.json({ ok: true, event });
}
