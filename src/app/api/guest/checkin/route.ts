import { NextResponse } from "next/server";
import { z } from "zod";
import { requireGuest } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const checkinSchema = z.object({
  gateCode: z.string().min(3).max(40),
});

export async function POST(req: Request) {
  const auth = await requireGuest();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = checkinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Venue QR gate code is required." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  const result = await repo.checkinGuestAtVenue(
    auth.guest.id,
    parsed.data.gateCode
  );
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({
    ok: true,
    checkedInAt: result.guest.checkedInAt,
    nickname: result.guest.nickname,
  });
}
