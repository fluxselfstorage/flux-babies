import { NextResponse } from "next/server";
import { z } from "zod";
import { requireGuest } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const schema = z.object({
  awardId: z.string().min(1),
  nomineeGuestId: z.string().min(1),
});

export async function POST(req: Request) {
  const auth = await requireGuest();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Award ID and nominee are required." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  const res = await repo.submitAwardVote(
    auth.guest.id,
    parsed.data.awardId,
    parsed.data.nomineeGuestId
  );
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true });
}
