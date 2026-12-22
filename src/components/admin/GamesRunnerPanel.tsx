"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  EyeOff,
  Play,
  RefreshCw,
  Smartphone,
} from "lucide-react";
import type { AdminDashboardDTO } from "@/lib/types";
import { isAutoPilotVotingGame } from "@/lib/game-autopilot";
import {
  BTN_DESTRUCTIVE,
  BTN_ICON_SECONDARY,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLS,
  INPUT_CLS,
  LABEL_CLS,
  ToggleSwitch,
} from "@/components/admin/AdminUi";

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
  const [defaultAutoPilot, setDefaultAutoPilot] = useState(true);

  const activeSession =
    data.gameSessions.find((s) => s.status === "active") ?? null;
  const activeGame = activeSession
    ? data.games.find((g) => g.id === activeSession.gameId) ?? null
    : null;

  const guestMap = new Map(data.guests.map((g) => [g.id, g.displayName]));
  const checkedInGuests = data.guests.filter((g) => Boolean(g.checkedInAt));
  const eligibleVoters =
    checkedInGuests.length > 0 ? checkedInGuests : data.guests;
  const eligibleVoterIds = new Set(eligibleVoters.map((g) => g.id));
  const lockedInCount = activeSession
    ? Object.keys(activeSession.roundState.responses).filter((id) =>
        eligibleVoterIds.has(id)
      ).length
    : 0;
  const isVotingActiveGame = Boolean(
    activeGame && isAutoPilotVotingGame(activeGame.slug)
  );
  const isTriviaRace = Boolean(
    activeGame?.slug === "lagos_trivia" && activeSession?.roundState.trivia?.status
  );
  const triviaRaceStatus = activeSession?.roundState.trivia?.status;
  const triviaRaceProgressText = (() => {
    if (!isTriviaRace || !activeSession) return "";
    const trivia = activeSession.roundState.trivia!;
    const revealedTeams = data.teams.filter(
      (t) => t.isRevealed && t.members.length > 0
    );
    const totalQ = activeGame
      ? activeGame.prompts.filter(
          (p) => data.event.includeSpicyPrompts || p.tag !== "spicy"
        ).length
      : 30;
    if (trivia.status === "picking_captains") return "Picking Captains";
    if (trivia.status === "match_over") return "Race Complete";
    return revealedTeams
      .map((t) => {
        const prog = trivia.teamProgress?.[t.id];
        return `${t.name}: ${prog?.finishedAt ? "DONE" : `${Object.keys(prog?.answers ?? {}).length}/${totalQ}`}`;
      })
      .join(" · ");
  })();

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
      {/* Room Settings (Clean iOS Toggles) */}
      <section className={`${CARD_CLS} divide-y divide-neutral-100 py-3`}>
        <ToggleSwitch
          label="Auto-Pilot Mode"
          description="Auto-reveals when everyone votes or timer ends; talking games wait for Ready for Next Round."
          checked={defaultAutoPilot}
          disabled={busy}
          onChange={setDefaultAutoPilot}
        />
        <ToggleSwitch
          label="Spicy Questions"
          description="Include bolder prompts in Most Likely To, Unpopular Opinions, and Impostor."
          checked={data.event.includeSpicyPrompts}
          disabled={busy}
          onChange={(next) =>
            void toggleEventFlag("includeSpicyPrompts", next)
          }
        />
        <ToggleSwitch
          label="Show Leaderboard to Guests"
          description="Turn off to keep scores hidden until the awards reveal."
          checked={data.event.leaderboardVisible}
          disabled={busy}
          onChange={(next) => void toggleEventFlag("leaderboardVisible", next)}
        />
      </section>

      {/* Active Game Runner */}
      {activeSession && activeGame && (
        <section className="rounded-xl bg-white border-2 border-[#0E2A1F] p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-emerald-700">
                Active Game ·{" "}
                {isTriviaRace
                  ? triviaRaceProgressText
                  : isVotingActiveGame
                  ? `${lockedInCount} / ${eligibleVoters.length} locked in`
                  : `${Object.keys(activeSession.roundState.responses).length} responses`}
              </p>
              <h2 className="font-display text-xl font-bold text-neutral-900">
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
                className={BTN_SECONDARY}
              >
                <Smartphone className="h-4 w-4" />
                {data.event.screenDownActive
                  ? "End Phones Down"
                  : "Phones Down"}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void postGameAction({ action: "complete" })}
                className={BTN_DESTRUCTIVE}
              >
                <CheckCircle2 className="h-4 w-4" />
                End Game
              </button>
            </div>
          </div>

          {/* Prompt / Round Box */}
          <div className="rounded-xl bg-[#F4F5F6] border border-neutral-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-600">
                {isTriviaRace
                  ? `Knowledge Rival · ${triviaRaceProgressText}`
                  : activeGame.slug === "who_said_it"
                  ? "Anonymous Fun Fact"
                  : activeGame.slug === "who_dropped_track"
                  ? "Mystery Playlist Song"
                  : activeGame.slug === "impostor"
                  ? `Impostor Word ${promptIdx + 1} of ${Math.max(
                      1,
                      visiblePrompts.length
                    )}`
                  : `Prompt ${promptIdx + 1} of ${Math.max(
                      1,
                      visiblePrompts.length
                    )}`}
              </span>
              {!isTriviaRace && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void postGameAction({ action: "prev_prompt" })
                  }
                  className={`${BTN_ICON_SECONDARY} h-8 w-8`}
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
                  className={`${BTN_SECONDARY} h-8 px-3 text-xs`}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomText(
                      activeGame.slug === "impostor"
                        ? activeSession.roundState.impostorTopic ||
                            currentPrompt?.text ||
                            ""
                        : activeSession.roundState.customPromptText ||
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
                  className={`${BTN_SECONDARY} h-8 px-3 text-xs`}
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
              </div>
              )}
            </div>

            {isVotingActiveGame && (
              <div className="rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5">
                <ToggleSwitch
                  label="Auto-Pilot Active"
                  description="Auto-reveals when everyone locks in or timer ends; talking games wait for Ready for Next Round."
                  checked={Boolean(activeSession.roundState.autoPilot)}
                  disabled={busy}
                  onChange={(next) =>
                    void postGameAction({
                      action: "set_autopilot",
                      autoPilot: next,
                    })
                  }
                />
              </div>
            )}

            {editingPrompt ? (
              <div className="space-y-3">
                <div>
                  <label htmlFor="custom-prompt-text" className={LABEL_CLS}>
                    {activeGame.slug === "impostor"
                      ? "Custom Secret Word / Topic"
                      : "Custom Prompt"}
                  </label>
                  <input
                    id="custom-prompt-text"
                    value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
                    placeholder={
                      activeGame.slug === "impostor"
                        ? "e.g. Ikeja City Mall"
                        : "Enter prompt..."
                    }
                    className={INPUT_CLS}
                  />
                </div>
                {activeGame.slug === "would_you_rather" && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="custom-opt-a" className={LABEL_CLS}>
                        Option A
                      </label>
                      <input
                        id="custom-opt-a"
                        value={customA}
                        onChange={(e) => setCustomA(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label htmlFor="custom-opt-b" className={LABEL_CLS}>
                        Option B
                      </label>
                      <input
                        id="custom-opt-b"
                        value={customB}
                        onChange={(e) => setCustomB(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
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
                  className={BTN_PRIMARY}
                >
                  Apply Now
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <p className="font-display text-lg font-bold text-neutral-900">
                  {activeGame.slug === "who_said_it"
                    ? activeSession.roundState.whoSaidItQuote ||
                      "No fun facts submitted yet."
                    : activeGame.slug === "who_dropped_track"
                    ? activeSession.roundState.trackTitle
                      ? `${activeSession.roundState.trackTitle} — ${activeSession.roundState.trackArtist}`
                      : "No approved songs in playlist yet."
                    : activeGame.slug === "impostor"
                    ? activeSession.roundState.isRevealed
                      ? `Secret word: ${
                          activeSession.roundState.impostorTopic ||
                          currentPrompt?.text ||
                          "Ready"
                        }`
                      : "Secret word hidden until reveal (no host spoilers)"
                    : activeGame.slug === "charades"
                    ? "Secret Charades prompt hidden so everyone can play!"
                    : activeSession.roundState.customPromptText ||
                      currentPrompt?.text}
                </p>

                {activeGame.slug === "impostor" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <p className="text-xs font-medium text-[#0E2A1F]">
                      {activeSession.roundState.isRevealed ? (
                        <>
                          Impostor(s):{" "}
                          <strong>
                            {(activeSession.roundState.impostorIds ?? [])
                              .map((id) => guestMap.get(id) ?? id)
                              .join(" & ") || "None"}
                          </strong>
                        </>
                      ) : (
                        "Impostor(s) hidden until reveal (no host spoilers)"
                      )}
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void postGameAction({ action: "deal_roles" })
                      }
                      className={`${BTN_SECONDARY} h-8 px-3 text-xs`}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Re-deal Impostors
                    </button>
                  </div>
                )}

                {activeGame.slug === "who_said_it" &&
                  activeSession.roundState.whoSaidItAuthorId && (
                    <p className="text-xs font-medium text-[#0E2A1F]">
                      {activeSession.roundState.isRevealed ? (
                        <>
                          Written by:{" "}
                          <strong>
                            {guestMap.get(
                              activeSession.roundState.whoSaidItAuthorId
                            )}
                          </strong>
                        </>
                      ) : (
                        "Author hidden until reveal (no host spoilers)"
                      )}
                    </p>
                  )}

                {activeGame.slug === "who_dropped_track" &&
                  activeSession.roundState.trackSubmitterId && (
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <p className="font-medium text-[#0E2A1F]">
                        {activeSession.roundState.isRevealed ? (
                          <>
                            Picked by:{" "}
                            <strong>
                              {guestMap.get(
                                activeSession.roundState.trackSubmitterId
                              )}
                            </strong>
                          </>
                        ) : (
                          "Submitter hidden until reveal (no host spoilers)"
                        )}
                      </p>
                      {activeSession.roundState.trackSpotifyUrl && (
                        <a
                          href={activeSession.roundState.trackSpotifyUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="underline text-neutral-700 font-medium"
                        >
                          Open on Spotify
                        </a>
                      )}
                    </div>
                  )}

                {activeGame.slug === "lagos_trivia" && currentPrompt && (
                  <div className="space-y-1 pt-1">
                    {(["A", "B", "C", "D"] as const).map((letter) => {
                      const opt =
                        letter === "A"
                          ? currentPrompt.optionA
                          : letter === "B"
                          ? currentPrompt.optionB
                          : letter === "C"
                          ? currentPrompt.optionC
                          : currentPrompt.optionD;
                      if (!opt) return null;
                      return (
                        <p key={letter} className="text-xs text-neutral-700">
                          <span className="font-mono font-bold mr-1.5">
                            {letter}.
                          </span>
                          {opt}
                        </p>
                      );
                    })}
                    {activeSession.roundState.isRevealed &&
                      currentPrompt.answer && (
                        <p className="text-xs font-medium text-[#0E2A1F] pt-1">
                          Answer: <strong>{currentPrompt.answer}</strong>
                        </p>
                      )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Two Truths Hot Seat Controls */}
          {activeGame.slug === "two_truths" && (
            <div className="rounded-xl bg-[#F4F5F6] border border-neutral-200 p-4 space-y-3">
              <div className="max-w-xs">
                <label htmlFor="hot-seat-guest" className={LABEL_CLS}>
                  Guest on the Hot Seat
                </label>
                <select
                  id="hot-seat-guest"
                  value={activeSession.roundState.spotlightGuestId ?? ""}
                  onChange={(e) =>
                    void postGameAction({
                      action: "set_spotlight",
                      guestId: e.target.value,
                    })
                  }
                  className={INPUT_CLS}
                >
                  {data.guests.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.displayName}
                    </option>
                  ))}
                </select>
              </div>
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
                    className={BTN_PRIMARY}
                  >
                    Reveal Lie #{n}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Mafia Role Controls (NO spoilers while match is live!) */}
          {activeGame.slug === "mafia" &&
            activeSession.roundState.rolesByGuestId && (
              <div className="rounded-xl bg-[#F4F5F6] border border-neutral-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-neutral-700">
                    {activeSession.roundState.mafia?.phase === "game_over"
                      ? "Final Role Reveal"
                      : "Mafia Roles (Hidden until Game Over)"}
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void postGameAction({ action: "deal_roles" })
                    }
                    className={`${BTN_SECONDARY} h-8 px-3 text-xs`}
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Re-deal Roles
                  </button>
                </div>
                {activeSession.roundState.mafia?.phase === "game_over" ? (
                  <div className="grid sm:grid-cols-2 gap-1.5 text-xs">
                    {Object.entries(
                      activeSession.roundState.rolesByGuestId
                    ).map(([gId, role]) => (
                      <div
                        key={gId}
                        className="rounded-lg bg-white border border-neutral-200 px-3 py-2 flex items-center justify-between"
                      >
                        <span className="font-medium text-neutral-900">
                          {guestMap.get(gId) ?? gId}
                        </span>
                        <span className="font-semibold text-[#0E2A1F]">
                          {role}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-600">
                    App is moderating Phase:{" "}
                    <strong className="capitalize">
                      {activeSession.roundState.mafia?.phase ?? "peek"}
                    </strong>
                    . Roles stay hidden here so you can play too!
                  </p>
                )}
              </div>
            )}

          {/* Reveal / Hide Controls */}
          {activeGame.engineType === "digital_assisted" &&
            activeGame.slug !== "mafia" && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {(activeGame.slug === "who_said_it" ||
                  activeGame.slug === "who_dropped_track" ||
                  activeGame.slug === "two_truths" ||
                  activeGame.slug === "impostor") && (
                  <label
                    htmlFor="auto-award-check"
                    className="flex items-center gap-2 text-xs font-medium text-neutral-700 cursor-pointer"
                  >
                    <input
                      id="auto-award-check"
                      type="checkbox"
                      checked={autoAward}
                      onChange={(e) => setAutoAward(e.target.checked)}
                      className="h-4 w-4 accent-[#0E2A1F] rounded"
                    />
                    {activeGame.slug === "impostor"
                      ? "Auto-award points (+10 spotters / +20 surviving Impostor)"
                      : "Auto-award +10 pts to correct guesses"}
                  </label>
                )}

                {activeGame.slug !== "two_truths" && (
                  <div className="flex gap-2 ml-auto">
                    {isTriviaRace ? (
                      triviaRaceStatus === "racing" ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (
                              !window.confirm(
                                "End Knowledge Rival now and award final points + Speed Bonus?"
                              )
                            ) {
                              return;
                            }
                            void postGameAction({
                              action: "reveal_round",
                              autoAwardPoints: true,
                            });
                          }}
                          className={BTN_PRIMARY}
                        >
                          <Eye className="h-4 w-4" />
                          End &amp; Score Race
                        </button>
                      ) : null
                    ) : !activeSession.roundState.isRevealed ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void postGameAction({
                            action: "reveal_round",
                            autoAwardPoints: autoAward,
                          })
                        }
                        className={BTN_PRIMARY}
                      >
                        <Eye className="h-4 w-4" />
                        {activeGame.slug === "impostor"
                          ? "Reveal Impostor"
                          : activeGame.slug === "who_dropped_track"
                          ? "Reveal Who Picked It"
                          : "Reveal Results"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void postGameAction({ action: "hide_round" })
                        }
                        className={BTN_SECONDARY}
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

      {/* Games Library */}
      <section className={`${CARD_CLS} space-y-4`}>
        <div>
          <h2 className="font-display text-base font-bold text-neutral-900">
            Picnic Games ({data.games.length})
          </h2>
          <p className="text-xs text-neutral-500">
            Start a game live on guest phones or run it offline with Phones
            Down.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          {data.games.map((game) => {
            const isRunning = activeGame?.id === game.id;
            return (
              <div
                key={game.id}
                className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                  isRunning
                    ? "bg-emerald-50/60 border-[#0E2A1F]"
                    : "bg-[#F4F5F6] border-neutral-200"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-white border border-neutral-200 px-2.5 py-0.5 text-[11px] font-medium text-neutral-700">
                      {game.engineType === "digital_assisted"
                        ? "Phone + Room"
                        : "Offline"}
                    </span>
                    <span className="text-xs text-neutral-500">
                      {game.durationMinutes} min
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-neutral-900">
                    {game.name}
                  </h3>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {game.description}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busy || isRunning}
                  onClick={() =>
                    void postGameAction({
                      action: "start",
                      gameId: game.id,
                      autoPilot: defaultAutoPilot,
                    })
                  }
                  className={isRunning ? BTN_SECONDARY : BTN_PRIMARY}
                >
                  <Play className="h-3.5 w-3.5" />
                  {isRunning ? "Running Now" : "Start Game"}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
