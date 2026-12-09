"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Copy, Landmark } from "lucide-react";

export function ContributionAccountCard({
  bankName,
  accountNumber,
  accountName,
  amountNote,
  embedded = false,
}: {
  bankName: string;
  accountNumber: string;
  accountName: string;
  amountNote: string;
  embedded?: boolean;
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
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  }

  return (
    <div
      className={
        embedded
          ? "space-y-3"
          : "rounded-2xl bg-white border border-[#E5E7EB] p-4 text-[#111827] space-y-3"
      }
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-emerald-50 text-[#0E2A1F] flex items-center justify-center shrink-0">
            <Landmark className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#111827]">
              {bankName || "Bank"}
            </p>
            <p className="text-xs text-[#6B7280]">
              {accountName || "Host Account"}
            </p>
          </div>
        </div>
        <span className="rounded-full bg-[#F4F5F6] border border-[#E5E7EB] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
          Picnic Token
        </span>
      </div>

      <div className="rounded-xl bg-[#F4F5F6] border border-[#E5E7EB] px-3.5 py-3 flex items-center justify-between gap-3">
        <span className="font-mono text-xl font-bold tracking-[0.08em] text-[#111827] tabular-nums">
          {accountNumber}
        </span>
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => void handleCopy()}
          className={`shrink-0 h-9 rounded-lg px-3.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
            copied
              ? "bg-emerald-600 text-white"
              : "bg-[#0E2A1F] text-white hover:bg-[#163C2D]"
          }`}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Copied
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
        <p className="text-xs text-[#6B7280] leading-relaxed">{amountNote}</p>
      )}
    </div>
  );
}
