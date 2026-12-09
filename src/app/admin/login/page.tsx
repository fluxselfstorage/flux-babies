import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/admin";
import { DEMO_ADMIN_CREDENTIALS } from "@/lib/data/demo-seed";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

async function AdminLoginContent() {
  await connection();
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  const isDemo = !isSupabaseConfigured();

  return (
    <AdminLoginForm
      isDemo={isDemo}
      demoHint={
        isDemo
          ? {
              email: DEMO_ADMIN_CREDENTIALS.email,
              password: DEMO_ADMIN_CREDENTIALS.password,
            }
          : undefined
      }
    />
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0E2A1F] text-[#BEF264] flex items-center justify-center font-mono text-xs uppercase tracking-widest">
          Loading Organiser Login...
        </div>
      }
    >
      <AdminLoginContent />
    </Suspense>
  );
}
