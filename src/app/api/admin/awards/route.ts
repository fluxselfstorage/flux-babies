import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

const createAwardSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(200).optional().default(""),
});

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createAwardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Award title is required." },
      { status: 400 }
    );
  }

  const repo = getRepository();
  await repo.createAward(auth.admin.displayName, parsed.data);
  return NextResponse.json({ ok: true }, { status: 201 });
}
