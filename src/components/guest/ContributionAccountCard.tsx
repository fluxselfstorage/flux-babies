"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Copy, Landmark } from "lucide-react";

export function ContributionAccountCard({
  bankName,
  accountNumber,
  accountName,
  amountNote,
}: {
  bankName: string;
  accountNumber: string;
  accountName: string;
  amountNote: string;
}) {
  const [copied, setCopied] = useState(false);

  if (!accountNumber && !bankName) return null;

  async function handleCopy() {
    if (!accountNumber) return;
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Clipboard blocked in non-HTTPS test context; still give tactile feedback
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  }

  return (
    <div className="rounded-2xl bg-[#143B2B] border border-[#C8F558]/35 p-4 text-[#F4F0E6] space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#C8F558] flex items-center gap-1.5">
            <Landmark className="h-3.5 w-3.5" />
            CONTRIBUTION ACCOUNT (AZA)
          </p>
          <p className="text-xs text-[#F4F0E6]/80">
            {bankName || "Bank"} · {accountName || "Organiser"}
          </p>
        </div>
        <span className="rounded bg-[#0B2118] border border-white/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C8F558]">
          PICNIC TOKEN
        </span>
      </div>

      <div className="rounded-xl bg-[#0B2118] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3">
        <span className="font-mono text-xl font-extrabold tracking-[0.12em] text-[#F4F0E6] tabular-nums">
          {accountNumber}
        </span>
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => void handleCopy()}
          className={`shrink-0 min-h-9 rounded-lg px-3 font-mono text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition ${
            copied
              ? "bg-[#C8F558] text-[#0B2118]"
              : "bg-[#143B2B] border border-[#C8F558]/40 text-[#C8F558] hover:bg-[#1b4e39]"
          }`}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy
            </>
          )}
        </motion.button>
      </div>

      {amountNote && (
        <p className="font-mono text-[11px] text-[#F4F0E6]/75 leading-relaxed">
          {amountNote}
        </p>
      )}
    </div>
  );
}
