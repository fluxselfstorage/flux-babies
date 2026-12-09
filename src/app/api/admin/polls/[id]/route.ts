import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const actionSchema = z.object({
  action: z.enum([
    "open",
    "close",
    "reopen",
    "cancel",
    "reveal_results",
    "hide_results",
  ]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid poll action." }, { status: 400 });
  }

  const { id } = await context.params;
  const repo = getRepository();
  await repo.mutatePoll(auth.admin.displayName, id, parsed.data);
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
  await repo.deletePoll(auth.admin.displayName, id);
  return NextResponse.json({ ok: true });
}
