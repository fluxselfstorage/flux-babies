"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  getSupabaseBrowserClient,
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

const REACTIONS = ["😂", "🧢", "🔥", "💀", "😭", "👀"] as const;

interface FloatingParticle {
  id: number;
  emoji: string;
  driftX: number;
  rotate: number;
}

export function RevealReactionsBar({
  dark = false,
  sessionId,
}: {
  dark?: boolean;
  sessionId?: string;
}) {
  const seqRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const channelRef = useRef<ReturnType<
    NonNullable<ReturnType<typeof getSupabaseBrowserClient>>["channel"]
  > | null>(null);
  const [particles, setParticles] = useState<FloatingParticle[]>([]);

  const spawnLocal = useCallback((emoji: string) => {
    const id = (seqRef.current += 1);
    const driftX = (Math.random() - 0.5) * 110;
    const rotate = (Math.random() - 0.5) * 30;
    setParticles((prev) => [
      ...prev.slice(-14),
      { id, emoji, driftX, rotate },
    ]);
    const t = window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.id !== id));
    }, 1150);
    timersRef.current.push(t);
  }, []);

  // Zero-DB-write Supabase Realtime Broadcast so reactions float across everyone's phones
  useEffect(() => {
    if (!isSupabaseBrowserConfigured()) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`flux-reactions-${sessionId ?? "live"}`, {
        config: { broadcast: { self: false } },
      })
      .on("broadcast", { event: "react" }, (payload) => {
        const emoji = payload?.payload?.emoji;
        if (typeof emoji === "string" && emoji.length > 0 && emoji.length <= 8) {
          spawnLocal(emoji);
        }
      })
      .subscribe();

    channelRef.current = channel;
    return () => {
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [sessionId, spawnLocal]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, []);

  const handleReact = useCallback(
    (emoji: string) => {
      navigator.vibrate?.(10);
      spawnLocal(emoji);
      if (channelRef.current) {
        void channelRef.current.send({
          type: "broadcast",
          event: "react",
          payload: { emoji },
        });
      }
    },
    [spawnLocal]
  );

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
                y: -96,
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

      {/* 6-Emoji Shared Tap Bar */}
      <div
        className={`flex items-center justify-between gap-1 rounded-xl border px-2 py-1.5 ${
          dark
            ? "bg-white/10 border-white/15"
            : "bg-[#F7F5F0] border-[#E7E3DA]"
        }`}
      >
        <div className="grid grid-cols-6 gap-1 w-full">
          {REACTIONS.map((emoji) => (
            <motion.button
              key={emoji}
              type="button"
              whileTap={{ scale: 0.85 }}
              whileHover={{ scale: 1.08 }}
              onClick={() => handleReact(emoji)}
              aria-label={`React with ${emoji}`}
              className={`h-9 rounded-lg text-lg flex items-center justify-center cursor-pointer transition ${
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
