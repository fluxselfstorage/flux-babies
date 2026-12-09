"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Camera,
  Check,
  Disc3,
  ExternalLink,
  Eye,
  Gamepad2,
  Lock,
  Sparkles,
} from "lucide-react";
import type {
  ActiveGamePublicDTO,
  GuestDashboardDTO,
  MafiaRole,
} from "@/lib/types";
import { SecretMissionCard } from "@/components/guest/SecretMissionCard";
import { LivePollCard } from "@/components/guest/LivePollCard";

const MAFIA_POWER: Record<MafiaRole, string> = {
  Mafia: "Blend in by day. Quietly eliminate one villager each night with fellow Mafia.",
  Doctor: "Each night, choose one player to protect from elimination.",
  Detective: "Each night, inspect one player to learn if they are Mafia.",
  Villager: "Read the room, spot the lies, and vote out the Mafia during the day.",
};

function ActiveGameCard({
  activeGame,
  data,
  onRefresh,
}: {
  activeGame: ActiveGamePublicDTO;
  data: GuestDashboardDTO;
  onRefresh: () => Promise<void>;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [rolePeeked, setRolePeeked] = useState(false);

  const { game } = activeGame;
  const checkedInCrew = data.attendees.filter((a) => Boolean(a.checkedInAt));
  const voteCrew = checkedInCrew.length > 0 ? checkedInCrew : data.attendees;

  async function submitChoice(choice: string) {
    if (activeGame.isRevealed) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/games/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ choice }),
      });
      if (res.ok) await onRefresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      key={`${activeGame.sessionId}-${activeGame.promptIndex}-${activeGame.isRevealed}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl bg-[#F4F0E6] text-[#111827] border-2 border-[#C8F558] p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="rounded bg-[#0B2118] text-[#C8F558] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider">
          LIVE GAME // {game.engineType === "digital_assisted" ? "INTERACTIVE" : "OFFLINE"}
        </span>
        <span className="font-mono text-[11px] font-bold text-[#4B5563]">
          {activeGame.totalResponses} response
          {activeGame.totalResponses === 1 ? "" : "s"}
        </span>
      </div>

      <div>
        <h2 className="font-display text-2xl font-extrabold tracking-tight">
          {game.name}
        </h2>
        <p className="text-xs text-[#4B5563] mt-1">{game.instructions}</p>
      </div>

      {/* 1. Who's Most Likely To & Who Said It? */}
      {(game.slug === "most_likely_to" || game.slug === "who_said_it") && (
        <div className="space-y-3">
          <div className="rounded-xl bg-[#0B2118] text-[#F4F0E6] p-4 space-y-1.5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#C8F558]">
              {game.slug === "who_said_it"
                ? "ANONYMOUS RSVP SECRET AMMO"
                : `PROMPT ${activeGame.promptIndex + 1} OF ${Math.max(
                    1,
                    activeGame.totalPrompts
                  )}`}
            </p>
            <p className="font-display text-lg font-bold leading-snug">
              {game.slug === "who_said_it"
                ? `“${activeGame.currentPrompt?.text ?? "Waiting for prompt..."}”`
                : activeGame.currentPrompt?.text ?? "Ready!"}
            </p>
          </div>

          {!activeGame.isRevealed ? (
            <div className="grid grid-cols-2 gap-2">
              {voteCrew.map((person) => {
                const selected = activeGame.myChoice === person.id;
                return (
                  <button
                    key={person.id}
                    type="button"
                    disabled={submitting}
                    onClick={() => void submitChoice(person.id)}
                    className={`min-h-11 rounded-xl px-3 py-2 text-xs font-bold border text-left flex items-center justify-between gap-1.5 cursor-pointer transition ${
                      selected
                        ? "bg-[#0B2118] text-[#C8F558] border-[#0B2118]"
                        : "bg-white text-[#111827] border-[#111827]/15 hover:border-[#0B2118]"
                    }`}
                  >
                    <span className="truncate">{person.displayName}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5">
              {game.slug === "who_said_it" && activeGame.revealedAuthorName && (
                <div className="rounded-xl bg-[#C8F558] text-[#0B2118] p-3.5 font-display text-base font-extrabold">
                  Written by: {activeGame.revealedAuthorName}
                </div>
              )}
              {(activeGame.tally ?? []).map((row) => {
                const pct =
                  activeGame.totalResponses > 0
                    ? Math.round((row.count / activeGame.totalResponses) * 100)
                    : 0;
                return (
                  <div
                    key={row.key}
                    className="relative rounded-xl bg-white border border-[#111827]/15 overflow-hidden px-3.5 py-2.5 flex items-center justify-between text-xs font-bold"
                  >
                    <div
                      className="absolute inset-y-0 left-0 bg-[#C8F558]/50"
                      style={{ width: `${pct}%` }}
                    />
                    <span className="relative z-10">{row.label}</span>
                    <span className="relative z-10 font-mono">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 1b. Who Dropped This Track? */}
      {game.slug === "who_dropped_track" && (
        <div className="space-y-3">
          <div className="rounded-xl bg-[#0B2118] text-[#F4F0E6] p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {activeGame.currentTrack?.artworkUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeGame.currentTrack.artworkUrl}
                  alt={activeGame.currentTrack.title}
                  className="h-12 w-12 rounded-lg object-cover shrink-0"
                />
              ) : (
                <div className="h-12 w-12 rounded-lg bg-[#143B2B] flex items-center justify-center shrink-0">
                  <Disc3 className="h-5 w-5 text-[#C8F558]" />
                </div>
              )}
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-widest text-[#C8F558]">
                  SECRET PLAYLIST MYSTERY
                </p>
                <p className="font-display text-lg font-extrabold truncate">
                  {activeGame.currentTrack?.title ?? "Waiting for approved tracks..."}
                </p>
                {activeGame.currentTrack?.artist && (
                  <p className="text-xs text-[#F4F0E6]/75 truncate">
                    {activeGame.currentTrack.artist}
                  </p>
                )}
              </div>
            </div>
            {activeGame.currentTrack?.spotifyUrl && (
              <a
                href={activeGame.currentTrack.spotifyUrl}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 rounded-xl bg-[#C8F558] text-[#0B2118] px-3 py-2 font-mono text-[11px] font-bold uppercase inline-flex items-center gap-1"
              >
                Listen
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {!activeGame.isRevealed ? (
            <div className="grid grid-cols-2 gap-2">
              {voteCrew.map((person) => {
                const selected = activeGame.myChoice === person.id;
                return (
                  <button
                    key={person.id}
                    type="button"
                    disabled={submitting}
                    onClick={() => void submitChoice(person.id)}
                    className={`min-h-11 rounded-xl px-3 py-2 text-xs font-bold border text-left flex items-center justify-between gap-1.5 cursor-pointer transition ${
                      selected
                        ? "bg-[#0B2118] text-[#C8F558] border-[#0B2118]"
                        : "bg-white text-[#111827] border-[#111827]/15 hover:border-[#0B2118]"
                    }`}
                  >
                    <span className="truncate">{person.displayName}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeGame.revealedAuthorName && (
                <div className="rounded-xl bg-[#C8F558] text-[#0B2118] p-3.5 font-display text-base font-extrabold">
                  Dropped by: {activeGame.revealedAuthorName}!
                </div>
              )}
              {(activeGame.tally ?? []).map((row) => {
                const pct =
                  activeGame.totalResponses > 0
                    ? Math.round((row.count / activeGame.totalResponses) * 100)
                    : 0;
                return (
                  <div
                    key={row.key}
                    className="relative rounded-xl bg-white border border-[#111827]/15 overflow-hidden px-3.5 py-2.5 flex items-center justify-between text-xs font-bold"
                  >
                    <div
                      className="absolute inset-y-0 left-0 bg-[#C8F558]/50"
                      style={{ width: `${pct}%` }}
                    />
                    <span className="relative z-10">{row.label}</span>
                    <span className="relative z-10 font-mono">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. Would You Rather / Hot Take Split */}
      {game.slug === "would_you_rather" && activeGame.currentPrompt && (
        <div className="space-y-3">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#4B5563]">
            {activeGame.currentPrompt.text}
          </p>

          {(["A", "B"] as const).map((letter) => {
            const label =
              letter === "A"
                ? activeGame.currentPrompt?.optionA ?? "Option A"
                : activeGame.currentPrompt?.optionB ?? "Option B";
            const selected = activeGame.myChoice === letter;
            const row = activeGame.tally?.find((t) => t.key === letter);
            const pct =
              activeGame.isRevealed && activeGame.totalResponses > 0 && row
                ? Math.round((row.count / activeGame.totalResponses) * 100)
                : 0;

            return (
              <button
                key={letter}
                type="button"
                disabled={submitting || activeGame.isRevealed}
                onClick={() => void submitChoice(letter)}
                className={`relative w-full min-h-14 rounded-xl border text-left overflow-hidden transition ${
                  selected
                    ? "border-[#0B2118] bg-white ring-2 ring-[#0B2118]"
                    : "border-[#111827]/15 bg-white"
                } ${!activeGame.isRevealed ? "cursor-pointer" : ""}`}
              >
                {activeGame.isRevealed && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-y-0 left-0 bg-[#C8F558]/60"
                  />
                )}
                <div className="relative z-10 p-3.5 flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">
                    <span className="font-mono text-xs mr-2 text-[#143B2B]">
                      [{letter}]
                    </span>
                    {label}
                  </span>
                  {activeGame.isRevealed && row && (
                    <span className="font-mono text-xs font-extrabold shrink-0">
                      {pct}% ({row.count})
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* 3. Two Truths & a Lie (Hot Seat) */}
      {game.slug === "two_truths" && (
        <div className="space-y-3">
          <div className="rounded-xl bg-[#0B2118] text-[#F4F0E6] p-4 flex items-center justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#C8F558]">
                ON THE HOT SEAT
              </p>
              <p className="font-display text-xl font-extrabold">
                {activeGame.spotlightGuestName ?? "Organiser picking..."}
              </p>
            </div>
            <Sparkles className="h-5 w-5 text-[#C8F558]" />
          </div>

          {!activeGame.isRevealed ? (
            <div className="grid grid-cols-3 gap-2">
              {["1", "2", "3"].map((num) => {
                const selected = activeGame.myChoice === num;
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={submitting}
                    onClick={() => void submitChoice(num)}
                    className={`min-h-14 rounded-xl border font-display text-base font-extrabold cursor-pointer ${
                      selected
                        ? "bg-[#0B2118] text-[#C8F558] border-[#0B2118]"
                        : "bg-white text-[#111827] border-[#111827]/15"
                    }`}
                  >
                    Lie #{num}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              {activeGame.revealedCorrectChoice && (
                <div className="rounded-xl bg-[#C8F558] text-[#0B2118] p-3 font-display font-extrabold text-sm">
                  The lie was Statement #{activeGame.revealedCorrectChoice}!
                  {activeGame.myChoice === activeGame.revealedCorrectChoice
                    ? " You nailed it (+10 pts)!"
                    : ""}
                </div>
              )}
              {(activeGame.tally ?? []).map((row) => (
                <div
                  key={row.key}
                  className="rounded-xl bg-white border border-[#111827]/15 px-3.5 py-2.5 flex items-center justify-between text-xs font-bold"
                >
                  <span>{row.label}</span>
                  <span className="font-mono">{row.count} guesses</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Mafia / Werewolf Private Hold-to-Peek Role Card */}
      {game.slug === "mafia" && (
        <div
          className="rounded-xl bg-[#0B2118] text-[#F4F0E6] p-4 space-y-3 select-none"
          onPointerDown={() => setRolePeeked(true)}
          onPointerUp={() => setRolePeeked(false)}
          onPointerLeave={() => setRolePeeked(false)}
          onPointerCancel={() => setRolePeeked(false)}
        >
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-[#C8F558]">
            <span className="flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" />
              PRIVATE ROLE DEAL
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setRolePeeked((v) => !v);
              }}
              className="underline cursor-pointer"
            >
              {rolePeeked ? "Hide" : "Peek"}
            </button>
          </div>
          {activeGame.mySecretRole ? (
            rolePeeked ? (
              <div className="rounded-lg bg-[#C8F558] text-[#0B2118] p-3.5 space-y-1">
                <p className="font-display text-2xl font-extrabold">
                  {activeGame.mySecretRole}
                </p>
                <p className="text-xs font-semibold">
                  {MAFIA_POWER[activeGame.mySecretRole]}
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[#C8F558]/40 p-4 text-center space-y-1">
                <Eye className="h-5 w-5 mx-auto text-[#C8F558]" />
                <p className="font-mono text-xs font-bold">
                  PRESS &amp; HOLD TO PEEK YOUR ROLE
                </p>
              </div>
            )
          ) : (
            <p className="text-xs text-[#F4F0E6]/75">
              Check in at the park so the organiser can deal you a role!
            </p>
          )}
        </div>
      )}

      {/* 5. Offline Games (Charades, Real Talk Swap, Music Guessing, Photo Scavenger, Trivia) */}
      {game.engineType === "offline" && (
        <div className="space-y-3">
          {game.slug === "photo_scavenger" ? (
            <div className="space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#4B5563] font-bold">
                TEAM PHOTO CHECKLIST
              </p>
              <div className="rounded-xl bg-white border border-[#111827]/15 divide-y divide-[#111827]/10">
                {game.prompts.map((p, idx) => (
                  <div
                    key={p.id}
                    className="px-3.5 py-2.5 text-xs font-semibold flex items-start gap-2"
                  >
                    <span className="font-mono text-[#143B2B]">
                      0{idx + 1}
                    </span>
                    <span>{p.text}</span>
                  </div>
                ))}
              </div>
              {data.event.sharedAlbumUrl && (
                <a
                  href={data.event.sharedAlbumUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full min-h-11 rounded-xl bg-[#0B2118] text-[#C8F558] font-display font-bold text-xs px-4 inline-flex items-center justify-center gap-2"
                >
                  <Camera className="h-4 w-4" />
                  Upload Shots to Shared Album
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          ) : (
            activeGame.currentPrompt && (
              <div className="rounded-xl bg-[#0B2118] text-[#F4F0E6] p-4 space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-widest text-[#C8F558]">
                  ACTIVE PROMPT
                </p>
                <p className="font-display text-lg font-bold leading-snug">
                  {activeGame.currentPrompt.text}
                </p>
              </div>
            )
          )}
        </div>
      )}
    </motion.div>
  );
}

export function GamesTab({
  data,
  onToggleMission,
  onRefresh,
}: {
  data: GuestDashboardDTO;
  onToggleMission: () => Promise<void>;
  onRefresh: () => Promise<void>;
}) {
  return (
    <div className="space-y-4">
      {data.activeGame && (
        <ActiveGameCard
          activeGame={data.activeGame}
          data={data}
          onRefresh={onRefresh}
        />
      )}

      {data.polls.map((poll) => (
        <LivePollCard key={poll.id} poll={poll} onRefresh={onRefresh} />
      ))}

      <SecretMissionCard
        nickname={data.self.nickname}
        secretMission={data.self.secretMission}
        missionCompleted={data.self.missionCompleted}
        missionsUnlocked={data.self.missionsUnlocked}
        onToggleComplete={onToggleMission}
      />

      {/* Curated 10-Game Lineup */}
      <div className="rounded-2xl bg-[#F4F0E6] text-[#111827] border border-[#111827]/15 overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#111827]/12 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gamepad2 className="h-4 w-4 text-[#143B2B]" />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#143B2B]">
              PICNIC GAME LINEUP ({data.gamesLibrary.length})
            </span>
          </div>
        </div>
        <div className="divide-y divide-[#111827]/10">
          {data.gamesLibrary.map((g, idx) => (
            <div key={g.id} className="px-4 py-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display font-bold text-sm">
                  <span className="font-mono text-xs text-[#4B5563] mr-2">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  {g.name}
                </p>
                <span className="shrink-0 rounded bg-[#E5DFD0] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#111827]">
                  {g.format}
                </span>
              </div>
              <p className="text-xs text-[#4B5563]">{g.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
