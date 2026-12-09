import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("set_winner"), guestId: z.string().nullable() }),
  z.object({ action: z.literal("reveal") }),
  z.object({ action: z.literal("hide") }),
  z.object({ action: z.literal("reveal_all") }),
  z.object({
    action: z.literal("edit"),
    title: z.string().trim().min(2).max(100),
    description: z.string().max(200).optional().default(""),
  }),
]);

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid award action." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const repo = getRepository();
  await repo.mutateAward(auth.admin.displayName, id, parsed.data);
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const repo = getRepository();
  await repo.deleteAward(auth.admin.displayName, id);
  return NextResponse.json({ ok: true });
}
