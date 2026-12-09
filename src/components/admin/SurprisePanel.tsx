"use client";

import { useState } from "react";
import { CheckCircle2, Play, Plus, Trash2, XCircle } from "lucide-react";
import type {
  AdminDashboardDTO,
  SurpriseCategory,
  SurpriseTargetType,
} from "@/lib/types";
import {
  BTN_DESTRUCTIVE,
  BTN_ICON_DESTRUCTIVE,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLS,
  INPUT_CLS,
  LABEL_CLS,
  TEXTAREA_CLS,
} from "@/components/admin/AdminUi";

export function SurprisePanel({
  data,
  onRefresh,
}: {
  data: AdminDashboardDTO;
  onRefresh: () => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [category, setCategory] = useState<SurpriseCategory>("icebreaker");
  const [targetType, setTargetType] = useState<SurpriseTargetType>("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const guestNameMap = new Map(data.guests.map((g) => [g.id, g.displayName]));

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !prompt.trim()) return;
    setBusyId("create");
    try {
      const res = await fetch("/api/admin/surprises", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, prompt, category, targetType }),
      });
      if (res.ok) {
        setTitle("");
        setPrompt("");
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleAction(
    id: string,
    action: "trigger" | "complete" | "cancel"
  ) {
    setBusyId(id);
    try {
      await fetch(`/api/admin/surprises/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleCreate} className={`${CARD_CLS} space-y-4`}>
        <div>
          <h2 className="font-display text-base font-bold text-neutral-900">
            Surprise Drop
          </h2>
          <p className="text-xs text-neutral-500">
            Send a surprise challenge, seat swap, or spotlight straight to guest
            phones.
          </p>
        </div>

        <div>
          <label htmlFor="surprise-title" className={LABEL_CLS}>
            Title
          </label>
          <input
            id="surprise-title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Everyone Switch Seats"
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label htmlFor="surprise-prompt" className={LABEL_CLS}>
            Instructions
          </label>
          <textarea
            id="surprise-prompt"
            required
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="What should everyone do right now?"
            className={TEXTAREA_CLS}
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="surprise-category" className={LABEL_CLS}>
              Category
            </label>
            <select
              id="surprise-category"
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as SurpriseCategory)
              }
              className={INPUT_CLS}
            >
              <option value="icebreaker">Icebreaker</option>
              <option value="swap">Team / Seat Swap</option>
              <option value="mystery">Mystery Challenge</option>
              <option value="music">Music Takeover</option>
              <option value="challenge">Quick Challenge</option>
            </select>
          </div>

          <div>
            <label htmlFor="surprise-target" className={LABEL_CLS}>
              Who Gets Picked
            </label>
            <select
              id="surprise-target"
              value={targetType}
              onChange={(e) =>
                setTargetType(e.target.value as SurpriseTargetType)
              }
              className={INPUT_CLS}
            >
              <option value="all">Everyone</option>
              <option value="random_guest">1 Random Checked-In Guest</option>
              <option value="random_pair">Random Checked-In Pair</option>
            </select>
          </div>
        </div>

        <button type="submit" disabled={busyId !== null} className={BTN_PRIMARY}>
          <Plus className="h-4 w-4" />
          Save Surprise Draft
        </button>
      </form>

      {/* Surprise Queue */}
      <div className="space-y-3">
        {data.surprises.map((s) => {
          const isActive = s.status === "active";
          const targetNames = s.targetGuestIds
            .map((id) => guestNameMap.get(id))
            .filter(Boolean);
          return (
            <div
              key={s.id}
              className={`rounded-xl p-5 space-y-3 border ${
                isActive
                  ? "bg-emerald-50/70 border-[#0E2A1F]"
                  : "bg-white border-neutral-200"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                      isActive
                        ? "bg-[#0E2A1F] text-white"
                        : "bg-neutral-100 text-neutral-700"
                    }`}
                  >
                    {s.status}
                  </span>
                  <span className="text-xs text-neutral-500 capitalize">
                    {s.category} · {s.targetType.replace("_", " ")}
                  </span>
                </div>

                <button
                  type="button"
                  aria-label="Delete surprise"
                  onClick={async () => {
                    await fetch(`/api/admin/surprises/${s.id}`, {
                      method: "DELETE",
                    });
                    await onRefresh();
                  }}
                  className={`${BTN_ICON_DESTRUCTIVE} h-8 w-8`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div>
                <h3 className="font-display text-base font-bold text-neutral-900">
                  {s.title}
                </h3>
                <p className="text-sm text-neutral-600 mt-0.5">{s.prompt}</p>
              </div>

              {targetNames.length > 0 && (
                <p className="text-xs font-semibold text-[#0E2A1F]">
                  Picked: {targetNames.join(" & ")}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {!isActive ? (
                  <button
                    type="button"
                    disabled={busyId === s.id}
                    onClick={() => void handleAction(s.id, "trigger")}
                    className={BTN_PRIMARY}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Send Live Now
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={busyId === s.id}
                      onClick={() => void handleAction(s.id, "complete")}
                      className={BTN_SECONDARY}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      End Surprise
                    </button>
                    <button
                      type="button"
                      disabled={busyId === s.id}
                      onClick={() => void handleAction(s.id, "cancel")}
                      className={BTN_DESTRUCTIVE}
                    >
                      <XCircle className="h-4 w-4" />
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
