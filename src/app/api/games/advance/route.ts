import { NextResponse } from "next/server";
import { z } from "zod";
import { getGuestSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";

const schema = z.object({
  sessionId: z.string().min(1).max(120),
  roundNumber: z.number().int().min(1),
  phase: z.enum(["voting", "revealed", "last_shot", "mafia", "charades", "trivia"]),
});

export async function POST(req: Request) {
  const session = await getGuestSession();
  if (!session) {
    return NextResponse.json(
      { error: "Guest authentication required." },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid round state payload is required." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  const res = await repo.advanceGameRound(
    session.guestId,
    parsed.data,
    session.sessionVersion
  );
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json({
    ok: true,
    noop: Boolean(res.noop),
    actionTaken: res.actionTaken ?? null,
  });
}
