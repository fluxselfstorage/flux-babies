import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { AdminControlRoom } from "@/components/admin/AdminControlRoom";

async function AdminContent() {
  await connection();
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const repo = getRepository();
  const dashboard = await repo.getAdminDashboard({
    email: session.email,
    displayName: session.displayName,
  });

  return <AdminControlRoom initialData={dashboard} />;
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0E2A1F] text-[#BEF264] flex items-center justify-center font-mono text-xs uppercase tracking-widest">
          Loading Control Room...
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
