import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

export async function POST() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const repo = getRepository();
  if (repo.mode !== "demo" || !repo.resetDemo) {
    return NextResponse.json(
      { error: "Demo reset is only available in Demo Mode." },
      { status: 403 }
    );
  }

  await repo.resetDemo();
  return NextResponse.json({ ok: true });
}
