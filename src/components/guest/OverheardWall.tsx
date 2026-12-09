"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, X } from "lucide-react";
import type { GuestPublicDTO, ParkQuotePublicDTO } from "@/lib/types";

export function OverheardWall({
  quotes,
  attendees,
  onRefresh,
}: {
  quotes: ParkQuotePublicDTO[];
  attendees: GuestPublicDTO[];
  onRefresh: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [quoteText, setQuoteText] = useState("");
  const [saidBy, setSaidBy] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quoteText, saidBy }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not post quote.");
        return;
      }
      setQuoteText("");
      setSaidBy("");
      setOpen(false);
      await onRefresh();
    } catch {
      setError("Network error posting quote.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 overflow-hidden">
      <div className="px-4 py-3.5 border-b border-[#111827]/15 flex items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#4B5563]">
            LIVE QUOTE ARCHIVE
          </p>
          <h3 className="font-display text-lg font-extrabold tracking-tight">
            Overheard at the Park
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setError("");
            setOpen(true);
          }}
          className="min-h-10 rounded-xl bg-[#0B2118] text-[#C8F558] px-3 text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Log Quote
        </button>
      </div>

      {quotes.length === 0 ? (
        <p className="px-4 py-6 text-xs text-[#4B5563] text-center">
          Nothing logged yet. Catch someone saying something unhinged and pin
          it here.
        </p>
      ) : (
        <div className="divide-y divide-[#111827]/12">
          {quotes.map((q) => (
            <div key={q.id} className="px-4 py-3.5 space-y-1.5">
              <p className="font-display text-base font-bold leading-snug text-[#111827]">
                &ldquo;{q.quoteText}&rdquo;
              </p>
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#4B5563]">
                <span>— {q.saidBy}</span>
                <span>via {q.submittedByName}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="w-full max-w-[440px] rounded-t-3xl sm:rounded-2xl bg-[#F4F0E6] text-[#111827] p-5 pb-8 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-[#4B5563]">
                    OVERHEARD AT THE PARK
                  </p>
                  <h4 className="font-display text-xl font-extrabold">
                    Record a Moment
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close quote modal"
                  className="h-10 w-10 rounded-xl bg-[#E5DFD0] flex items-center justify-center cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="space-y-1">
                  <label
                    htmlFor="quote-text"
                    className="text-xs font-semibold text-[#4B5563]"
                  >
                    What did they say? *
                  </label>
                  <textarea
                    id="quote-text"
                    required
                    rows={3}
                    maxLength={220}
                    value={quoteText}
                    onChange={(e) => setQuoteText(e.target.value)}
                    placeholder="e.g. Na broke people dey do account"
                    className="w-full rounded-xl bg-white border border-[#111827]/15 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2118]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="quote-said-by"
                    className="text-xs font-semibold text-[#4B5563]"
                  >
                    Who said it? *
                  </label>
                  <input
                    id="quote-said-by"
                    required
                    list="quote-crew-list"
                    maxLength={60}
                    value={saidBy}
                    onChange={(e) => setSaidBy(e.target.value)}
                    placeholder="Pick or type a name"
                    className="w-full min-h-11 rounded-xl bg-white border border-[#111827]/15 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2118]"
                  />
                  <datalist id="quote-crew-list">
                    {attendees.map((a) => (
                      <option key={a.id} value={a.displayName} />
                    ))}
                  </datalist>
                </div>

                {error && (
                  <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-12 rounded-xl bg-[#0B2118] text-[#C8F558] font-display font-extrabold text-sm cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Pinning..." : "Pin to Quote Wall"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
