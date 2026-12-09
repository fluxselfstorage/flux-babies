"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  Gamepad2,
  Play,
  RefreshCw,
  Smartphone,
} from "lucide-react";
import type { AdminDashboardDTO } from "@/lib/types";

export function GamesRunnerPanel({
  data,
  onRefresh,
}: {
  data: AdminDashboardDTO;
  onRefresh: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState(false);
  const [customText, setCustomText] = useState("");
  const [customA, setCustomA] = useState("");
  const [customB, setCustomB] = useState("");
  const [autoAward, setAutoAward] = useState(true);

  const activeSession =
    data.gameSessions.find((s) => s.status === "active") ?? null;
  const activeGame = activeSession
    ? data.games.find((g) => g.id === activeSession.gameId) ?? null
    : null;

  const guestMap = new Map(data.guests.map((g) => [g.id, g.displayName]));

  const visiblePrompts = activeGame
    ? activeGame.prompts.filter(
        (p) => data.event.includeSpicyPrompts || p.tag !== "spicy"
      )
    : [];
  const promptIdx = activeSession?.roundState.promptIndex ?? 0;
  const currentPrompt =
    visiblePrompts.length > 0
      ? visiblePrompts[promptIdx % visiblePrompts.length]
      : null;

  async function postGameAction(body: Record<string, unknown>) {
    setBusy(true);
    try {
      await fetch("/api/admin/games/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function toggleEventFlag(
    key: "includeSpicyPrompts" | "leaderboardVisible",
    val: boolean
  ) {
    setBusy(true);
    try {
      await fetch("/api/admin/event", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: val }),
      });
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Room Controls: Spice Toggle + Leaderboard Toggle */}
      <div className="grid sm:grid-cols-2 gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void toggleEventFlag(
              "includeSpicyPrompts",
              !data.event.includeSpicyPrompts
            )
          }
          className={`min-h-12 rounded-2xl px-4 py-3 flex items-center justify-between text-xs font-bold border cursor-pointer ${
            data.event.includeSpicyPrompts
              ? "bg-[#BEF264] text-[#091C14] border-[#091C14]/30"
              : "bg-[#F7F5EE] text-[#111827] border-[#EAE5D9]"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Flame className="h-4 w-4" />
            Include Mildly Spicy Prompts (HR-Safe)
          </span>
          <span className="font-mono uppercase">
            {data.event.includeSpicyPrompts ? "ON" : "OFF"}
          </span>
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void toggleEventFlag(
              "leaderboardVisible",
              !data.event.leaderboardVisible
            )
          }
          className={`min-h-12 rounded-2xl px-4 py-3 flex items-center justify-between text-xs font-bold border cursor-pointer ${
            data.event.leaderboardVisible
              ? "bg-[#F7F5EE] text-[#091C14] border-[#BEF264]"
              : "bg-[#143B2B] text-[#F7F5EE] border-white/15"
          }`}
        >
          <span>Guest Leaderboard Visibility</span>
          <span className="font-mono uppercase">
            {data.event.leaderboardVisible ? "VISIBLE" : "HIDDEN"}
          </span>
        </button>
      </div>

      {/* Active Game Runner */}
      {activeSession && activeGame && (
        <section className="rounded-3xl bg-[#091C14] border-2 border-[#BEF264] text-[#F7F5EE] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#BEF264]">
                ACTIVE GAME SESSION ·{" "}
                {Object.keys(activeSession.roundState.responses).length}{" "}
                RESPONSES
              </span>
              <h2 className="font-display text-2xl font-extrabold">
                {activeGame.name}
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/admin/event", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      screenDownActive: !data.event.screenDownActive,
                      screenDownTitle: activeGame.name,
                      screenDownInstructions: activeGame.instructions,
                    }),
                  });
                  await onRefresh();
                }}
                className="min-h-10 rounded-xl bg-[#143B2B] text-[#BEF264] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Smartphone className="h-3.5 w-3.5" />
                {data.event.screenDownActive
                  ? "End Screen-Down"
                  : "Launch Screen-Down"}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void postGameAction({ action: "complete" })}
                className="min-h-10 rounded-xl bg-red-500 text-white px-3.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                End Game
              </button>
            </div>
          </div>

          {/* Prompt Display + Controls */}
          <div className="rounded-2xl bg-[#143B2B] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[#BEF264] uppercase">
                {activeGame.slug === "who_said_it"
                  ? "RSVP SECRET AMMO PROMPT"
                  : activeGame.slug === "who_dropped_track"
                  ? "SECRET SPOTIFY DROP MYSTERY"
                  : `PROMPT ${promptIdx + 1} OF ${Math.max(
                      1,
                      visiblePrompts.length
                    )} · ${currentPrompt?.tag?.toUpperCase() ?? "FUN"}`}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void postGameAction({ action: "prev_prompt" })
                  }
                  className="h-9 w-9 rounded-xl bg-[#091C14] flex items-center justify-center cursor-pointer"
                  aria-label="Previous prompt"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void postGameAction({ action: "next_prompt" })
                  }
                  className="min-h-9 rounded-xl bg-[#091C14] px-3 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  Next / Skip
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomText(
                      activeSession.roundState.customPromptText ||
                        currentPrompt?.text ||
                        ""
                    );
                    setCustomA(
                      activeSession.roundState.customOptionA ||
                        currentPrompt?.optionA ||
                        ""
                    );
                    setCustomB(
                      activeSession.roundState.customOptionB ||
                        currentPrompt?.optionB ||
                        ""
                    );
                    setEditingPrompt((v) => !v);
                  }}
                  className="min-h-9 rounded-xl bg-white/10 px-3 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
              </div>
            </div>

            {editingPrompt ? (
              <div className="space-y-2">
                <input
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="Custom prompt text"
                  className="w-full min-h-10 rounded-xl bg-[#091C14] border border-white/15 px-3 text-sm"
                />
                {activeGame.slug === "would_you_rather" && (
                  <div className="grid sm:grid-cols-2 gap-2">
                    <input
                      value={customA}
                      onChange={(e) => setCustomA(e.target.value)}
                      placeholder="Option A"
                      className="min-h-10 rounded-xl bg-[#091C14] border border-white/15 px-3 text-xs"
                    />
                    <input
                      value={customB}
                      onChange={(e) => setCustomB(e.target.value)}
                      placeholder="Option B"
                      className="min-h-10 rounded-xl bg-[#091C14] border border-white/15 px-3 text-xs"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    await postGameAction({
                      action: "edit_prompt",
                      customPromptText: customText,
                      ...(activeGame.slug === "would_you_rather"
                        ? { customOptionA: customA, customOptionB: customB }
                        : {}),
                    });
                    setEditingPrompt(false);
                  }}
                  className="min-h-9 rounded-xl bg-[#BEF264] text-[#091C14] px-4 text-xs font-extrabold cursor-pointer"
                >
                  Apply Live Prompt
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <p className="font-display text-lg font-bold">
                  {activeGame.slug === "who_said_it"
                    ? activeSession.roundState.whoSaidItQuote ||
                      "No RSVP fun facts found yet — guests can add them in Home!"
                    : activeGame.slug === "who_dropped_track"
                    ? activeSession.roundState.trackTitle
                      ? `${activeSession.roundState.trackTitle} — ${activeSession.roundState.trackArtist}`
                      : "No approved songs in playlist yet!"
                    : activeSession.roundState.customPromptText ||
                      currentPrompt?.text}
                </p>
                {activeGame.slug === "who_said_it" &&
                  activeSession.roundState.whoSaidItAuthorId && (
                    <p className="font-mono text-xs text-[#BEF264]">
                      Organiser Eyes Only — Author:{" "}
                      {guestMap.get(activeSession.roundState.whoSaidItAuthorId)}
                    </p>
                  )}
                {activeGame.slug === "who_dropped_track" &&
                  activeSession.roundState.trackSubmitterId && (
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <p className="font-mono text-[#BEF264]">
                        Organiser Eyes Only — Dropped by:{" "}
                        {guestMap.get(activeSession.roundState.trackSubmitterId)}
                      </p>
                      {activeSession.roundState.trackSpotifyUrl && (
                        <a
                          href={activeSession.roundState.trackSpotifyUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="underline text-[#F7F5EE] font-mono"
                        >
                          Open Track in Spotify
                        </a>
                      )}
                    </div>
                  )}
                {activeGame.slug === "lagos_trivia" && currentPrompt?.answer && (
                  <p className="font-mono text-xs text-[#BEF264]">
                    Admin Answer Key: {currentPrompt.answer}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Two Truths Hot Seat Controls */}
          {activeGame.slug === "two_truths" && (
            <div className="rounded-2xl bg-[#143B2B] p-4 space-y-3">
              <label className="text-xs font-bold block">
                Hot Seat Guest:
                <select
                  value={activeSession.roundState.spotlightGuestId ?? ""}
                  onChange={(e) =>
                    void postGameAction({
                      action: "set_spotlight",
                      guestId: e.target.value,
                    })
                  }
                  className="ml-2 min-h-9 rounded-xl bg-[#091C14] border border-white/15 px-3 text-xs"
                >
                  {data.guests.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.displayName}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex flex-wrap gap-2">
                {["1", "2", "3"].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void postGameAction({
                        action: "reveal_round",
                        correctChoice: n,
                        autoAwardPoints: autoAward,
                      })
                    }
                    className="min-h-10 rounded-xl bg-[#BEF264] text-[#091C14] px-3.5 text-xs font-extrabold cursor-pointer"
                  >
                    Reveal Lie is #{n}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Mafia Role Cheat Sheet */}
          {activeGame.slug === "mafia" &&
            activeSession.roundState.rolesByGuestId && (
              <div className="rounded-2xl bg-[#143B2B] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-xs uppercase text-[#BEF264]">
                    Moderator Role Cheat-Sheet
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void postGameAction({ action: "deal_roles" })
                    }
                    className="min-h-9 rounded-xl bg-[#091C14] text-[#BEF264] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Re-deal Roles
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 gap-1.5 text-xs">
                  {Object.entries(activeSession.roundState.rolesByGuestId).map(
                    ([gId, role]) => (
                      <div
                        key={gId}
                        className="rounded-xl bg-[#091C14]/70 px-3 py-1.5 flex items-center justify-between"
                      >
                        <span>{guestMap.get(gId) ?? gId}</span>
                        <span className="font-mono font-bold text-[#BEF264]">
                          {role}
                        </span>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}

          {/* Generic Reveal / Hide Controls */}
          {activeGame.engineType === "digital_assisted" &&
            activeGame.slug !== "mafia" && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                {(activeGame.slug === "who_said_it" ||
                  activeGame.slug === "who_dropped_track" ||
                  activeGame.slug === "two_truths") && (
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoAward}
                      onChange={(e) => setAutoAward(e.target.checked)}
                      className="h-4 w-4 accent-[#BEF264]"
                    />
                    Auto-award +10 pts to correct guessers
                  </label>
                )}

                {activeGame.slug !== "two_truths" && (
                  <div className="flex gap-2 ml-auto">
                    {!activeSession.roundState.isRevealed ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void postGameAction({
                            action: "reveal_round",
                            autoAwardPoints: autoAward,
                          })
                        }
                        className="min-h-11 rounded-2xl bg-[#BEF264] text-[#091C14] font-display font-extrabold text-xs px-5 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="h-4 w-4" />
                        {activeGame.slug === "who_dropped_track"
                          ? "Reveal Submitter to Guests"
                          : "Reveal Results to Guests"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void postGameAction({ action: "hide_round" })
                        }
                        className="min-h-11 rounded-2xl bg-white/10 text-[#F7F5EE] font-bold text-xs px-4 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <EyeOff className="h-4 w-4" />
                        Hide Results
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
        </section>
      )}

      {/* 10-Game Library */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Gamepad2 className="h-5 w-5 text-[#143B2B]" />
          <div>
            <h2 className="font-display text-xl font-extrabold">
              Curated Game Library ({data.games.length}) — 70% Chaos / 30% Connection
            </h2>
            <p className="text-xs text-[#4B5563]">
              Launch any game live onto guest phones or run offline with
              Screen-Down mode.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          {data.games.map((game) => {
            const isRunning = activeGame?.id === game.id;
            return (
              <div
                key={game.id}
                className={`rounded-2xl p-4 border flex flex-col justify-between gap-3 ${
                  isRunning
                    ? "bg-[#BEF264]/35 border-[#0E2A1F]"
                    : "bg-white border-[#EAE5D9]"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[#EAE5D9] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#111827]">
                      {game.engineType === "digital_assisted"
                        ? "Phone + Room"
                        : "Offline"}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-[#4B5563]">
                      {game.durationMinutes}m · {game.vibeTag}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-extrabold">
                    {game.name}
                  </h3>
                  <p className="text-xs text-[#4B5563]">{game.description}</p>
                </div>

                <button
                  type="button"
                  disabled={busy || isRunning}
                  onClick={() =>
                    void postGameAction({ action: "start", gameId: game.id })
                  }
                  className="min-h-10 rounded-xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-xs px-4 inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  {isRunning ? "Currently Running" : "Launch Game"}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
