"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Sparkles } from "lucide-react";

function JoinByCodeInner() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        const res = await fetch("/api/guest/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ inviteCode: params.code }),
        });
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(
            json.error ?? "This invite link is invalid or expired."
          );
          return;
        }
        router.replace("/");
        router.refresh();
      } catch {
        if (active) setError("Network error verifying your invite link.");
      }
    }
    void verify();
    return () => {
      active = false;
    };
  }, [params.code, router]);

  return (
    <div className="min-h-screen bg-[#0E2A1F] text-[#F7F5EE] flex items-center justify-center px-5">
      <div className="w-full max-w-[400px] rounded-3xl bg-[#143B2B] border border-white/10 p-6 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#BEF264] text-[#091C14]">
          {error ? (
            <Sparkles className="h-6 w-6" />
          ) : (
            <Loader2 className="h-6 w-6 animate-spin" />
          )}
        </div>
        {error ? (
          <>
            <h1 className="font-display text-xl font-extrabold">
              Invite Link Issue
            </h1>
            <p className="text-sm text-[#F7F5EE]/80">{error}</p>
            <Link
              href="/"
              className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-[#BEF264] text-[#091C14] font-display font-bold text-sm"
            >
              Go to Welcome Screen
            </Link>
          </>
        ) : (
          <>
            <h1 className="font-display text-xl font-extrabold">
              Checking your invite...
            </h1>
            <p className="text-sm text-[#F7F5EE]/75">
              Unlocking your Flux Babies dashboard now.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default function JoinByCodePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0E2A1F] text-[#F7F5EE] flex items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#BEF264]" />
        </div>
      }
    >
      <JoinByCodeInner />
    </Suspense>
  );
}
