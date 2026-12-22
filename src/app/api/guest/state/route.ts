import { NextResponse } from "next/server";
import { getGuestSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";

export async function GET(req: Request) {
  const session = await getGuestSession();
  if (!session) {
    return NextResponse.json(
      { error: "Guest authentication required." },
      { status: 401 }
    );
  }

  const url = new URL(req.url);
  const rawVersion = url.searchParams.get("v");
  const parsedVersion =
    rawVersion !== null && rawVersion.trim() !== ""
      ? Number(rawVersion)
      : NaN;
  const ifNoneMatchSyncVersion = Number.isFinite(parsedVersion)
    ? parsedVersion
    : undefined;
  const isBackgroundPoll = url.searchParams.get("poll") === "1";

  const repo = getRepository();
  const result = await repo.getGuestDashboardForSession({
    guestId: session.guestId,
    sessionVersion: session.sessionVersion,
    ifNoneMatchSyncVersion,
    isBackgroundPoll,
  });

  if (result.status === "unauthorized") {
    return NextResponse.json(
      { error: "Session expired. Please sign in again." },
      { status: 401 }
    );
  }
  if (result.status === "not_modified") {
    return new NextResponse(null, {
      status: 304,
      headers: { "Cache-Control": "no-store" },
    });
  }
  return NextResponse.json(result.dashboard, {
    headers: { "Cache-Control": "no-store" },
  });
}
