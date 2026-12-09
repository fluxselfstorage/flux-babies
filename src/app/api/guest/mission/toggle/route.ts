import { NextResponse } from "next/server";
import { requireGuest } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

export async function POST() {
  const auth = await requireGuest();
  if (!auth.ok) return auth.response;

  const repo = getRepository();
  try {
    const completed = await repo.toggleGuestMission(auth.guest.id);
    return NextResponse.json({ ok: true, missionCompleted: completed });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unable to update mission." },
      { status: 400 }
    );
  }
}
