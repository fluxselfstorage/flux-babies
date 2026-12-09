"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Shuffle } from "lucide-react";
import type { GuestDashboardDTO } from "@/lib/types";
import { OverheardWall } from "@/components/guest/OverheardWall";

export function PeopleTab({
  data,
  onRefresh,
}: {
  data: GuestDashboardDTO;
  onRefresh: () => Promise<void>;
}) {
  const checkedInGuests = data.attendees.filter((a) => Boolean(a.checkedInAt));
  const myTeam = data.revealedTeams.find((t) =>
    t.members.some((m) => m.guestId === data.self.id)
  );
  const myPairGroup = data.revealedPairingRound?.groups.find((g) =>
    g.members.some((m) => m.guestId === data.self.id)
  );

  return (
    <div className="space-y-4">
      {/* Roll Call Strip */}
      <div className="rounded-2xl bg-[#143B2B] border border-white/15 p-5 text-[#F4F0E6] flex items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8F558]">
            ROLL CALL // LIVE
          </p>
          <h2 className="font-display text-2xl font-extrabold tracking-tight mt-0.5">
            {checkedInGuests.length} of {data.attendees.length} at the Park
          </h2>
        </div>
        <span className="font-mono text-lg font-bold bg-[#C8F558] text-[#0B2118] px-3 py-1.5 rounded-xl tabular-nums">
          {checkedInGuests.length}/{data.attendees.length}
        </span>
      </div>

      {/* Revealed Pair / Discussion Group */}
      {data.revealedPairingRound && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-[#C8F558] text-[#0B2118] border border-[#0B2118]/20 p-5 space-y-3"
        >
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] flex items-center gap-1.5">
            <Shuffle className="h-3.5 w-3.5" />
            {data.revealedPairingRound.label}
          </span>
          {myPairGroup ? (
            <div className="space-y-2">
              <p className="font-display text-xl font-extrabold tracking-tight">
                Your Pair / Group
              </p>
              <div className="flex flex-wrap gap-1.5">
                {myPairGroup.members.map((m) => (
                  <span
                    key={m.guestId}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      m.guestId === data.self.id
                        ? "bg-[#0B2118] text-[#C8F558]"
                        : "bg-[#F4F0E6] text-[#111827]"
                    }`}
                  >
                    {m.displayName}
                    {m.guestId === data.self.id ? " (You)" : ""}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs font-medium">
              Scan the Park Gate QR to join the next random pairing!
            </p>
          )}
        </motion.div>
      )}

      {/* Revealed Teams */}
      {data.revealedTeams.length > 0 && (
        <div className="space-y-2.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C8F558] px-1">
            OFFICIAL TEAMS
          </p>
          <div className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 divide-y divide-[#111827]/12 overflow-hidden">
            {data.revealedTeams.map((team) => {
              const isMine = myTeam?.id === team.id;
              return (
                <div
                  key={team.id}
                  className={`p-4 space-y-2.5 ${
                    isMine ? "bg-[#F4F0E6]" : "bg-[#F4F0E6]/85"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-xs"
                        style={{ backgroundColor: team.color }}
                      />
                      <h3 className="font-display text-lg font-extrabold tracking-tight">
                        {team.name}
                      </h3>
                    </div>
                    {isMine && (
                      <span className="rounded bg-[#0B2118] text-[#C8F558] px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                        YOUR SQUAD
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {team.members.map((m) => (
                      <span
                        key={m.guestId}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold border ${
                          m.guestId === data.self.id
                            ? "bg-[#0B2118] text-[#C8F558] border-[#0B2118]"
                            : "bg-white text-[#111827] border-[#111827]/10"
                        }`}
                      >
                        {m.displayName}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Overheard at the Park Quote Wall */}
      <OverheardWall
        quotes={data.parkQuotes}
        attendees={data.attendees}
        onRefresh={onRefresh}
      />

      {/* Crew Directory */}
      <div className="space-y-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#F4F0E6]/70 px-1">
          THE CREW ({data.attendees.length})
        </p>
        <div className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 divide-y divide-[#111827]/12 overflow-hidden">
          {data.attendees.map((person) => {
            const isSelf = person.id === data.self.id;
            return (
              <div
                key={person.id}
                className="px-4 py-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">
                    {person.displayName}
                    {isSelf && (
                      <span className="ml-1.5 text-[11px] font-mono text-[#143B2B]">
                        (YOU)
                      </span>
                    )}
                  </p>
                  {person.nickname && (
                    <p className="font-mono text-[11px] text-[#4B5563] truncate">
                      {person.nickname}
                    </p>
                  )}
                </div>
                {person.checkedInAt ? (
                  <span className="shrink-0 rounded bg-[#C8F558] text-[#0B2118] px-2.5 py-1 font-mono text-[10px] font-bold uppercase flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    AT PARK
                  </span>
                ) : (
                  <span className="shrink-0 rounded bg-[#E5DFD0] text-[#4B5563] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase">
                    {person.rsvpStatus.replace("_", " ")}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
