import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getRepository } from "@/lib/data";

export async function GET() {
  await connection();
  const repo = getRepository();
  const overview = await repo.getPublicOverview();
  return NextResponse.json(overview);
}
