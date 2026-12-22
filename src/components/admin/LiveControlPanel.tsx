"use client";

import { useState } from "react";
import {
  Pin,
  PinOff,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import type { AdminDashboardDTO, StageKey } from "@/lib/types";
import {
  BTN_ICON_DESTRUCTIVE,
  BTN_ICON_SECONDARY,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLS,
  INPUT_CLS,
  LABEL_CLS,
  TEXTAREA_CLS,
  ToggleSwitch,
} from "@/components/admin/AdminUi";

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
      "Look up, talk to someone new, and enjoy the picnic."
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
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  async function patchEvent(payload: Record<string, unknown>, key: string) {
    setBusyKey(key);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/event", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setFeedback({
          type: "error",
          text: json?.error ?? "Could not save changes. Check your inputs.",
        });
        return;
      }
      await onRefresh();
      if (
        key === "save-stage" ||
        key === "save-phones-down-copy" ||
        key === "dress-aza" ||
        key === "spot-album"
      ) {
        setFeedback({ type: "ok", text: "Settings saved." });
        setTimeout(() => setFeedback(null), 2200);
      }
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
      {feedback && (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs font-medium border ${
            feedback.type === "error"
              ? "bg-red-50 border-red-200 text-red-700"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          {feedback.text}
        </div>
      )}
      {/* 1. Schedule / Current Stage Switcher */}
      <section className={`${CARD_CLS} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-neutral-900">
              Schedule
            </h2>
            <p className="text-xs text-neutral-500">
              Switch the current stage shown on guest phones.
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 border border-emerald-200 text-[#0E2A1F] px-3 py-1 text-xs font-semibold">
            Now: {activeStage?.title}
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
                className={`rounded-xl px-3.5 py-2.5 text-left transition cursor-pointer border ${
                  active
                    ? "bg-[#0E2A1F] text-white border-[#0E2A1F]"
                    : "bg-white text-neutral-900 border-neutral-200 hover:border-neutral-400"
                }`}
              >
                <p className="font-semibold text-xs leading-snug">
                  {stage.title}
                </p>
                <p
                  className={`text-[11px] mt-0.5 ${
                    active ? "text-emerald-300" : "text-neutral-500"
                  }`}
                >
                  {stage.scheduledTime}
                </p>
              </button>
            );
          })}
        </div>

        {/* Clean iOS Switches */}
        <div className="border-t border-neutral-100 pt-2 divide-y divide-neutral-100">
          <ToggleSwitch
            label="Phones Down"
            description="Show a full-screen reminder on all guest phones to put devices away."
            checked={data.event.screenDownActive}
            disabled={busyKey !== null}
            onChange={(next) =>
              void patchEvent(
                next
                  ? {
                      screenDownActive: true,
                      screenDownTitle: screenTitle,
                      screenDownInstructions: screenBody,
                    }
                  : { screenDownActive: false },
                "phones-down"
              )
            }
          />
          <ToggleSwitch
            label="Park Check-In Open"
            description="Allow guests to check in by scanning the park entrance QR."
            checked={data.event.checkInOpen}
            disabled={busyKey !== null}
            onChange={(next) => void patchEvent({ checkInOpen: next }, "checkin")}
          />
          <ToggleSwitch
            label="Playlist Submissions Open"
            description="Allow guests to submit their secret songs."
            checked={data.event.playlistSubmissionsOpen}
            disabled={busyKey !== null}
            onChange={(next) =>
              void patchEvent({ playlistSubmissionsOpen: next }, "playlist")
            }
          />
        </div>
      </section>

      {/* 2. Announcements (Surfaced right below Schedule for instant park broadcasts) */}
      <section className={`${CARD_CLS} space-y-4`}>
        <div>
          <h3 className="font-display text-base font-bold text-neutral-900">
            Announcements
          </h3>
          <p className="text-xs text-neutral-500">
            Send a live update straight to every guest&apos;s Notification Bell.
          </p>
        </div>

        <form onSubmit={handlePostAnnouncement} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ann-headline" className={LABEL_CLS}>
                Headline
              </label>
              <input
                id="ann-headline"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="e.g. Food is ready by the big tree"
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="ann-body" className={LABEL_CLS}>
                Details
              </label>
              <input
                id="ann-body"
                required
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                placeholder="Short message for everyone..."
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label
              htmlFor="ann-pin-check"
              className="flex items-center gap-2 text-xs font-medium text-neutral-700 cursor-pointer"
            >
              <input
                id="ann-pin-check"
                type="checkbox"
                checked={annPinned}
                onChange={(e) => setAnnPinned(e.target.checked)}
                className="h-4 w-4 accent-[#0E2A1F] rounded"
              />
              Pin to Guest Home
            </label>
            <button
              type="submit"
              disabled={busyKey !== null}
              className={BTN_PRIMARY}
            >
              Post Announcement
            </button>
          </div>
        </form>

        {data.announcements.length > 0 && (
          <div className="divide-y divide-neutral-100 border-t border-neutral-100 pt-2">
            {data.announcements.map((ann) => (
              <div
                key={ann.id}
                className="py-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm text-neutral-900">
                      {ann.title}
                    </p>
                    {ann.isPinned && (
                      <span className="rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[11px] font-medium">
                        Pinned
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-neutral-500 mt-0.5">{ann.body}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label={ann.isPinned ? "Unpin announcement" : "Pin announcement"}
                    onClick={async () => {
                      await fetch(`/api/admin/announcements/${ann.id}`, {
                        method: "PATCH",
                      });
                      await onRefresh();
                    }}
                    className={BTN_ICON_SECONDARY}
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
                      if (
                        !window.confirm(`Delete announcement "${ann.title}"?`)
                      ) {
                        return;
                      }
                      await fetch(`/api/admin/announcements/${ann.id}`, {
                        method: "DELETE",
                      });
                      await onRefresh();
                    }}
                    className={BTN_ICON_DESTRUCTIVE}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Collapsed Pre-Event Setup (Already Configured) */}
      <details className="rounded-xl bg-white border border-[#E7E3DA] p-4">
        <summary className="text-xs font-semibold text-neutral-600 cursor-pointer select-none">
          Event Setup (Already Configured — Stage Copy, Phones Down, Dress Code, OPay &amp; Checklist)
        </summary>
        <div className="space-y-5 pt-4">
      {/* Phones Down Message + Stage Copy (2-column grid on desktop) */}
      <div className="grid lg:grid-cols-2 gap-5">
        <section className={`${CARD_CLS} space-y-4`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-neutral-900">
                Phones Down Message
              </h3>
              <p className="text-xs text-neutral-500">
                Text shown when Phones Down is toggled on.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setScreenTitle(activeStage?.title ?? "Activity Time");
                setScreenBody(
                  activeStage?.instructions ??
                    "Look up and enjoy the activity with everyone."
                );
              }}
              className="text-xs font-medium text-[#0E2A1F] hover:underline cursor-pointer"
            >
              Use current stage
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="phones-down-title" className={LABEL_CLS}>
                Overlay Heading
              </label>
              <input
                id="phones-down-title"
                value={screenTitle}
                onChange={(e) => setScreenTitle(e.target.value)}
                placeholder="e.g. Charades Round"
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="phones-down-body" className={LABEL_CLS}>
                Short Instructions
              </label>
              <textarea
                id="phones-down-body"
                rows={2}
                value={screenBody}
                onChange={(e) => setScreenBody(e.target.value)}
                placeholder="What should guests do offline?"
                className={TEXTAREA_CLS}
              />
            </div>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() =>
                void patchEvent(
                  {
                    screenDownTitle: screenTitle,
                    screenDownInstructions: screenBody,
                  },
                  "save-phones-down-copy"
                )
              }
              className={BTN_SECONDARY}
            >
              <Save className="h-4 w-4" />
              Save Message
            </button>
          </div>
        </section>

        <form onSubmit={handleSaveStageCopy} className={`${CARD_CLS} space-y-4`}>
          <div>
            <h3 className="font-display text-base font-bold text-neutral-900">
              Current Stage Copy
            </h3>
            <p className="text-xs text-neutral-500">
              Edit the title and instructions for {activeStage?.title}.
            </p>
          </div>
          <div className="space-y-3">
            <div>
              <label htmlFor="stage-title-input" className={LABEL_CLS}>
                Stage Title
              </label>
              <input
                id="stage-title-input"
                value={stageTitle}
                onChange={(e) => setStageTitle(e.target.value)}
                placeholder="Stage Title"
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="stage-instructions-input" className={LABEL_CLS}>
                Guest Instructions
              </label>
              <textarea
                id="stage-instructions-input"
                rows={2}
                value={stageInstructions}
                onChange={(e) => setStageInstructions(e.target.value)}
                placeholder="Short instruction shown on guest Home..."
                className={TEXTAREA_CLS}
              />
            </div>
            <button
              type="submit"
              disabled={busyKey !== null}
              className={BTN_PRIMARY}
            >
              <Save className="h-4 w-4" />
              Save Stage Copy
            </button>
          </div>
        </form>
      </div>

      {/* 3. Quick Settings: Dress Code, Aza, Spot Finder, Shared Album */}
      <section className={`${CARD_CLS} space-y-5`}>
        <div>
          <h3 className="font-display text-base font-bold text-neutral-900">
            Quick Settings
          </h3>
          <p className="text-xs text-neutral-500">
            Dress code, payment account, park spot location, and shared photo
            album.
          </p>
        </div>

        {/* Dress Code & Payment Account */}
        <div className="space-y-3">
          <div>
            <label htmlFor="setting-dress-code" className={LABEL_CLS}>
              Dress Code
            </label>
            <input
              id="setting-dress-code"
              value={dressCode}
              onChange={(e) => setDressCode(e.target.value)}
              placeholder="Earth tones or casual chic — grass & camera friendly"
              className={INPUT_CLS}
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="setting-bank" className={LABEL_CLS}>
                Bank Name
              </label>
              <input
                id="setting-bank"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="GTBank / OPay / Kuda"
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="setting-acct-num" className={LABEL_CLS}>
                Account Number
              </label>
              <input
                id="setting-acct-num"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="0123456789"
                className={`${INPUT_CLS} font-mono`}
              />
            </div>
            <div>
              <label htmlFor="setting-acct-name" className={LABEL_CLS}>
                Account Name
              </label>
              <input
                id="setting-acct-name"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Ayomide Aderotoye"
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="setting-amount-note" className={LABEL_CLS}>
              Contribution Amount / Note
            </label>
            <input
              id="setting-amount-note"
              value={amountNote}
              onChange={(e) => setAmountNote(e.target.value)}
              placeholder="Token: ₦6k–₦15k · Send receipt on WhatsApp"
              className={INPUT_CLS}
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
            className={BTN_PRIMARY}
          >
            <Save className="h-4 w-4" />
            Save Dress Code &amp; Account
          </button>
        </div>

        <div className="border-t border-neutral-100" />

        {/* Spot Finder & Shared Album */}
        <div className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="setting-spot-note" className={LABEL_CLS}>
                Where We&apos;re Sitting (Park Spot Note)
              </label>
              <input
                id="setting-spot-note"
                value={parkSpotNote}
                onChange={(e) => setParkSpotNote(e.target.value)}
                placeholder="e.g. Shaded gazebo left of the main lawn"
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="setting-spot-map" className={LABEL_CLS}>
                Exact Spot Map Link (Optional)
              </label>
              <input
                id="setting-spot-map"
                type="url"
                value={parkSpotMapUrl}
                onChange={(e) => setParkSpotMapUrl(e.target.value)}
                placeholder="https://maps.google.com/..."
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="setting-album-url" className={LABEL_CLS}>
              Shared Drive / Photo Album URL
            </label>
            <input
              id="setting-album-url"
              type="url"
              value={sharedAlbumUrl}
              onChange={(e) => setSharedAlbumUrl(e.target.value)}
              placeholder="https://drive.google.com/..."
              className={INPUT_CLS}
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
            className={BTN_PRIMARY}
          >
            <Save className="h-4 w-4" />
            Save Spot &amp; Album
          </button>
        </div>

        <div className="border-t border-neutral-100" />

        {/* What to Bring Checklist */}
        <div className="space-y-3">
          <div>
            <label htmlFor="checklist-new-item" className={LABEL_CLS}>
              What to Bring Checklist
            </label>
            <div className="flex gap-2">
              <input
                id="checklist-new-item"
                value={newChecklistItem}
                onChange={(e) => setNewChecklistItem(e.target.value)}
                placeholder="e.g. Sunglasses, power bank, picnic mat..."
                className={`${INPUT_CLS} flex-1`}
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
                className={BTN_SECONDARY}
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>
          </div>

          {checklist.length > 0 && (
            <div className="space-y-1.5">
              {checklist.map((item, idx) => (
                <div
                  key={`${item}-${idx}`}
                  className="rounded-xl bg-[#F4F5F6] px-3.5 py-2 flex items-center justify-between gap-2 text-sm text-neutral-800"
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${item}`}
                    onClick={() => {
                      const next = checklist.filter((_, i) => i !== idx);
                      setChecklist(next);
                      void patchEvent({ bringChecklist: next }, "checklist-del");
                    }}
                    className="text-neutral-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
        </div>
      </details>
    </div>
  );
}
