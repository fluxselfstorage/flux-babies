"use client";

import { useState } from "react";
import {
  Eye,
  EyeOff,
  History,
  Lock,
  Plus,
  RefreshCw,
  Shuffle,
  Trash2,
  Unlock,
  Users,
} from "lucide-react";
import type { AdminDashboardDTO } from "@/lib/types";

export function RandomiserPanel({
  data,
  onRefresh,
}: {
  data: AdminDashboardDTO;
  onRefresh: () => Promise<void>;
}) {
  const [teamCount, setTeamCount] = useState(2);
  const [groupSize, setGroupSize] = useState(2);
  const [roundLabel, setRoundLabel] = useState("");
  const [newMission, setNewMission] = useState("");
  const [newNickname, setNewNickname] = useState("");
  const [renamingTeamId, setRenamingTeamId] = useState<string | null>(null);
  const [teamNameDraft, setTeamNameDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const checkedInCount = data.guests.filter((g) => Boolean(g.checkedInAt)).length;
  const teamsRevealed = data.teams.some((t) => t.isRevealed);
  const latestPairing = data.pairingRounds[0] ?? null;
  const assignedGuestIds = new Set(
    data.teams.flatMap((t) => t.members.map((m) => m.guestId))
  );
  const latecomers =
    data.teams.length > 0
      ? data.guests.filter(
          (g) => Boolean(g.checkedInAt) && !assignedGuestIds.has(g.id)
        )
      : [];

  async function postRandomiser(
    endpoint: "teams" | "pairings" | "missions",
    body: Record<string, unknown>
  ) {
    setBusy(true);
    try {
      await fetch(`/api/admin/randomiser/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Checked-In Eligibility Banner */}
      <div className="rounded-2xl bg-[#143B2B] border border-[#BEF264]/30 px-4 py-3 text-xs text-[#F7F5EE] flex items-center justify-between gap-2">
        <span>
          Only guests physically <strong>Checked In at the Park</strong> enter
          Team &amp; Pair randomisation.
        </span>
        <span className="shrink-0 font-mono font-bold text-[#BEF264]">
          {checkedInCount} eligible
        </span>
      </div>

      {/* 1. Balanced Team Generator */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#143B2B] font-bold">
              Draft → Lock → Reroll → Reveal
            </p>
            <h2 className="font-display text-xl font-extrabold flex items-center gap-2">
              <Users className="h-5 w-5 text-[#143B2B]" />
              Team Generator
            </h2>
          </div>

          {data.teams.length > 0 && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-mono font-bold ${
                teamsRevealed
                  ? "bg-[#BEF264] text-[#091C14]"
                  : "bg-[#EAE5D9] text-[#4B5563]"
              }`}
            >
              {teamsRevealed ? "LIVE ON GUEST SCREENS" : "PRIVATE DRAFT"}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-semibold text-[#4B5563]">
            Teams:
            <select
              value={teamCount}
              onChange={(e) => setTeamCount(Number(e.target.value))}
              className="ml-2 min-h-10 rounded-xl bg-white border border-[#EAE5D9] px-3 text-xs font-bold"
            >
              <option value={2}>2 Teams</option>
              <option value={3}>3 Teams</option>
              <option value={4}>4 Teams</option>
            </select>
          </label>

          <button
            type="button"
            disabled={busy || checkedInCount === 0}
            onClick={() =>
              void postRandomiser("teams", {
                action: "generate_draft",
                teamCount,
              })
            }
            className="min-h-10 rounded-xl bg-[#0E2A1F] text-[#BEF264] text-xs font-bold px-3.5 inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Generate Draft
          </button>

          {data.teams.length > 0 && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void postRandomiser("teams", { action: "reroll_unlocked" })
                }
                className="min-h-10 rounded-xl bg-[#EAE5D9] text-[#111827] text-xs font-bold px-3.5 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reroll Unlocked
              </button>

              {!teamsRevealed ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void postRandomiser("teams", { action: "reveal" })
                  }
                  className="min-h-10 rounded-xl bg-[#BEF264] text-[#091C14] text-xs font-extrabold px-4 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Reveal Teams to Guests
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void postRandomiser("teams", { action: "hide" })
                  }
                  className="min-h-10 rounded-xl bg-white border border-[#EAE5D9] text-[#4B5563] text-xs font-bold px-3.5 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  Hide Teams
                </button>
              )}
            </>
          )}
        </div>

        {data.teams.length > 0 ? (
          <>
            {latecomers.length > 0 && (
              <div className="rounded-2xl bg-[#BEF264]/45 border border-[#0E2A1F]/25 p-3.5 space-y-2">
                <p className="font-mono text-[11px] font-bold uppercase text-[#091C14]">
                  Latecomers Checked In Without a Team ({latecomers.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {latecomers.map((late) => (
                    <button
                      key={late.id}
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void postRandomiser("teams", {
                          action: "drop_latecomer",
                          guestId: late.id,
                        })
                      }
                      className="min-h-9 rounded-xl bg-[#0E2A1F] text-[#BEF264] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Drop {late.displayName} Into Smallest Team
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="grid sm:grid-cols-2 gap-3">
            {data.teams.map((team) => (
              <div
                key={team.id}
                className="rounded-2xl bg-white border border-[#EAE5D9] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  {renamingTeamId === team.id ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <input
                        value={teamNameDraft}
                        onChange={(e) => setTeamNameDraft(e.target.value)}
                        className="min-h-8 flex-1 rounded-lg border border-[#EAE5D9] px-2 text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await postRandomiser("teams", {
                            action: "rename_team",
                            teamId: team.id,
                            name: teamNameDraft,
                          });
                          setRenamingTeamId(null);
                        }}
                        className="rounded-lg bg-[#0E2A1F] text-[#BEF264] px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingTeamId(team.id);
                        setTeamNameDraft(team.name);
                      }}
                      className="font-display font-extrabold text-sm flex items-center gap-2 hover:underline cursor-pointer"
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: team.color }}
                      />
                      {team.name}
                    </button>
                  )}
                  <span className="font-mono text-[11px] text-[#4B5563]">
                    {team.members.length} members
                  </span>
                </div>

                <div className="space-y-1.5">
                  {team.members.map((m) => (
                    <div
                      key={m.guestId}
                      className="flex items-center justify-between rounded-xl bg-[#F7F5EE] px-3 py-2 text-xs"
                    >
                      <span className="font-semibold">{m.displayName}</span>
                      <button
                        type="button"
                        onClick={() =>
                          void postRandomiser("teams", {
                            action: "toggle_lock",
                            guestId: m.guestId,
                          })
                        }
                        className={`rounded-lg px-2 py-1 inline-flex items-center gap-1 font-semibold cursor-pointer ${
                          m.isLocked
                            ? "bg-[#0E2A1F] text-[#BEF264]"
                            : "bg-white text-[#4B5563]"
                        }`}
                      >
                        {m.isLocked ? (
                          <>
                            <Lock className="h-3 w-3" /> Locked
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3 w-3" /> Lock
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            </div>
          </>
        ) : (
          <p className="text-xs text-[#4B5563]">
            Check in guests at the park first, then generate a private draft
            here.
          </p>
        )}
      </section>

      {/* 2. Repeat-Avoiding Pair / Group Generator */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-extrabold flex items-center gap-2">
              <Shuffle className="h-5 w-5 text-[#143B2B]" />
              Pair &amp; Discussion Group Generator
            </h2>
            <p className="text-xs text-[#4B5563]">
              Checks previous rounds to avoid repeated pairings.
            </p>
          </div>
          {latestPairing && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-mono font-bold ${
                latestPairing.isRevealed
                  ? "bg-[#BEF264] text-[#091C14]"
                  : "bg-[#EAE5D9] text-[#4B5563]"
              }`}
            >
              {latestPairing.isRevealed ? "REVEALED" : "DRAFT"}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={groupSize}
            onChange={(e) => setGroupSize(Number(e.target.value))}
            className="min-h-10 rounded-xl bg-white border border-[#EAE5D9] px-3 text-xs font-bold"
          >
            <option value={2}>Pairs (2)</option>
            <option value={3}>Trios (3)</option>
            <option value={4}>Groups of 4</option>
          </select>

          <input
            value={roundLabel}
            onChange={(e) => setRoundLabel(e.target.value)}
            placeholder="Round label (optional)"
            className="min-h-10 rounded-xl bg-white border border-[#EAE5D9] px-3 text-xs"
          />

          <button
            type="button"
            disabled={busy || checkedInCount < 2}
            onClick={() => {
              void postRandomiser("pairings", {
                action: "generate_draft",
                groupSize,
                label: roundLabel,
              });
              setRoundLabel("");
            }}
            className="min-h-10 rounded-xl bg-[#0E2A1F] text-[#BEF264] text-xs font-bold px-3.5 disabled:opacity-40 cursor-pointer"
          >
            New Draft Round
          </button>

          {latestPairing && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void postRandomiser("pairings", { action: "reroll" })
                }
                className="min-h-10 rounded-xl bg-[#EAE5D9] text-[#111827] text-xs font-bold px-3.5 cursor-pointer"
              >
                Reroll
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void postRandomiser("pairings", {
                    action: latestPairing.isRevealed ? "hide" : "reveal",
                    roundId: latestPairing.id,
                  })
                }
                className="min-h-10 rounded-xl bg-[#BEF264] text-[#091C14] text-xs font-extrabold px-4 cursor-pointer"
              >
                {latestPairing.isRevealed ? "Hide Round" : "Reveal Round"}
              </button>
            </>
          )}
        </div>

        {latestPairing && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {latestPairing.groups.map((grp) => (
              <div
                key={grp.groupIndex}
                className="rounded-2xl bg-white border border-[#EAE5D9] p-3.5 space-y-1.5"
              >
                <p className="font-mono text-[10px] uppercase text-[#4B5563]">
                  Group #{grp.groupIndex + 1}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {grp.members.map((m) => (
                    <span
                      key={m.guestId}
                      className="rounded-lg bg-[#F7F5EE] px-2.5 py-1 text-xs font-semibold"
                    >
                      {m.displayName}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Missions & Nicknames Drafts + Pools */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-extrabold">
              Missions &amp; Nickname Drafts
            </h2>
            <p className="text-xs text-[#4B5563]">
              Pre-stage drafts, lock favourites, then push to checked-in guests.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void postRandomiser("missions", { action: "generate_drafts" })
              }
              className="min-h-10 rounded-xl bg-[#0E2A1F] text-[#BEF264] text-xs font-bold px-3.5 cursor-pointer"
            >
              Fill Missing Drafts
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void postRandomiser("missions", {
                  action: "reroll_unlocked_drafts",
                })
              }
              className="min-h-10 rounded-xl bg-[#EAE5D9] text-[#111827] text-xs font-bold px-3.5 cursor-pointer"
            >
              Reroll Unlocked
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void postRandomiser("missions", { action: "reveal_drafts" })
              }
              className="min-h-10 rounded-xl bg-[#BEF264] text-[#091C14] text-xs font-extrabold px-4 cursor-pointer"
            >
              Apply Drafts to Checked-In
            </button>
          </div>
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {data.guests.map((g) => (
            <div
              key={g.id}
              className="rounded-2xl bg-white border border-[#EAE5D9] p-3 flex items-start justify-between gap-3 text-xs"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="font-bold">
                  {g.displayName} ·{" "}
                  <span className="text-[#143B2B]">
                    {g.nickname || g.nicknameDraft || "Unassigned"}
                  </span>
                </p>
                <p className="text-[#4B5563]">
                  {g.secretMission || g.secretMissionDraft || "No mission"}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void postRandomiser("missions", {
                    action: "toggle_lock",
                    guestId: g.id,
                  })
                }
                className={`shrink-0 rounded-lg px-2.5 py-1 font-semibold cursor-pointer ${
                  g.missionLocked
                    ? "bg-[#0E2A1F] text-[#BEF264]"
                    : "bg-[#EAE5D9] text-[#4B5563]"
                }`}
              >
                {g.missionLocked ? "Locked" : "Lock"}
              </button>
            </div>
          ))}
        </div>

        {/* Editable Seed Pools */}
        <div className="grid md:grid-cols-2 gap-4 pt-2">
          <div className="rounded-2xl bg-white border border-[#EAE5D9] p-4 space-y-2.5">
            <p className="font-display font-bold text-sm">
              Mission Pool ({data.missionPool.length})
            </p>
            <div className="flex gap-2">
              <input
                value={newMission}
                onChange={(e) => setNewMission(e.target.value)}
                placeholder="Add new secret mission..."
                className="flex-1 min-h-9 rounded-xl border border-[#EAE5D9] px-3 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newMission.trim()) return;
                  await postRandomiser("missions", {
                    action: "add_pool_item",
                    pool: "mission",
                    text: newMission,
                  });
                  setNewMission("");
                }}
                className="min-h-9 rounded-xl bg-[#0E2A1F] text-[#BEF264] px-3 text-xs font-bold cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {data.missionPool.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-xs bg-[#F7F5EE] rounded-xl px-2.5 py-1.5"
                >
                  <span className="line-clamp-1">{item.text}</span>
                  <button
                    type="button"
                    onClick={() =>
                      void postRandomiser("missions", {
                        action: "delete_pool_item",
                        pool: "mission",
                        itemId: item.id,
                      })
                    }
                    className="text-red-700 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#EAE5D9] p-4 space-y-2.5">
            <p className="font-display font-bold text-sm">
              Nickname Pool ({data.nicknamePool.length})
            </p>
            <div className="flex gap-2">
              <input
                value={newNickname}
                onChange={(e) => setNewNickname(e.target.value)}
                placeholder="Add new playful alias..."
                className="flex-1 min-h-9 rounded-xl border border-[#EAE5D9] px-3 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newNickname.trim()) return;
                  await postRandomiser("missions", {
                    action: "add_pool_item",
                    pool: "nickname",
                    text: newNickname,
                  });
                  setNewNickname("");
                }}
                className="min-h-9 rounded-xl bg-[#0E2A1F] text-[#BEF264] px-3 text-xs font-bold cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {data.nicknamePool.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-xs bg-[#F7F5EE] rounded-xl px-2.5 py-1.5"
                >
                  <span className="truncate">{item.text}</span>
                  <button
                    type="button"
                    onClick={() =>
                      void postRandomiser("missions", {
                        action: "delete_pool_item",
                        pool: "nickname",
                        itemId: item.id,
                      })
                    }
                    className="text-red-700 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Assignment History */}
      {data.assignmentHistory.length > 0 && (
        <section className="rounded-3xl bg-[#143B2B] border border-white/10 text-[#F7F5EE] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#BEF264]">
            <History className="h-4 w-4" />
            Assignment History ({data.assignmentHistory.length})
          </div>
          <div className="space-y-1.5 max-h-44 overflow-y-auto">
            {data.assignmentHistory.map((h) => (
              <div
                key={h.id}
                className="rounded-xl bg-[#091C14]/70 px-3 py-2 flex items-center justify-between text-xs"
              >
                <span className="font-semibold capitalize">
                  {h.assignmentType} revealed by {h.createdBy}
                </span>
                <span className="font-mono text-[11px] text-[#F7F5EE]/65">
                  {new Date(h.createdAt).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
