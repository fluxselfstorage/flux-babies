"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { MessageSquareQuote, Plus, Send, X } from "lucide-react";
import type { GuestPublicDTO, ParkQuotePublicDTO } from "@/lib/types";

export function ParkQuoteWall({
  quotes,
  attendees,
  onRefresh,
}: {
  quotes: ParkQuotePublicDTO[];
  attendees: GuestPublicDTO[];
  onRefresh: () => Promise<void>;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [quoteText, setQuoteText] = useState("");
  const [saidBy, setSaidBy] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (quoteText.trim().length < 3 || !saidBy.trim()) {
      setError("Add the quote and who said it.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteText: quoteText.trim(),
          saidBy: saidBy.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Could not post quote.");
        return;
      }
      setQuoteText("");
      setSaidBy("");
      setFormOpen(false);
      await onRefresh();
    } catch {
      setError("Network error while posting quote.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl bg-white border border-[#E5E7EB] overflow-hidden">
      <div className="px-4 py-3.5 border-b border-[#F3F4F6] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquareQuote className="h-4 w-4 text-[#0E2A1F]" />
          <span className="text-xs font-semibold text-[#111827]">
            Out-of-Context Quote Wall ({quotes.length})
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormOpen((v) => !v);
            setError("");
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-[#0E2A1F] text-white px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
        >
          {formOpen ? (
            <>
              <X className="h-3 w-3" /> Close
            </>
          ) : (
            <>
              <Plus className="h-3 w-3" /> Drop a Quote
            </>
          )}
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="p-4 bg-[#F7F5F0] border-b border-[#E5E7EB] space-y-2.5"
        >
          <textarea
            rows={2}
            maxLength={220}
            required
            value={quoteText}
            onChange={(e) => setQuoteText(e.target.value)}
            placeholder="Type the funniest line someone just said..."
            className="w-full rounded-xl bg-white border border-[#E5E7EB] p-3 text-xs text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0E2A1F]"
          />
          <div className="flex gap-2">
            <select
              aria-label="Who said it?"
              value={saidBy}
              onChange={(e) => setSaidBy(e.target.value)}
              required
              className="flex-1 h-10 rounded-xl bg-white border border-[#E5E7EB] px-3 text-xs font-medium text-[#111827]"
            >
              <option value="">Who said it?</option>
              {attendees.map((g) => (
                <option key={g.id} value={g.displayName}>
                  {g.displayName}
                </option>
              ))}
              <option value="Everyone">Everyone / The Group</option>
            </select>
            <motion.button
              type="submit"
              whileTap={{ scale: 0.96 }}
              disabled={submitting}
              className="h-10 px-4 rounded-xl bg-[#0E2A1F] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? "..." : "Post"}
            </motion.button>
          </div>
          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
        </form>
      )}

      {quotes.length === 0 ? (
        <p className="px-4 py-5 text-center text-xs text-[#6B7280]">
          No park quotes yet — immortalize the first wild sentence today!
        </p>
      ) : (
        <div className="divide-y divide-[#F3F4F6]">
          {quotes.map((q) => (
            <div key={q.id} className="px-4 py-3 space-y-1">
              <p className="text-sm font-medium text-[#111827] leading-snug">
                “{q.quoteText}”
              </p>
              <p className="text-[11px] font-medium text-[#6B7280]">
                — {q.saidBy}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
