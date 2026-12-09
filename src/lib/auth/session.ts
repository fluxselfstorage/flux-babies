import crypto from "crypto";
import { cookies } from "next/headers";

const GUEST_COOKIE = "fb_guest_session";
const ADMIN_COOKIE = "fb_admin_session";

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 16) return secret;
  return "flux-babies-local-dev-fallback-secret-2026";
}

function signPayload(data: object): string {
  const json = JSON.stringify(data);
  const b64 = Buffer.from(json, "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(b64)
    .digest("base64url");
  return `${b64}.${sig}`;
}

function verifyToken<T>(token: string | undefined): T | null {
  if (!token || !token.includes(".")) return null;
  const [b64, sig] = token.split(".");
  if (!b64 || !sig) return null;
  try {
    const expected = crypto
      .createHmac("sha256", getSecret())
      .update(b64)
      .digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    return JSON.parse(Buffer.from(b64, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export interface GuestSessionPayload {
  eventId: string;
  guestId: string;
  sessionVersion: number;
  issuedAt: number;
}

export interface AdminSessionPayload {
  adminId: string;
  email: string;
  displayName: string;
  mode: "demo" | "supabase";
  issuedAt: number;
}

const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export async function getGuestSession(): Promise<GuestSessionPayload | null> {
  const store = await cookies();
  const raw = store.get(GUEST_COOKIE)?.value;
  return verifyToken<GuestSessionPayload>(raw);
}

export async function setGuestSessionCookie(
  payload: Omit<GuestSessionPayload, "issuedAt">
): Promise<void> {
  const store = await cookies();
  const signed = signPayload({ ...payload, issuedAt: Date.now() });
  store.set(GUEST_COOKIE, signed, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: COOKIE_MAX_AGE,
  });
}

export async function clearGuestSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(GUEST_COOKIE);
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const store = await cookies();
  const raw = store.get(ADMIN_COOKIE)?.value;
  return verifyToken<AdminSessionPayload>(raw);
}

export async function setAdminSessionCookie(
  payload: Omit<AdminSessionPayload, "issuedAt">
): Promise<void> {
  const store = await cookies();
  const signed = signPayload({ ...payload, issuedAt: Date.now() });
  store.set(ADMIN_COOKIE, signed, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: COOKIE_MAX_AGE,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
}
