"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Loader2 } from "lucide-react";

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
          setError(json.error ?? "This invite link is invalid or expired.");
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
    <div className="min-h-[100dvh] bg-[#F4F5F6] text-[#111827] flex items-center justify-center px-5">
      <div className="w-full max-w-[390px] rounded-2xl bg-white border border-[#E5E7EB] p-6 text-center space-y-4 shadow-sm">
        <div
          className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
            error
              ? "bg-red-50 text-red-600"
              : "bg-[#0E2A1F] text-emerald-300"
          }`}
        >
          {error ? (
            <AlertCircle className="h-6 w-6" />
          ) : (
            <Loader2 className="h-6 w-6 animate-spin" />
          )}
        </div>
        {error ? (
          <>
            <h1 className="font-display text-lg font-bold">
              Invite link issue
            </h1>
            <p className="text-sm text-[#6B7280]">{error}</p>
            <Link
              href="/"
              className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0E2A1F] text-white font-semibold text-sm"
            >
              Go to Welcome Screen
            </Link>
          </>
        ) : (
          <>
            <h1 className="font-display text-lg font-bold">
              Signing you in...
            </h1>
            <p className="text-sm text-[#6B7280]">
              Opening your Flux Babies dashboard now.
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
        <div className="min-h-[100dvh] bg-[#F4F5F6] text-[#0E2A1F] flex items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
      }
    >
      <JoinByCodeInner />
    </Suspense>
  );
}
