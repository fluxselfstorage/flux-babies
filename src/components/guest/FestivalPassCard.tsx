"use client";

import type { GuestSelfDTO } from "@/lib/types";

export function FestivalPassCard({ self }: { self: GuestSelfDTO }) {
  const serial = `FB26 · PASS #${String(self.passNumber).padStart(2, "0")} · IKEJA`;
  const isAtPark = Boolean(self.checkedInAt);

  return (
    <div className="relative rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 overflow-hidden">
      {/* Top stub section */}
      <div className="px-4 pt-3.5 pb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#4B5563]">
            {serial}
          </p>
          <p className="font-display text-xl font-extrabold tracking-tight truncate mt-0.5">
            {self.displayName}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-md px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider border ${
            isAtPark
              ? "bg-[#C8F558] text-[#0B2118] border-[#0B2118]/20"
              : "bg-[#E5DFD0] text-[#111827] border-[#111827]/15"
          }`}
        >
          {isAtPark ? "AT PARK" : "PRE-EVENT PASS"}
        </span>
      </div>

      {/* Perforated tear line with side notches */}
      <div className="relative flex items-center">
        <span className=" -ml-2.5 h-5 w-5 rounded-full bg-[#0B2118] border-r border-[#111827]/15 shrink-0" />
        <div className="flex-1 border-t-2 border-dashed border-[#111827]/20 mx-1" />
        <span className="-mr-2.5 h-5 w-5 rounded-full bg-[#0B2118] border-l border-[#111827]/15 shrink-0" />
      </div>

      {/* Bottom metadata */}
      <div className="px-4 py-2.5 flex items-center justify-between gap-2 text-[11px] font-mono text-[#4B5563]">
        <span className="truncate">
          {self.nickname ? `ALIAS // ${self.nickname.toUpperCase()}` : "NDUBUISI KANU PARK"}
        </span>
        <span className="shrink-0 font-bold text-[#0B2118]">DEC 23 · 12PM</span>
      </div>
    </div>
  );
}
