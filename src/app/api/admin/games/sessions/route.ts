import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const sessionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("start"),
    gameId: z.string().min(1),
    autoPilot: z.boolean().optional(),
  }),
  z.object({ action: z.literal("next_prompt") }),
  z.object({ action: z.literal("prev_prompt") }),
  z.object({
    action: z.literal("edit_prompt"),
    customPromptText: z.string().trim().min(1).max(280),
    customOptionA: z.string().max(140).optional(),
    customOptionB: z.string().max(140).optional(),
  }),
  z.object({ action: z.literal("set_spotlight"), guestId: z.string().min(1) }),
  z.object({
    action: z.literal("reveal_round"),
    correctChoice: z.string().max(80).optional(),
    autoAwardPoints: z.boolean().optional(),
  }),
  z.object({ action: z.literal("hide_round") }),
  z.object({ action: z.literal("deal_roles") }),
  z.object({ action: z.literal("set_autopilot"), autoPilot: z.boolean() }),
  z.object({
    action: z.literal("complete"),
    winnerSummary: z.string().max(200).optional(),
  }),
]);

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = sessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid game session command." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  try {
    await repo.mutateGameSession(auth.admin.displayName, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Game action failed." },
      { status: 400 }
    );
  }
}
