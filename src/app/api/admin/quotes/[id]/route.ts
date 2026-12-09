import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const modSchema = z.object({
  isHidden: z.boolean(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = modSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "isHidden boolean required." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const repo = getRepository();
  await repo.moderateParkQuote(auth.admin.displayName, id, parsed.data.isHidden);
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
  await repo.deleteParkQuote(auth.admin.displayName, id);
  return NextResponse.json({ ok: true });
}
