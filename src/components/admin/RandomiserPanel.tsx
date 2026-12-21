"use client";

import { useState } from "react";
import {
  Eye,
  EyeOff,
  Lock,
  Plus,
  RefreshCw,
  Shuffle,
  Trash2,
  Unlock,
} from "lucide-react";
import type { AdminDashboardDTO } from "@/lib/types";
import {
  BTN_ICON_DESTRUCTIVE,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLS,
  INPUT_CLS,
  LABEL_CLS,
} from "@/components/admin/AdminUi";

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
    <div className="space-y-5">
      {/* Eligibility Summary */}
      <div className="rounded-xl bg-white border border-neutral-200 px-4 py-3 text-xs text-neutral-600 flex items-center justify-between gap-2">
        <span>
          Only guests checked in at the park are included in Teams and Pairings.
        </span>
        <span className="shrink-0 font-semibold text-[#0E2A1F] tabular-nums">
          {checkedInCount} checked in
        </span>
      </div>

      {/* 1. Teams */}
      <section className={`${CARD_CLS} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-neutral-900">
              Teams
            </h2>
            <p className="text-xs text-neutral-500">
              Generate balanced teams, lock anyone in place, then reveal when
              ready.
            </p>
          </div>

          {data.teams.length > 0 && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                teamsRevealed
                  ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                  : "bg-neutral-100 text-neutral-600"
              }`}
            >
              {teamsRevealed ? "Visible to guests" : "Private draft"}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="w-36">
            <label htmlFor="team-count-select" className={LABEL_CLS}>
              Number of Teams
            </label>
            <select
              id="team-count-select"
              value={teamCount}
              onChange={(e) => setTeamCount(Number(e.target.value))}
              className={INPUT_CLS}
            >
              <option value={2}>2 Teams</option>
              <option value={3}>3 Teams</option>
              <option value={4}>4 Teams</option>
            </select>
          </div>

          <button
            type="button"
            disabled={busy || checkedInCount === 0}
            onClick={() =>
              void postRandomiser("teams", {
                action: "generate_draft",
                teamCount,
              })
            }
            className={BTN_PRIMARY}
          >
            <Shuffle className="h-4 w-4" />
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
                className={BTN_SECONDARY}
              >
                <RefreshCw className="h-4 w-4" />
                Reroll Unlocked
              </button>

              {!teamsRevealed ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void postRandomiser("teams", { action: "reveal" })
                  }
                  className={BTN_PRIMARY}
                >
                  <Eye className="h-4 w-4" />
                  Reveal Teams
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void postRandomiser("teams", { action: "hide" })
                  }
                  className={BTN_SECONDARY}
                >
                  <EyeOff className="h-4 w-4" />
                  Hide Teams
                </button>
              )}
            </>
          )}
        </div>

        {data.teams.length > 0 ? (
          <div className="space-y-4">
            {latecomers.length > 0 && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-2">
                <p className="text-xs font-semibold text-amber-900">
                  Late arrivals without a team ({latecomers.length})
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
                      className={`${BTN_PRIMARY} h-9 px-3 text-xs`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add {late.displayName} to Smallest Team
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              {data.teams.map((team) => (
                <div
                  key={team.id}
                  className="rounded-xl bg-[#F4F5F6] border border-neutral-200 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    {renamingTeamId === team.id ? (
                      <div className="flex items-end gap-1.5 flex-1">
                        <div className="flex-1">
                          <label
                            htmlFor={`rename-team-${team.id}`}
                            className="block text-[11px] font-medium text-neutral-600 mb-1"
                          >
                            Team Name
                          </label>
                          <input
                            id={`rename-team-${team.id}`}
                            value={teamNameDraft}
                            onChange={(e) => setTeamNameDraft(e.target.value)}
                            className={`${INPUT_CLS} h-8 text-xs`}
                          />
                        </div>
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
                          className={`${BTN_PRIMARY} h-8 px-3 text-xs`}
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
                        className="font-semibold text-sm text-neutral-900 flex items-center gap-2 hover:underline cursor-pointer"
                      >
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: team.color }}
                        />
                        {team.name}
                      </button>
                    )}
                    <span className="text-xs text-neutral-500">
                      {team.members.length} members
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {team.members.map((m) => (
                      <div
                        key={m.guestId}
                        className="flex items-center justify-between rounded-lg bg-white border border-neutral-200 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-neutral-900">
                          {m.displayName}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void postRandomiser("teams", {
                              action: "toggle_lock",
                              guestId: m.guestId,
                            })
                          }
                          className={`rounded-lg px-2 py-1 inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer border ${
                            m.isLocked
                              ? "bg-[#0E2A1F] text-white border-[#0E2A1F]"
                              : "bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50"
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
          </div>
        ) : (
          <p className="text-xs text-neutral-500">
            Check in guests first, then generate a team draft here.
          </p>
        )}
      </section>

      {/* 2. Pairings */}
      <section className={`${CARD_CLS} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-neutral-900">
              Pairings &amp; Small Groups
            </h2>
            <p className="text-xs text-neutral-500">
              Automatically avoids repeating pairs from previous rounds.
            </p>
          </div>
          {latestPairing && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                latestPairing.isRevealed
                  ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                  : "bg-neutral-100 text-neutral-600"
              }`}
            >
              {latestPairing.isRevealed ? "Revealed" : "Draft"}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="w-36">
            <label htmlFor="pairing-group-size" className={LABEL_CLS}>
              Group Size
            </label>
            <select
              id="pairing-group-size"
              value={groupSize}
              onChange={(e) => setGroupSize(Number(e.target.value))}
              className={INPUT_CLS}
            >
              <option value={2}>Pairs (2)</option>
              <option value={3}>Trios (3)</option>
              <option value={4}>Groups of 4</option>
            </select>
          </div>

          <div className="flex-1 min-w-[180px]">
            <label htmlFor="pairing-round-label" className={LABEL_CLS}>
              Round Label (Optional)
            </label>
            <input
              id="pairing-round-label"
              value={roundLabel}
              onChange={(e) => setRoundLabel(e.target.value)}
              placeholder="e.g. Real Talk Round 1"
              className={INPUT_CLS}
            />
          </div>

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
            className={BTN_PRIMARY}
          >
            New Round
          </button>

          {latestPairing && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void postRandomiser("pairings", { action: "reroll" })
                }
                className={BTN_SECONDARY}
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
                className={
                  latestPairing.isRevealed ? BTN_SECONDARY : BTN_PRIMARY
                }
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
                className="rounded-xl bg-[#F4F5F6] border border-neutral-200 p-3.5 space-y-2"
              >
                <p className="text-xs font-medium text-neutral-500">
                  Group {grp.groupIndex + 1}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {grp.members.map((m) => (
                    <span
                      key={m.guestId}
                      className="rounded-lg bg-white border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-900"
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

      {/* 3. Secret Missions & Aliases (Collapsed to avoid accidental spoilers) */}
      <details className="rounded-xl bg-white border border-[#E7E3DA] p-4">
        <summary className="text-xs font-semibold text-neutral-600 cursor-pointer select-none">
          Advanced Pools &amp; History (Hidden to avoid spoiling Secret Missions)
        </summary>
        <div className="pt-4">
      <section className={`${CARD_CLS} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-neutral-900">
              Secret Missions &amp; Aliases
            </h2>
            <p className="text-xs text-neutral-500">
              Draft private missions and nicknames, lock favorites, then push to
              checked-in guests.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void postRandomiser("missions", { action: "generate_drafts" })
              }
              className={BTN_SECONDARY}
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
              className={BTN_SECONDARY}
            >
              Reroll Unlocked
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void postRandomiser("missions", { action: "reveal_drafts" })
              }
              className={BTN_PRIMARY}
            >
              Apply to Checked-In
            </button>
          </div>
        </div>

        <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-xl max-h-72 overflow-y-auto">
          {data.guests.map((g) => (
            <div
              key={g.id}
              className="px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs bg-white"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="font-semibold text-neutral-900">
                  {g.displayName} ·{" "}
                  <span className="text-[#0E2A1F]">
                    {g.nickname || g.nicknameDraft || "Unassigned"}
                  </span>
                </p>
                <p className="text-neutral-500">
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
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer border ${
                  g.missionLocked
                    ? "bg-[#0E2A1F] text-white border-[#0E2A1F]"
                    : "bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50"
                }`}
              >
                {g.missionLocked ? "Locked" : "Lock"}
              </button>
            </div>
          ))}
        </div>

        {/* Mission & Nickname Pools */}
        <div className="grid md:grid-cols-2 gap-4 pt-1">
          <div className="rounded-xl bg-[#F4F5F6] border border-neutral-200 p-4 space-y-3">
            <div>
              <label htmlFor="new-mission-pool" className={LABEL_CLS}>
                Mission Pool ({data.missionPool.length})
              </label>
              <div className="flex gap-2">
                <input
                  id="new-mission-pool"
                  value={newMission}
                  onChange={(e) => setNewMission(e.target.value)}
                  placeholder="Add a new secret mission..."
                  className={`${INPUT_CLS} flex-1`}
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
                  className={BTN_PRIMARY}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {data.missionPool.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-xs bg-white border border-neutral-200 rounded-lg px-3 py-2"
                >
                  <span className="line-clamp-1 text-neutral-800">
                    {item.text}
                  </span>
                  <button
                    type="button"
                    aria-label="Remove mission"
                    onClick={() =>
                      void postRandomiser("missions", {
                        action: "delete_pool_item",
                        pool: "mission",
                        itemId: item.id,
                      })
                    }
                    className={`${BTN_ICON_DESTRUCTIVE} h-7 w-7 border-0`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#F4F5F6] border border-neutral-200 p-4 space-y-3">
            <div>
              <label htmlFor="new-nickname-pool" className={LABEL_CLS}>
                Nickname Pool ({data.nicknamePool.length})
              </label>
              <div className="flex gap-2">
                <input
                  id="new-nickname-pool"
                  value={newNickname}
                  onChange={(e) => setNewNickname(e.target.value)}
                  placeholder="Add a new nickname..."
                  className={`${INPUT_CLS} flex-1`}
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
                  className={BTN_PRIMARY}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {data.nicknamePool.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-xs bg-white border border-neutral-200 rounded-lg px-3 py-2"
                >
                  <span className="truncate text-neutral-800">{item.text}</span>
                  <button
                    type="button"
                    aria-label="Remove nickname"
                    onClick={() =>
                      void postRandomiser("missions", {
                        action: "delete_pool_item",
                        pool: "nickname",
                        itemId: item.id,
                      })
                    }
                    className={`${BTN_ICON_DESTRUCTIVE} h-7 w-7 border-0`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
        </div>
      </details>
    </div>
  );
}
