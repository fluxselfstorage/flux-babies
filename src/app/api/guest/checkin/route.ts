import { NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, requireGuest } from "@/lib/auth/guards";
import {
  checkRateLimit,
  clearFailedAttempts,
  recordFailedAttempt,
} from "@/lib/auth/rate-limit";
import { setGuestSessionCookie } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";

const checkinSchema = z.object({
  gateCode: z.string().min(3).max(40),
  guestId: z.string().min(1).max(80).optional(),
});
const gateCodeSchema = checkinSchema.pick({ gateCode: true });

export async function POST(req: Request) {
  const rateLimitKey = `guest:checkin:${getClientIp(req)}`;
  const rateLimit = checkRateLimit(rateLimitKey);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed attempts. Try again in ${Math.ceil(
          rateLimit.retryAfterSeconds / 60
        )} minute(s).`,
      },
      { status: 429 }
    );
  }

  const auth = await requireGuest();
  const body = await req.json().catch(() => null);
  if (!gateCodeSchema.safeParse(body).success) {
    recordFailedAttempt(rateLimitKey);
    return NextResponse.json(
      {
        error:
          "Invalid venue gate QR code. Scan the physical QR code at Ndubuisi Kanu Park.",
      },
      { status: 403 }
    );
  }

  const parsed = checkinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid check-in request." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  if (!auth.ok) {
    const gateCheck = await repo.verifyVenueGate(parsed.data.gateCode);
    if (!gateCheck.ok) {
      // Do not lock out park hotspots when guests scan before check-in is opened
      if (!gateCheck.error.toLowerCase().includes("not been opened")) {
        recordFailedAttempt(rateLimitKey);
      }
      return NextResponse.json(
        { error: gateCheck.error },
        { status: gateCheck.status }
      );
    }

    clearFailedAttempts(rateLimitKey);
    if (!parsed.data.guestId) {
      return NextResponse.json(
        {
          pinFreeAllowed: true,
          uncheckedGuests: gateCheck.uncheckedGuests,
        },
        { status: 401 }
      );
    }

    const target = await repo.getGuestById(parsed.data.guestId);
    if (!target) {
      return NextResponse.json({ error: "Guest not found." }, { status: 404 });
    }
    if (target.checkedInAt) {
      return NextResponse.json(
        {
          error: "Already checked in — sign in with your 4-digit PIN instead.",
          requiresPin: true,
        },
        { status: 409 }
      );
    }

    const result = await repo.checkinGuestAtVenue(
      target.id,
      parsed.data.gateCode
    );
    if (!result.ok) {
      if (!result.error.toLowerCase().includes("not been opened")) {
        recordFailedAttempt(rateLimitKey);
      }
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    clearFailedAttempts(rateLimitKey);
    await setGuestSessionCookie({
      eventId: result.guest.eventId,
      guestId: result.guest.id,
      sessionVersion: result.guest.sessionVersion,
    });
    return NextResponse.json({
      ok: true,
      checkedInAt: result.guest.checkedInAt,
      nickname: result.guest.nickname,
    });
  }

  const result = await repo.checkinGuestAtVenue(
    auth.guest.id,
    parsed.data.gateCode
  );
  if (!result.ok) {
    if (!result.error.toLowerCase().includes("not been opened")) {
      recordFailedAttempt(rateLimitKey);
    }
    return NextResponse.json(
      { error: result.error },
      { status: result.status }
    );
  }

  clearFailedAttempts(rateLimitKey);
  return NextResponse.json({
    ok: true,
    checkedInAt: result.guest.checkedInAt,
    nickname: result.guest.nickname,
  });
}
