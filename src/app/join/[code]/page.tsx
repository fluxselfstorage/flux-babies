import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { getRepository } from "@/lib/data";
import { CrackOpenInvite } from "@/components/guest/CrackOpenInvite";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  await connection();
  const { code } = await params;
  const decoded = decodeURIComponent(code);
  const preview = await getRepository().getInvitePreview(decoded);

  if (!preview) {
    return {
      title: "Flux Babies — Invite Pass",
      description:
        "Wed, Dec 23 · 12:00 PM · Ndubuisi Kanu Park, Ikeja. Tap to open your personal picnic pass.",
    };
  }

  const title = `${preview.displayName} — You're Invited to ${preview.eventName}`;
  const description = `Wed, Dec 23 · 12:00 PM · ${preview.venueName}, Ikeja. Tap to open your personal picnic pass.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

async function JoinByCodeContent({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  await connection();
  const { code } = await params;
  const decoded = decodeURIComponent(code);
  const preview = await getRepository().getInvitePreview(decoded);

  if (!preview) {
    return (
      <div className="h-[100dvh] w-full overflow-hidden bg-[#F8F6F1] text-[#0E2A1F] flex items-center justify-center px-5">
        <div className="w-full max-w-[376px] rounded-[24px] bg-white border border-[#E8E4DA] p-6 text-center space-y-4 shadow-[0_20px_44px_-22px_rgba(14,42,31,0.18)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8F6F1] border border-[#E8E4DA] text-[#0E2A1F]">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-extrabold tracking-tight text-[#0E2A1F]">
              We couldn&apos;t find that invite pass
            </h1>
            <p className="text-sm text-[#4B5563] leading-relaxed">
              Check the personal WhatsApp link Ayomide sent you, or sign in with
              your name and 4-digit PIN.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#0E2A1F] text-white font-display font-bold text-sm hover:bg-[#163C2D] transition"
          >
            Back to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return <CrackOpenInvite preview={preview} />;
}

export default function JoinByCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="h-[100dvh] w-full bg-[#F8F6F1]" />}
    >
      <JoinByCodeContent params={params} />
    </Suspense>
  );
}
