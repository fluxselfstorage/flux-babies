"use client";

import { AnimatePresence, motion } from "framer-motion";

export function ScreenDownOverlay({
  active,
  title,
  instructions,
}: {
  active: boolean;
  title: string;
  instructions: string;
}) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 bg-[#0E2A1F] text-white flex flex-col justify-between px-6 py-10 overflow-hidden"
        >
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="poster-ambient-ring h-[72vw] w-[72vw] max-h-[400px] max-w-[400px] rounded-full border border-emerald-300/25" />
          </div>

          <div className="relative z-10 flex items-center justify-between border-b border-white/15 pb-3 text-xs font-medium text-emerald-300">
            <span>Phones Down</span>
            <span>Dec 23 · Ikeja</span>
          </div>

          <motion.div
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 space-y-6 my-auto py-6"
          >
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                {title || "Live Activity"}
              </p>
              <p className="text-base leading-relaxed text-white/85 max-w-md">
                {instructions}
              </p>
            </div>

            <div className="border-y border-white/20 py-6">
              <h2 className="font-display text-4xl font-extrabold tracking-tight leading-[1.04] text-white">
                Put your phone down.
                <br />
                Enjoy the moment.
              </h2>
            </div>
          </motion.div>

          <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-3 text-xs text-white/60">
            <span>Flux Babies</span>
            <span>Updates automatically</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
