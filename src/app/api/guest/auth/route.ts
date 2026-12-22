import { NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp } from "@/lib/auth/guards";
import {
  checkRateLimit,
  clearFailedAttempts,
  recordFailedAttempt,
} from "@/lib/auth/rate-limit";
import { setGuestSessionCookie } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";

const authSchema = z.union([
  z.object({
    inviteCode: z
      .string()
      .min(3)
      .max(32)
      .regex(/^[A-Za-z0-9-]+$/, "Invalid invite code format."),
  }),
  z.object({
    guestId: z.string().min(1).max(64),
    pinCode: z.string().regex(/^\d{4}$/, "PIN must be 4 digits"),
  }),
]);

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = authSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid login details." },
      { status: 400 }
    );
  }

  const ip = getClientIp(req);
  const key =
    "inviteCode" in parsed.data
      ? `guest:code:${ip}`
      : `guest:pin:${ip}:${parsed.data.guestId}`;

  const limit = checkRateLimit(key);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed attempts. Try again in ${Math.ceil(
          limit.retryAfterSeconds / 60
        )} minute(s).`,
      },
      { status: 429 }
    );
  }

  const repo = getRepository();
  const result =
    "inviteCode" in parsed.data
      ? await repo.authenticateGuestByInviteCode(parsed.data.inviteCode)
      : await repo.authenticateGuestByPin(
          parsed.data.guestId,
          parsed.data.pinCode
        );

  if (!result) {
    recordFailedAttempt(key);
    return NextResponse.json(
      { error: "That PIN or invite code didn't match. Check with the organiser." },
      { status: 401 }
    );
  }

  clearFailedAttempts(key);
  await setGuestSessionCookie({
    eventId: result.event.id,
    guestId: result.guest.id,
    sessionVersion: result.guest.sessionVersion,
  });

  return NextResponse.json({
    ok: true,
    invitePreview: await repo.getInvitePreviewByGuestId(result.guest.id),
    guest: {
      id: result.guest.id,
      displayName: result.guest.displayName,
      checkedIn: Boolean(result.guest.checkedInAt),
    },
  });
}
