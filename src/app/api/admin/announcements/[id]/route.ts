import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

export async function PATCH(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const repo = getRepository();
  await repo.togglePinAnnouncement(auth.admin.displayName, id);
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
  await repo.deleteAnnouncement(auth.admin.displayName, id);
  return NextResponse.json({ ok: true });
}
