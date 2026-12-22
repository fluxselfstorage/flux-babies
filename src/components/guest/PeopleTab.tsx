"use client";

import { motion } from "framer-motion";
import { Shuffle, CheckCircle2 } from "lucide-react";
import type { GuestDashboardDTO } from "@/lib/types";
import { ParkQuoteWall } from "@/components/guest/ParkQuoteWall";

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
      {/* Attendance Hero Strip */}
      <div className="rounded-2xl bg-[#0E2A1F] p-5 text-white flex items-center justify-between gap-3 shadow-sm">
        <div>
          <p className="text-xs font-medium text-emerald-300">Attendance</p>
          <h2 className="font-display text-xl font-bold tracking-tight mt-0.5">
            {checkedInGuests.length} of {data.attendees.length} at the Park
          </h2>
        </div>
        <span className="font-mono text-base font-bold bg-white/12 text-white px-3 py-1.5 rounded-xl tabular-nums">
          {checkedInGuests.length}/{data.attendees.length}
        </span>
      </div>

      {/* Revealed Pair / Discussion Group */}
      {data.revealedPairingRound && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-white border border-[#0E2A1F]/20 p-4 space-y-3"
        >
          <span className="text-xs font-semibold text-[#0E2A1F] flex items-center gap-1.5">
            <Shuffle className="h-3.5 w-3.5 text-emerald-600" />
            {data.revealedPairingRound.label}
          </span>
          {myPairGroup ? (
            <div className="space-y-2">
              <p className="font-display text-base font-bold text-[#111827]">
                Your Pair / Group
              </p>
              <div className="flex flex-wrap gap-1.5">
                {myPairGroup.members.map((m) => (
                  <span
                    key={m.guestId}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      m.guestId === data.self.id
                        ? "bg-[#0E2A1F] text-white"
                        : "bg-[#F4F5F6] text-[#111827] border border-[#E5E7EB]"
                    }`}
                  >
                    {m.displayName}
                    {m.guestId === data.self.id ? " (You)" : ""}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#6B7280]">
              Scan the Park QR when you arrive to join the next pairing.
            </p>
          )}
        </motion.div>
      )}

      {/* Revealed Teams */}
      {data.revealedTeams.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#6B7280] px-1">Teams</p>
          <div className="rounded-2xl bg-white border border-[#E5E7EB] divide-y divide-[#F3F4F6] overflow-hidden">
            {data.revealedTeams.map((team) => {
              const isMine = myTeam?.id === team.id;
              return (
                <div key={team.id} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: team.color }}
                      />
                      <h3 className="font-display text-base font-bold text-[#111827]">
                        {team.name}
                      </h3>
                    </div>
                    {isMine && (
                      <span className="rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold">
                        Your Team
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {team.members.map((m) => (
                      <span
                        key={m.guestId}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium border ${
                          m.guestId === data.self.id
                            ? "bg-[#0E2A1F] text-white border-[#0E2A1F]"
                            : "bg-[#F4F5F6] text-[#111827] border-[#E5E7EB]"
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

      {/* Guest List */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#6B7280] px-1">
          Everyone ({data.attendees.length})
        </p>
        <div className="rounded-2xl bg-white border border-[#E5E7EB] divide-y divide-[#F3F4F6] overflow-hidden">
          {data.attendees.map((person) => {
            const isSelf = person.id === data.self.id;
            return (
              <div
                key={person.id}
                className="px-4 py-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-medium text-sm text-[#111827] truncate">
                    {person.displayName}
                    {isSelf && (
                      <span className="ml-1.5 text-xs font-semibold text-[#0E2A1F]">
                        (You)
                      </span>
                    )}
                  </p>
                  {person.nickname && (
                    <p className="text-xs text-[#6B7280] truncate">
                      {person.nickname}
                    </p>
                  )}
                </div>
                {person.checkedInAt ? (
                  <span className="shrink-0 rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    At Park
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-[#F4F5F6] text-[#6B7280] px-2.5 py-0.5 text-[11px] font-medium capitalize">
                    {person.rsvpStatus === "going"
                      ? "Going"
                      : person.rsvpStatus === "not_going"
                      ? "Out"
                      : person.rsvpStatus === "maybe"
                      ? "Maybe"
                      : "Pending"}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Out-of-Context Park Quote Wall */}
      <ParkQuoteWall
        quotes={data.parkQuotes}
        attendees={data.attendees}
        onRefresh={onRefresh}
      />
    </div>
  );
}
