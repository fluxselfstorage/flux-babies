import { NextResponse } from "next/server";
import { z } from "zod";
import { requireGuest } from "@/lib/auth/guards";
import { consumeActionRateLimit } from "@/lib/auth/rate-limit";
import { getRepository } from "@/lib/data";

const quoteSchema = z.object({
  quoteText: z
    .string()
    .trim()
    .min(3, "Quote must be at least 3 characters.")
    .max(220, "Keep quotes under 220 characters."),
  saidBy: z
    .string()
    .trim()
    .min(1, "Tell us who said it.")
    .max(60, "Name too long."),
});

export async function POST(req: Request) {
  const auth = await requireGuest();
  if (!auth.ok) return auth.response;

  const limit = consumeActionRateLimit(`quote:${auth.guest.id}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Easy on the quote wall! Try again in a few minutes." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = quoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid quote." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  const res = await repo.createParkQuote(
    auth.guest.id,
    parsed.data.quoteText,
    parsed.data.saidBy
  );
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true, id: res.id }, { status: 201 });
}
