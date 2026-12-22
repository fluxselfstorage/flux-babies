import { NextResponse } from "next/server";
import { z } from "zod";
import { getGuestSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";

const schema = z.object({
  choice: z.string().trim().min(1).max(80),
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
      { error: "Valid choice is required." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  const res = await repo.submitGameResponse(
    session.guestId,
    parsed.data.choice,
    session.sessionVersion
  );
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true });
}
