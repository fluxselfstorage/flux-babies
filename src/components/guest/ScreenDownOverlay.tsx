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
          className="fixed inset-0 z-50 forest-grain text-[#F4F0E6] flex flex-col justify-between px-6 py-10 overflow-hidden"
        >
          {/* Calm ambient radial pulse — sharp Swiss poster center */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="poster-ambient-ring h-[72vw] w-[72vw] max-h-[420px] max-w-[420px] rounded-full border border-[#C8F558]/30" />
          </div>

          <div className="relative z-10 flex items-center justify-between border-b border-white/15 pb-3 font-mono text-[10px] uppercase tracking-[0.22em] text-[#C8F558]">
            <span>FLUX BABIES // SCREEN-DOWN</span>
            <span>IKEJA · DEC 23</span>
          </div>

          <motion.div
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 space-y-6 my-auto py-6"
          >
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C8F558]">
                {title || "Live Activity"}
              </p>
              <p className="text-base leading-relaxed text-[#F4F0E6]/85 max-w-md">
                {instructions}
              </p>
            </div>

            <div className="border-y-2 border-[#C8F558] py-6">
              <h2 className="font-display text-[2.45rem] sm:text-5xl font-extrabold uppercase tracking-[-0.04em] leading-[0.94] text-[#C8F558]">
                PUT YOUR PHONE DOWN.
                <br />
                GO MAKE MEMORIES.
              </h2>
            </div>
          </motion.div>

          <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F0E6]/65">
            <span>ZERO NAV CHROME</span>
            <span>AUTO-RESUMES NEXT ROUND</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
