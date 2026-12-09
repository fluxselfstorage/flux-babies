import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const teamsSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("generate_draft"),
    teamCount: z.number().int().min(2).max(4),
  }),
  z.object({ action: z.literal("reroll_unlocked") }),
  z.object({ action: z.literal("toggle_lock"), guestId: z.string().min(1) }),
  z.object({
    action: z.literal("rename_team"),
    teamId: z.string().min(1),
    name: z.string().trim().min(1).max(40),
  }),
  z.object({
    action: z.literal("drop_latecomer"),
    guestId: z.string().min(1),
  }),
  z.object({ action: z.literal("reveal") }),
  z.object({ action: z.literal("hide") }),
]);

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = teamsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid team action." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  try {
    await repo.mutateTeams(auth.admin.displayName, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update teams." },
      { status: 400 }
    );
  }
}
