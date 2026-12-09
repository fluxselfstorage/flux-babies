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
    const guest = await repo.getGuestById(session.guestId);
    if (guest && guest.sessionVersion === session.sessionVersion) {
      const dashboard = await repo.getGuestDashboard(guest.id);
      if (dashboard) {
        return <GuestDashboard initialData={dashboard} />;
      }
    }
  }

  const overview = await repo.getPublicOverview();
  return <WelcomeScreen initialOverview={overview} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0E2A1F] text-[#BEF264] flex items-center justify-center font-mono text-xs uppercase tracking-widest">
          Loading Flux Babies...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
