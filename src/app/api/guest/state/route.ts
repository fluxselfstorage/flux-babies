import { NextResponse } from "next/server";
import { requireGuest } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

export async function GET() {
  const auth = await requireGuest();
  if (!auth.ok) return auth.response;

  const repo = getRepository();
  const dashboard = await repo.getGuestDashboard(auth.guest.id);
  if (!dashboard) {
    return NextResponse.json({ error: "Guest not found." }, { status: 404 });
  }
  return NextResponse.json(dashboard);
}
