import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const createPollSchema = z.object({
  question: z.string().trim().min(2).max(200),
  options: z.array(z.string().trim().min(1).max(100)).min(2).max(8),
  hideResultsUntilClosed: z.boolean().optional().default(true),
});

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createPollSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Poll question and at least 2 options are required." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  await repo.createPoll(auth.admin.displayName, parsed.data);
  return NextResponse.json({ ok: true }, { status: 201 });
}
