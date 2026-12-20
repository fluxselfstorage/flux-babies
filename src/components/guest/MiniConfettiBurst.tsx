"use client";

import { motion } from "framer-motion";

const PARTICLES = [
  { x: -64, y: -56, color: "#10B981", rotate: -35, size: 7 },
  { x: -42, y: -74, color: "#F59E0B", rotate: 28, size: 6 },
  { x: -18, y: -82, color: "#0E2A1F", rotate: -18, size: 7 },
  { x: 12, y: -78, color: "#F43F5E", rotate: 42, size: 6 },
  { x: 38, y: -70, color: "#10B981", rotate: -50, size: 7 },
  { x: 64, y: -52, color: "#F59E0B", rotate: 30, size: 6 },
  { x: -58, y: -24, color: "#34D399", rotate: 60, size: 5 },
  { x: 56, y: -20, color: "#FB7185", rotate: -40, size: 5 },
  { x: -28, y: -44, color: "#FBBF24", rotate: 15, size: 6 },
  { x: 26, y: -48, color: "#14532D", rotate: -22, size: 6 },
];

export function MiniConfettiBurst({ triggerKey }: { triggerKey: string }) {
  return (
    <div
      key={triggerKey}
      aria-hidden="true"
      className="pointer-events-none relative h-0 w-full flex justify-center overflow-visible z-20"
    >
      {PARTICLES.map((p, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
          animate={{
            opacity: [1, 1, 0],
            x: p.x,
            y: [0, p.y, p.y + 42],
            scale: [0.4, 1.15, 0.85],
            rotate: p.rotate * 2,
          }}
          transition={{
            duration: 0.95,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="absolute rounded-[2px]"
          style={{
            width: p.size,
            height: p.size * 1.4,
            backgroundColor: p.color,
          }}
        />
      ))}
    </div>
  );
}
