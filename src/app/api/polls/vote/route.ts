import { NextResponse } from "next/server";
import { z } from "zod";
import { requireGuest } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const schema = z.object({
  pollId: z.string().min(1),
  optionId: z.string().min(1),
});

export async function POST(req: Request) {
  const auth = await requireGuest();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Poll and option IDs are required." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  const res = await repo.submitPollVote(
    auth.guest.id,
    parsed.data.pollId,
    parsed.data.optionId
  );
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true });
}
