import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const createGuestSchema = z.object({
  displayName: z.string().trim().min(1).max(60),
  rsvpStatus: z.enum(["pending", "going", "maybe", "not_going"]).optional(),
  dietaryNote: z.string().max(200).optional(),
  contributionStatus: z.enum(["unpaid", "partial", "paid"]).optional(),
  contributionAmount: z.number().int().min(0).max(1000000).optional(),
  contributionNote: z.string().max(200).optional(),
});

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createGuestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Guest name is required." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  const created = await repo.createGuest(auth.admin.displayName, parsed.data);
  return NextResponse.json({ ok: true, ...created }, { status: 201 });
}
