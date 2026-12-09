import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const mergeSchema = z.object({
  sourceGuestId: z.string().min(1),
  targetGuestId: z.string().min(1),
});

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = mergeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Source and target guest IDs are required." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  try {
    const keptGuest = await repo.mergeGuests(
      auth.admin.displayName,
      parsed.data.sourceGuestId,
      parsed.data.targetGuestId
    );
    return NextResponse.json({ ok: true, guest: keptGuest });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to merge guests." },
      { status: 400 }
    );
  }
}
