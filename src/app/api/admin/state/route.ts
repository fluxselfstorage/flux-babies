import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const repo = getRepository();
  const data = await repo.getAdminDashboard({
    email: auth.admin.email,
    displayName: auth.admin.displayName,
  });
  return NextResponse.json(data);
}
