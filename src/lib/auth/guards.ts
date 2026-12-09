import "server-only";
import { NextResponse } from "next/server";
import {
  getAdminSession,
  getGuestSession,
  type AdminSessionPayload,
} from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import type { GuestRecord } from "@/lib/types";

export async function requireGuest(): Promise<
  | { ok: true; guest: GuestRecord }
  | { ok: false; response: NextResponse }
> {
  const session = await getGuestSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Guest authentication required." },
        { status: 401 }
      ),
    };
  }
  const repo = getRepository();
  const guest = await repo.getGuestById(session.guestId);
  if (!guest || guest.sessionVersion !== session.sessionVersion) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Session expired. Please sign in again." },
        { status: 401 }
      ),
    };
  }
  return { ok: true, guest };
}

export async function requireAdmin(): Promise<
  | { ok: true; admin: AdminSessionPayload }
  | { ok: false; response: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Organiser authentication required." },
        { status: 401 }
      ),
    };
  }
  return { ok: true, admin: session };
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "local";
}
