import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const surpriseActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("trigger") }),
  z.object({ action: z.literal("complete") }),
  z.object({ action: z.literal("cancel") }),
  z.object({ action: z.literal("schedule"), scheduledFor: z.string().min(1) }),
  z.object({
    action: z.literal("edit"),
    title: z.string().trim().min(1).max(100).optional(),
    prompt: z.string().trim().min(1).max(400).optional(),
    category: z
      .enum(["icebreaker", "swap", "mystery", "music", "challenge"])
      .optional(),
    targetType: z.enum(["all", "random_guest", "random_pair"]).optional(),
  }),
]);

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = surpriseActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid surprise action." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const repo = getRepository();
  const surprise = await repo.mutateSurprise(
    auth.admin.displayName,
    id,
    parsed.data
  );
  return NextResponse.json({ ok: true, surprise });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const repo = getRepository();
  await repo.deleteSurprise(auth.admin.displayName, id);
  return NextResponse.json({ ok: true });
}
