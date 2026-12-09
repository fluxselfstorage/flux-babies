"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";

export function AdminLoginForm({
  isDemo,
  demoHint,
}: {
  isDemo: boolean;
  demoHint?: { email: string; password: string };
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Login failed.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0E2A1F] text-[#F7F5EE] flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-[420px] space-y-5">
        <div className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-6 space-y-5 shadow-2xl">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#143B2B] font-bold">
            <ShieldCheck className="h-4 w-4" />
            Organiser Control Room
          </div>

          <div>
            <h1 className="font-display text-2xl font-extrabold">
              Flux Babies Admin
            </h1>
            <p className="text-xs text-[#4B5563] mt-1">
              Authorised picnic organisers only. Your guest session on{" "}
              <span className="font-mono">/</span> stays completely separate.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <label
                htmlFor="admin-email"
                className="text-xs font-semibold text-[#4B5563]"
              >
                Organiser Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ayomide@fluxlogistix.com"
                className="w-full min-h-12 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="admin-password"
                className="text-xs font-semibold text-[#4B5563]"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-12 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-13 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="h-4 w-4" />
              {submitting ? "Signing in..." : "Enter Control Room"}
            </button>
          </form>

          {isDemo && demoHint && (
            <div className="rounded-2xl bg-[#EAE5D9]/80 p-3.5 space-y-2 text-xs">
              <p className="font-mono font-bold uppercase text-[#0E2A1F]">
                Local Demo Mode Credentials
              </p>
              <p className="font-mono text-[#111827]">
                {demoHint.email} / {demoHint.password}
              </p>
              <button
                type="button"
                onClick={() => {
                  setEmail(demoHint.email);
                  setPassword(demoHint.password);
                }}
                className="rounded-xl bg-[#0E2A1F] text-[#BEF264] px-3 py-1.5 font-bold cursor-pointer"
              >
                Fill Demo Organiser
              </button>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-[#F7F5EE]/70">
          <Link href="/" className="underline hover:text-[#BEF264]">
            Back to Guest Experience
          </Link>
        </p>
      </div>
    </div>
  );
}
