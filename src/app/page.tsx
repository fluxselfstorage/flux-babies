import { Suspense } from "react";
import { connection } from "next/server";
import { getGuestSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { GuestDashboard } from "@/components/guest/GuestDashboard";
import { WelcomeScreen } from "@/components/guest/WelcomeScreen";

async function HomeContent() {
  await connection();
  const repo = getRepository();
  const session = await getGuestSession();

  if (session) {
    const res = await repo.getGuestDashboardForSession({
      guestId: session.guestId,
      sessionVersion: session.sessionVersion,
    });
    if (res.status === "ok") {
      return <GuestDashboard initialData={res.dashboard} />;
    }
  }

  const overview = await repo.getPublicOverview();
  return <WelcomeScreen initialOverview={overview} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F5F6] text-[#0E2A1F] flex items-center justify-center text-sm font-medium">
          Loading Flux Babies...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
