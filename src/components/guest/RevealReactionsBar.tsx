"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const REACTIONS = ["😂", "🧢", "🔥", "💀"] as const;

interface FloatingParticle {
  id: number;
  emoji: string;
  driftX: number;
  rotate: number;
}

export function RevealReactionsBar({
  dark = false,
}: {
  dark?: boolean;
}) {
  const seqRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const [particles, setParticles] = useState<FloatingParticle[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, []);

  const spawn = useCallback((emoji: string) => {
    navigator.vibrate?.(10);
    const id = (seqRef.current += 1);
    const driftX = (Math.random() - 0.5) * 90;
    const rotate = (Math.random() - 0.5) * 28;
    setParticles((prev) => [
      ...prev.slice(-11),
      { id, emoji, driftX, rotate },
    ]);
    const t = window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.id !== id));
    }, 1150);
    timersRef.current.push(t);
  }, []);

  return (
    <div className="relative pt-1">
      {/* Floating emoji burst overlay */}
      <div className="pointer-events-none absolute inset-x-0 bottom-full h-24 overflow-visible flex items-end justify-center">
        <AnimatePresence>
          {particles.map((p) => (
            <motion.span
              key={p.id}
              initial={{ opacity: 0, y: 8, x: 0, scale: 0.6, rotate: 0 }}
              animate={{
                opacity: [0, 1, 1, 0],
                y: -92,
                x: p.driftX,
                scale: [0.6, 1.25, 1.05, 0.9],
                rotate: p.rotate,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
              className="absolute text-2xl select-none"
            >
              {p.emoji}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      {/* Tap bar */}
      <div
        className={`flex items-center justify-between gap-1.5 rounded-xl border px-2 py-1.5 ${
          dark
            ? "bg-white/10 border-white/15"
            : "bg-[#F7F5F0] border-[#E7E3DA]"
        }`}
      >
        <span
          className={`text-[10px] font-semibold pl-1 ${
            dark ? "text-white/70" : "text-[#6B7280]"
          }`}
        >
          React:
        </span>
        <div className="flex items-center gap-1">
          {REACTIONS.map((emoji) => (
            <motion.button
              key={emoji}
              type="button"
              whileTap={{ scale: 0.85 }}
              whileHover={{ scale: 1.08 }}
              onClick={() => spawn(emoji)}
              aria-label={`React with ${emoji}`}
              className={`h-8 w-10 rounded-lg text-base flex items-center justify-center cursor-pointer transition ${
                dark
                  ? "bg-white/10 hover:bg-white/20"
                  : "bg-white border border-[#E7E3DA] hover:border-[#0E2A1F]/40"
              }`}
            >
              {emoji}
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
}
