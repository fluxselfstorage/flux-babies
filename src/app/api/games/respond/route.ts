import { NextResponse } from "next/server";
import { z } from "zod";
import { requireGuest } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const schema = z.object({
  choice: z.string().trim().min(1).max(80),
});

export async function POST(req: Request) {
  const auth = await requireGuest();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid choice is required." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  const res = await repo.submitGameResponse(auth.guest.id, parsed.data.choice);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true });
}
