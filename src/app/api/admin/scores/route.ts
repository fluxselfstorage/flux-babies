import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const scoreSchema = z
  .object({
    teamId: z.string().optional(),
    guestId: z.string().optional(),
    points: z.number().int().min(-100).max(500),
    note: z.string().trim().min(1).max(160),
    sessionId: z.string().optional(),
  })
  .refine((d) => Boolean(d.teamId || d.guestId), {
    message: "Select a team or guest to score.",
  });

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = scoreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid score entry." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  await repo.awardScore(auth.admin.displayName, parsed.data);
  return NextResponse.json({ ok: true }, { status: 201 });
}
