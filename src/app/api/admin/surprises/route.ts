import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const createSurpriseSchema = z.object({
  title: z.string().trim().min(1).max(100),
  prompt: z.string().trim().min(1).max(400),
  category: z.enum(["icebreaker", "swap", "mystery", "music", "challenge"]),
  targetType: z.enum(["all", "random_guest", "random_pair"]),
  scheduledFor: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createSurpriseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Title and prompt are required." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  const surprise = await repo.createSurprise(
    auth.admin.displayName,
    parsed.data
  );
  return NextResponse.json({ ok: true, surprise }, { status: 201 });
}
