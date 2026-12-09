import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const updateGuestSchema = z.object({
  displayName: z.string().trim().min(1).max(60).optional(),
  rsvpStatus: z.enum(["pending", "going", "maybe", "not_going"]).optional(),
  dietaryNote: z.string().max(200).optional(),
  contributionStatus: z.enum(["unpaid", "partial", "paid"]).optional(),
  contributionAmount: z.number().int().min(0).max(1000000).optional(),
  contributionNote: z.string().max(200).optional(),
  checkedIn: z.boolean().optional(),
  nickname: z.string().max(60).optional(),
  nicknameDraft: z.string().max(60).optional(),
  secretMission: z.string().max(300).optional(),
  secretMissionDraft: z.string().max(300).optional(),
  missionLocked: z.boolean().optional(),
  regeneratePin: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = updateGuestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid guest update payload." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const repo = getRepository();
  const updated = await repo.updateGuestAdmin(
    auth.admin.displayName,
    id,
    parsed.data
  );
  return NextResponse.json({ ok: true, ...updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const repo = getRepository();
  await repo.deleteGuest(auth.admin.displayName, id);
  return NextResponse.json({ ok: true });
}
