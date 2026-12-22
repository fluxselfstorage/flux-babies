"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export function AnimatedScore({
  value,
  suffix = "",
  className = "",
}: {
  value: number;
  suffix?: string;
  className?: string;
}) {
  const prevRef = useRef<number>(value);
  const seqRef = useRef<number>(0);
  const [popup, setPopup] = useState<{ id: number; amount: number } | null>(
    null
  );
  const [bumpKey, setBumpKey] = useState(0);

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = value;
    if (value <= prev) return;
    const delta = value - prev;
    const id = (seqRef.current += 1);
    const startTimer = window.setTimeout(() => {
      setPopup({ id, amount: delta });
      setBumpKey((k) => k + 1);
    }, 0);
    const clearTimer = window.setTimeout(() => {
      setPopup((curr) => (curr?.id === id ? null : curr));
    }, 950);
    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(clearTimer);
    };
  }, [value]);

  return (
    <span className={`relative inline-flex items-center ${className}`}>
      <motion.span
        key={bumpKey}
        initial={bumpKey > 0 ? { scale: 1.2 } : false}
        animate={{ scale: 1 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="tabular-nums"
      >
        {value}
        {suffix}
      </motion.span>
      <AnimatePresence>
        {popup && (
          <motion.span
            key={popup.id}
            initial={{ opacity: 0, y: 2, scale: 0.85 }}
            animate={{ opacity: 1, y: -18, scale: 1 }}
            exit={{ opacity: 0, y: -28, scale: 0.9 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute -top-2 right-0 rounded-full bg-emerald-500 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white shadow-sm"
          >
            +{popup.amount}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
