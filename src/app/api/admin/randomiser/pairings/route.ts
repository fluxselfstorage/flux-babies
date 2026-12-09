import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const pairingsSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("generate_draft"),
    groupSize: z.number().int().min(2).max(6),
    label: z.string().max(60).optional(),
  }),
  z.object({ action: z.literal("reroll") }),
  z.object({ action: z.literal("reveal"), roundId: z.string().optional() }),
  z.object({ action: z.literal("hide"), roundId: z.string().optional() }),
]);

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = pairingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid pairing action." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  try {
    await repo.mutatePairings(auth.admin.displayName, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update pairings." },
      { status: 400 }
    );
  }
}
