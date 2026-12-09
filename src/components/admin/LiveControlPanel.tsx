"use client";

import { useState } from "react";
import {
  Camera,
  Eye,
  EyeOff,
  ListChecks,
  MapPin,
  Megaphone,
  MessageSquareQuote,
  Pin,
  PinOff,
  Plus,
  Radio,
  Save,
  Smartphone,
  Trash2,
} from "lucide-react";
import type { AdminDashboardDTO, StageKey } from "@/lib/types";

export function LiveControlPanel({
  data,
  onRefresh,
}: {
  data: AdminDashboardDTO;
  onRefresh: () => Promise<void>;
}) {
  const activeStage =
    data.stages.find((s) => s.stageKey === data.event.activeStageKey) ??
    data.stages[0];

  const [stageTitle, setStageTitle] = useState(activeStage?.title ?? "");
  const [stageInstructions, setStageInstructions] = useState(
    activeStage?.instructions ?? ""
  );
  const [editingStageKey, setEditingStageKey] = useState<StageKey | null>(null);

  const [screenTitle, setScreenTitle] = useState(
    data.event.screenDownTitle || "Put Your Phone Away"
  );
  const [screenBody, setScreenBody] = useState(
    data.event.screenDownInstructions ||
      "Look up, talk to someone new, and make real memories."
  );

  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annPinned, setAnnPinned] = useState(true);

  const [parkSpotNote, setParkSpotNote] = useState(data.event.parkSpotNote);
  const [parkSpotMapUrl, setParkSpotMapUrl] = useState(
    data.event.parkSpotMapUrl
  );
  const [checklist, setChecklist] = useState<string[]>(
    data.event.bringChecklist
  );
  const [newChecklistItem, setNewChecklistItem] = useState("");
  const [sharedAlbumUrl, setSharedAlbumUrl] = useState(
    data.event.sharedAlbumUrl
  );
  const [dressCode, setDressCode] = useState(data.event.dressCode);
  const [bankName, setBankName] = useState(data.event.contributionBankName);
  const [accountNumber, setAccountNumber] = useState(
    data.event.contributionAccountNumber
  );
  const [accountName, setAccountName] = useState(
    data.event.contributionAccountName
  );
  const [amountNote, setAmountNote] = useState(
    data.event.contributionAmountNote
  );

  const [busyKey, setBusyKey] = useState<string | null>(null);

  async function patchEvent(payload: Record<string, unknown>, key: string) {
    setBusyKey(key);
    try {
      await fetch("/api/admin/event", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      await onRefresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleStageSelect(stageKey: StageKey) {
    const picked = data.stages.find((s) => s.stageKey === stageKey);
    if (picked) {
      setStageTitle(picked.title);
      setStageInstructions(picked.instructions);
      setEditingStageKey(stageKey);
    }
    await patchEvent({ activeStageKey: stageKey }, `stage-${stageKey}`);
  }

  async function handleSaveStageCopy(e: React.FormEvent) {
    e.preventDefault();
    const targetKey = editingStageKey ?? data.event.activeStageKey;
    await patchEvent(
      {
        stageUpdate: {
          stageKey: targetKey,
          title: stageTitle,
          instructions: stageInstructions,
        },
      },
      "save-stage"
    );
  }

  async function handlePostAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    setBusyKey("ann-post");
    try {
      const res = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: annTitle,
          body: annBody,
          isPinned: annPinned,
        }),
      });
      if (res.ok) {
        setAnnTitle("");
        setAnnBody("");
        await onRefresh();
      }
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Stage Switcher */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#143B2B] font-bold">
              Event Run-of-Show
            </p>
            <h2 className="font-display text-xl font-extrabold">
              Live Stage Switcher
            </h2>
          </div>
          <span className="rounded-full bg-[#0E2A1F] text-[#BEF264] px-3 py-1 text-xs font-mono font-bold flex items-center gap-1.5">
            <Radio className="h-3.5 w-3.5" />
            {activeStage?.title}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {data.stages.map((stage) => {
            const active = stage.stageKey === data.event.activeStageKey;
            return (
              <button
                key={stage.id}
                type="button"
                disabled={busyKey !== null}
                onClick={() => void handleStageSelect(stage.stageKey)}
                className={`min-h-14 rounded-2xl px-3 py-2.5 text-left transition cursor-pointer border ${
                  active
                    ? "bg-[#0E2A1F] text-[#BEF264] border-[#0E2A1F] shadow-md"
                    : "bg-white text-[#111827] border-[#EAE5D9] hover:border-[#0E2A1F]"
                }`}
              >
                <p className="font-display font-bold text-xs leading-tight">
                  {stage.title}
                </p>
                <p
                  className={`text-[10px] font-mono mt-1 ${
                    active ? "text-[#F7F5EE]/75" : "text-[#4B5563]"
                  }`}
                >
                  {stage.scheduledTime}
                </p>
              </button>
            );
          })}
        </div>

        {/* Quick Toggles */}
        <div className="grid sm:grid-cols-2 gap-2.5 pt-1">
          {(
            [
              {
                key: "checkInOpen",
                label: "Park Check-In Open",
                val: data.event.checkInOpen,
              },
              {
                key: "playlistSubmissionsOpen",
                label: "Song Submissions Open",
                val: data.event.playlistSubmissionsOpen,
              },
            ] as const
          ).map((toggle) => (
            <button
              key={toggle.key}
              type="button"
              disabled={busyKey !== null}
              onClick={() =>
                void patchEvent({ [toggle.key]: !toggle.val }, toggle.key)
              }
              className={`min-h-12 rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs font-bold border cursor-pointer ${
                toggle.val
                  ? "bg-[#BEF264]/45 border-[#0E2A1F] text-[#091C14]"
                  : "bg-white border-[#EAE5D9] text-[#4B5563]"
              }`}
            >
              <span>{toggle.label}</span>
              <span className="font-mono uppercase">
                {toggle.val ? "ON" : "OFF"}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Screen-Down Protocol */}
      <section className="rounded-3xl bg-[#091C14] border border-[#BEF264]/35 text-[#F7F5EE] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-2xl bg-[#BEF264] text-[#091C14] flex items-center justify-center">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#BEF264]">
                Screen-Down Protocol
              </p>
              <h3 className="font-display text-lg font-extrabold">
                {data.event.screenDownActive
                  ? "Active on All Guest Phones"
                  : "Put Phones Down Mode"}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setScreenTitle(activeStage?.title ?? "Activity Time");
              setScreenBody(
                activeStage?.instructions ??
                  "Look up and enjoy the activity with your squad."
              );
            }}
            className="text-xs font-semibold text-[#BEF264] underline cursor-pointer"
          >
            Fill from active stage
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <input
            value={screenTitle}
            onChange={(e) => setScreenTitle(e.target.value)}
            placeholder="Activity Title"
            className="min-h-11 rounded-2xl bg-[#143B2B] border border-white/15 px-3.5 text-sm text-[#F7F5EE]"
          />
          <input
            value={screenBody}
            onChange={(e) => setScreenBody(e.target.value)}
            placeholder="Short offline instructions"
            className="min-h-11 rounded-2xl bg-[#143B2B] border border-white/15 px-3.5 text-sm text-[#F7F5EE]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {!data.event.screenDownActive ? (
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() =>
                void patchEvent(
                  {
                    screenDownActive: true,
                    screenDownTitle: screenTitle,
                    screenDownInstructions: screenBody,
                  },
                  "screen-down-on"
                )
              }
              className="min-h-12 flex-1 rounded-2xl bg-[#BEF264] text-[#091C14] font-display font-extrabold text-sm px-4 cursor-pointer"
            >
              Start Screen-Down Mode
            </button>
          ) : (
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() =>
                void patchEvent({ screenDownActive: false }, "screen-down-off")
              }
              className="min-h-12 flex-1 rounded-2xl bg-red-500 text-white font-display font-extrabold text-sm px-4 cursor-pointer"
            >
              End Screen-Down Mode (Restore Dashboards)
            </button>
          )}
        </div>
      </section>

      {/* Active Stage Copy Editor */}
      <form
        onSubmit={handleSaveStageCopy}
        className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-3"
      >
        <h3 className="font-display text-lg font-extrabold">
          Edit Active Stage Instructions
        </h3>
        <input
          value={stageTitle}
          onChange={(e) => setStageTitle(e.target.value)}
          placeholder="Stage Title"
          className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
        />
        <textarea
          rows={2}
          value={stageInstructions}
          onChange={(e) => setStageInstructions(e.target.value)}
          placeholder="Instructions shown on guest Home screen..."
          className="w-full rounded-2xl bg-white border border-[#EAE5D9] p-3.5 text-sm"
        />
        <button
          type="submit"
          disabled={busyKey !== null}
          className="min-h-11 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-xs px-5 inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          Save Stage Copy
        </button>
      </form>

      {/* Announcements Composer */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-[#143B2B]" />
          <h3 className="font-display text-lg font-extrabold">
            Live Announcements
          </h3>
        </div>

        <form onSubmit={handlePostAnnouncement} className="space-y-3">
          <input
            required
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Headline (e.g. Food is ready by the big tree!)"
            className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
          />
          <textarea
            required
            rows={2}
            value={annBody}
            onChange={(e) => setAnnBody(e.target.value)}
            placeholder="Details for everyone..."
            className="w-full rounded-2xl bg-white border border-[#EAE5D9] p-3.5 text-sm"
          />
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#4B5563] cursor-pointer">
              <input
                type="checkbox"
                checked={annPinned}
                onChange={(e) => setAnnPinned(e.target.checked)}
                className="h-4 w-4 accent-[#0E2A1F]"
              />
              Pin to top of Guest Home
            </label>
            <button
              type="submit"
              disabled={busyKey !== null}
              className="min-h-11 rounded-2xl bg-[#BEF264] text-[#091C14] font-display font-extrabold text-xs px-5 cursor-pointer"
            >
              Broadcast Announcement
            </button>
          </div>
        </form>

        <div className="space-y-2 pt-2">
          {data.announcements.map((ann) => (
            <div
              key={ann.id}
              className="rounded-2xl bg-white border border-[#EAE5D9] p-3.5 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-bold text-sm">{ann.title}</p>
                  {ann.isPinned && (
                    <span className="rounded-full bg-[#BEF264]/50 px-2 py-0.5 text-[10px] font-bold">
                      Pinned
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#4B5563] mt-0.5">{ann.body}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label="Toggle pin"
                  onClick={async () => {
                    await fetch(`/api/admin/announcements/${ann.id}`, {
                      method: "PATCH",
                    });
                    await onRefresh();
                  }}
                  className="h-9 w-9 rounded-xl bg-[#EAE5D9] flex items-center justify-center cursor-pointer"
                >
                  {ann.isPinned ? (
                    <PinOff className="h-4 w-4" />
                  ) : (
                    <Pin className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Delete announcement"
                  onClick={async () => {
                    await fetch(`/api/admin/announcements/${ann.id}`, {
                      method: "DELETE",
                    });
                    await onRefresh();
                  }}
                  className="h-9 w-9 rounded-xl bg-red-50 text-red-700 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Where We're Sitting + Checklist + Shared Album */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-[#143B2B]" />
          <h3 className="font-display text-lg font-extrabold">
            Park Spot Finder &amp; Shared Album
          </h3>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#4B5563]">
              Where We&apos;re Sitting (Live Spot Note)
            </label>
            <input
              value={parkSpotNote}
              onChange={(e) => setParkSpotNote(e.target.value)}
              placeholder="e.g. Shaded gazebo left of the main lawn"
              className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#4B5563]">
              Exact Spot Pin URL (optional https://)
            </label>
            <input
              type="url"
              value={parkSpotMapUrl}
              onChange={(e) => setParkSpotMapUrl(e.target.value)}
              placeholder="https://maps.google.com/..."
              className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-[#4B5563] flex items-center gap-1.5">
            <Camera className="h-3.5 w-3.5" />
            Shared Full-Res Photo Album URL (Google Drive / Google Photos)
          </label>
          <input
            type="url"
            value={sharedAlbumUrl}
            onChange={(e) => setSharedAlbumUrl(e.target.value)}
            placeholder="https://drive.google.com/..."
            className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
          />
        </div>

        <button
          type="button"
          disabled={busyKey !== null}
          onClick={() =>
            void patchEvent(
              { parkSpotNote, parkSpotMapUrl, sharedAlbumUrl },
              "spot-album"
            )
          }
          className="min-h-11 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-xs px-5 inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          Save Spot &amp; Album Link
        </button>

        <div className="h-px bg-[#EAE5D9]" />

        {/* Dress Code & Contribution Account (Aza) Editor */}
        <div className="space-y-3">
          <p className="font-display font-bold text-sm">
            Dress Code &amp; Contribution Account (Aza)
          </p>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#4B5563]">
              Dress Code / Fit Vibe
            </label>
            <input
              value={dressCode}
              onChange={(e) => setDressCode(e.target.value)}
              placeholder="Earth tones or casual chic — grass & camera friendly"
              className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#4B5563]">
                Bank Name
              </label>
              <input
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="GTBank / OPay / Kuda"
                className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#4B5563]">
                Account Number
              </label>
              <input
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="0123456789"
                className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 font-mono text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#4B5563]">
                Account Name
              </label>
              <input
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Ayomide Aderotoye"
                className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#4B5563]">
              Contribution Amount / Note
            </label>
            <input
              value={amountNote}
              onChange={(e) => setAmountNote(e.target.value)}
              placeholder="Token: ₦6k–₦15k · DM receipt to Ayomide"
              className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
            />
          </div>
          <button
            type="button"
            disabled={busyKey !== null}
            onClick={() =>
              void patchEvent(
                {
                  dressCode,
                  contributionBankName: bankName,
                  contributionAccountNumber: accountNumber,
                  contributionAccountName: accountName,
                  contributionAmountNote: amountNote,
                },
                "dress-aza"
              )
            }
            className="min-h-11 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-xs px-5 inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            Save Dress Code &amp; Account
          </button>
        </div>

        <div className="h-px bg-[#EAE5D9]" />

        {/* What to Bring Checklist Editor */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-[#143B2B]" />
            <p className="font-display font-bold text-sm">
              Pre-Event &ldquo;What to Bring&rdquo; Checklist
            </p>
          </div>
          <div className="flex gap-2">
            <input
              value={newChecklistItem}
              onChange={(e) => setNewChecklistItem(e.target.value)}
              placeholder="Add checklist item..."
              className="flex-1 min-h-10 rounded-xl bg-white border border-[#EAE5D9] px-3 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                const v = newChecklistItem.trim();
                if (!v || checklist.length >= 12) return;
                const next = [...checklist, v];
                setChecklist(next);
                setNewChecklistItem("");
                void patchEvent({ bringChecklist: next }, "checklist-add");
              }}
              className="min-h-10 rounded-xl bg-[#0E2A1F] text-[#BEF264] px-3 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          <div className="space-y-1.5">
            {checklist.map((item, idx) => (
              <div
                key={`${item}-${idx}`}
                className="rounded-xl bg-white border border-[#EAE5D9] px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = checklist.filter((_, i) => i !== idx);
                    setChecklist(next);
                    void patchEvent({ bringChecklist: next }, "checklist-del");
                  }}
                  className="text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Overheard at the Park Quote Moderation */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <MessageSquareQuote className="h-5 w-5 text-[#143B2B]" />
          <h3 className="font-display text-lg font-extrabold">
            Overheard Quote Wall Moderation ({data.parkQuotes.length})
          </h3>
        </div>
        {data.parkQuotes.length === 0 ? (
          <p className="text-xs text-[#4B5563]">No quotes submitted yet.</p>
        ) : (
          <div className="space-y-2">
            {data.parkQuotes.map((q) => (
              <div
                key={q.id}
                className="rounded-2xl bg-white border border-[#EAE5D9] p-3.5 flex items-start justify-between gap-3 text-xs"
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-bold text-sm">
                    &ldquo;{q.quoteText}&rdquo;
                  </p>
                  <p className="text-[#4B5563]">
                    Said by <strong>{q.saidBy}</strong> · Logged by{" "}
                    {q.submittedByName}
                    {q.isHidden ? " · HIDDEN" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={q.isHidden ? "Unhide quote" : "Hide quote"}
                    onClick={async () => {
                      await fetch(`/api/admin/quotes/${q.id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ isHidden: !q.isHidden }),
                      });
                      await onRefresh();
                    }}
                    className="h-9 w-9 rounded-xl bg-[#EAE5D9] flex items-center justify-center cursor-pointer"
                  >
                    {q.isHidden ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label="Delete quote"
                    onClick={async () => {
                      await fetch(`/api/admin/quotes/${q.id}`, {
                        method: "DELETE",
                      });
                      await onRefresh();
                    }}
                    className="h-9 w-9 rounded-xl bg-red-50 text-red-700 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
