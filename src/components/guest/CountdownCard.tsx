"use client";

import { useEffect, useState } from "react";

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
  variant = "hero",
}: {
  targetDate: string;
  variant?: "hero" | "standalone";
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
      <div className="rounded-xl bg-white/10 px-3.5 py-2.5 text-center">
        <span className="text-xs font-semibold text-emerald-300">
          It&apos;s Picnic Day · Live at Ndubuisi Kanu Park
        </span>
      </div>
    );
  }

  const cells = [
    { label: "Days", value: time ? String(time.days).padStart(2, "0") : "--" },
    { label: "Hrs", value: time ? String(time.hours).padStart(2, "0") : "--" },
    { label: "Min", value: time ? String(time.minutes).padStart(2, "0") : "--" },
    { label: "Sec", value: time ? String(time.seconds).padStart(2, "0") : "--" },
  ];

  if (variant === "standalone") {
    return (
      <div className="grid grid-cols-4 gap-2 rounded-2xl bg-[#0E2A1F] p-3">
        {cells.map((c) => (
          <div
            key={c.label}
            className="flex flex-col items-center justify-center rounded-xl bg-white/8 py-2"
          >
            <span className="font-mono text-xl font-bold text-white tabular-nums">
              {c.value}
            </span>
            <span className="text-[10px] font-medium text-white/60 mt-0.5">
              {c.label}
            </span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-4 gap-2">
      {cells.map((c) => (
        <div
          key={c.label}
          className="flex flex-col items-center justify-center rounded-xl bg-white/10 py-2"
        >
          <span className="font-mono text-lg sm:text-xl font-bold text-white tabular-nums leading-tight">
            {c.value}
          </span>
          <span className="text-[10px] font-medium text-white/65 mt-0.5">
            {c.label}
          </span>
        </div>
      ))}
    </div>
  );
}
