"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLS,
  LABEL_CLS,
} from "@/components/admin/AdminUi";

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
    <div className="min-h-screen bg-[#F4F5F6] text-neutral-900 flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-[400px] space-y-5">
        <div className="rounded-xl bg-white border border-neutral-200 p-6 space-y-5 shadow-xs">
          <div>
            <p className="text-xs font-semibold text-[#0E2A1F]">
              Flux Babies · Host
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight mt-1">
              Host Sign-In
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              Sign in to manage guests, teams, games, and playlist approvals.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className={LABEL_CLS}>
                Host Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ayomide@fluxlogistix.com"
                className={INPUT_CLS}
              />
            </div>

            <div>
              <label htmlFor="admin-password" className={LABEL_CLS}>
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={INPUT_CLS}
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
              className={`${BTN_PRIMARY} w-full h-11`}
            >
              <Lock className="h-4 w-4" />
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {isDemo && demoHint && (
            <div className="rounded-xl bg-[#F4F5F6] border border-neutral-200 p-3.5 space-y-2 text-xs">
              <p className="font-semibold text-neutral-800">
                Demo Mode Credentials
              </p>
              <p className="font-mono text-neutral-600">
                {demoHint.email} / {demoHint.password}
              </p>
              <button
                type="button"
                onClick={() => {
                  setEmail(demoHint.email);
                  setPassword(demoHint.password);
                }}
                className={`${BTN_SECONDARY} h-8 px-3 text-xs`}
              >
                Fill Demo Account
              </button>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-neutral-500">
          <Link href="/" className="hover:text-[#0E2A1F] underline">
            Back to Guest App
          </Link>
        </p>
      </div>
    </div>
  );
}
