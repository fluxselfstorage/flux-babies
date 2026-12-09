import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const missionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("generate_drafts") }),
  z.object({ action: z.literal("reroll_unlocked_drafts") }),
  z.object({ action: z.literal("toggle_lock"), guestId: z.string().min(1) }),
  z.object({ action: z.literal("reveal_drafts") }),
  z.object({
    action: z.literal("add_pool_item"),
    pool: z.enum(["mission", "nickname"]),
    text: z.string().trim().min(2).max(240),
  }),
  z.object({
    action: z.literal("delete_pool_item"),
    pool: z.enum(["mission", "nickname"]),
    itemId: z.string().min(1),
  }),
]);

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = missionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid mission action." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  await repo.mutateMissions(auth.admin.displayName, parsed.data);
  return NextResponse.json({ ok: true });
}
