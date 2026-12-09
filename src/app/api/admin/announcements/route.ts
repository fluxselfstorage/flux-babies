import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const createSchema = z.object({
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(500),
  isPinned: z.boolean().optional().default(true),
});

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Title and message are required." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  const ann = await repo.createAnnouncement(
    auth.admin.displayName,
    parsed.data
  );
  return NextResponse.json({ ok: true, announcement: ann }, { status: 201 });
}
