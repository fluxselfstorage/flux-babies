"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function calcTimeLeft(targetIso: string): TimeParts {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, isPast: false };
}

export function CountdownCard({
  targetDate,
  compact = false,
}: {
  targetDate: string;
  compact?: boolean;
}) {
  const [time, setTime] = useState<TimeParts | null>(null);

  useEffect(() => {
    const immediate = setTimeout(() => {
      setTime(calcTimeLeft(targetDate));
    }, 0);
    const timer = setInterval(() => {
      setTime(calcTimeLeft(targetDate));
    }, 1000);
    return () => {
      clearTimeout(immediate);
      clearInterval(timer);
    };
  }, [targetDate]);

  if (time?.isPast) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl bg-[#BEF264]/15 border border-[#BEF264]/40 px-4 py-3 text-center"
      >
        <span className="font-mono text-xs uppercase tracking-widest text-[#BEF264]">
          It&apos;s Picnic Day · Live at Ndubuisi Kanu Park
        </span>
      </motion.div>
    );
  }

  const cells = [
    { label: "Days", value: time ? String(time.days).padStart(2, "0") : "--" },
    { label: "Hrs", value: time ? String(time.hours).padStart(2, "0") : "--" },
    { label: "Min", value: time ? String(time.minutes).padStart(2, "0") : "--" },
    { label: "Sec", value: time ? String(time.seconds).padStart(2, "0") : "--" },
  ];

  return (
    <div
      className={`grid grid-cols-4 gap-2 ${
        compact ? "p-3" : "p-4"
      } rounded-2xl bg-[#091C14] border border-white/15`}
    >
      {cells.map((c) => (
        <div
          key={c.label}
          className="flex flex-col items-center justify-center rounded-xl bg-[#143B2B] py-2.5 overflow-hidden"
        >
          <div className="relative h-7 sm:h-8 w-full flex items-center justify-center overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={c.value}
                initial={{ y: 14, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -14, opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="font-mono text-xl sm:text-2xl font-bold text-[#C8F558] tabular-nums"
              >
                {c.value}
              </motion.span>
            </AnimatePresence>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#F4F0E6]/70 mt-0.5">
            {c.label}
          </span>
        </div>
      ))}
    </div>
  );
}
