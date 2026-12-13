import { NextResponse } from "next/server";
import { z } from "zod";
import { requireGuest } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const rsvpSchema = z.object({
  rsvpStatus: z.enum(["pending", "going", "maybe", "not_going"]),
  funFact: z.string().max(280).optional(),
});

export async function POST(req: Request) {
  const auth = await requireGuest();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = rsvpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid RSVP details." },
      { status: 400 }
    );
  }

  if (
    parsed.data.rsvpStatus === "going" &&
    !(parsed.data.funFact ?? "").trim()
  ) {
    return NextResponse.json(
      { error: "Please drop 1 secret fun fact before confirming RSVP." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  await repo.updateGuestRsvp(
    auth.guest.id,
    parsed.data.rsvpStatus,
    parsed.data.funFact
  );
  return NextResponse.json({ ok: true });
}
