import { NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp } from "@/lib/auth/guards";
import {
  checkRateLimit,
  clearFailedAttempts,
  recordFailedAttempt,
} from "@/lib/auth/rate-limit";
import { setAdminSessionCookie } from "@/lib/auth/session";
import { DEMO_ADMIN_CREDENTIALS } from "@/lib/data/demo-seed";
import {
  createSupabaseAnonServerClient,
  getSupabaseAdminClient,
  isSupabaseConfigured,
} from "@/lib/supabase/admin";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid email and password are required." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const ip = getClientIp(req);
  const limitKey = `admin:${ip}:${email}`;
  const limit = checkRateLimit(limitKey);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed login attempts. Try again in ${Math.ceil(
          limit.retryAfterSeconds / 60
        )} minute(s).`,
      },
      { status: 429 }
    );
  }

  if (!isSupabaseConfigured()) {
    if (
      email === DEMO_ADMIN_CREDENTIALS.email.toLowerCase() &&
      parsed.data.password === DEMO_ADMIN_CREDENTIALS.password
    ) {
      clearFailedAttempts(limitKey);
      await setAdminSessionCookie({
        adminId: "demo-organiser",
        email: DEMO_ADMIN_CREDENTIALS.email,
        displayName: DEMO_ADMIN_CREDENTIALS.displayName,
        mode: "demo",
      });
      return NextResponse.json({
        ok: true,
        mode: "demo",
        displayName: DEMO_ADMIN_CREDENTIALS.displayName,
      });
    }
    recordFailedAttempt(limitKey);
    return NextResponse.json(
      { error: "Invalid organiser credentials." },
      { status: 401 }
    );
  }

  // Live Supabase Auth + admin_users allowlist check
  const anonClient = createSupabaseAnonServerClient();
  const { data: authData, error: authErr } =
    await anonClient.auth.signInWithPassword({
      email,
      password: parsed.data.password,
    });

  if (authErr || !authData.user) {
    recordFailedAttempt(limitKey);
    return NextResponse.json(
      { error: "Invalid organiser email or password." },
      { status: 401 }
    );
  }

  const adminClient = getSupabaseAdminClient();
  const { data: adminRow } = await adminClient
    .from("admin_users")
    .select("id, email, display_name, role")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (!adminRow) {
    recordFailedAttempt(limitKey);
    return NextResponse.json(
      { error: "This account is not authorised as a Flux Babies organiser." },
      { status: 403 }
    );
  }

  clearFailedAttempts(limitKey);
  await setAdminSessionCookie({
    adminId: adminRow.id,
    email: adminRow.email,
    displayName: adminRow.display_name,
    mode: "supabase",
  });

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    displayName: adminRow.display_name,
  });
}
