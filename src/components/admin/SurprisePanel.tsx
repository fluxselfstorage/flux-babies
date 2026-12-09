"use client";

import { useState } from "react";
import { CheckCircle2, Play, Plus, Sparkles, Trash2, XCircle } from "lucide-react";
import type {
  AdminDashboardDTO,
  SurpriseCategory,
  SurpriseTargetType,
} from "@/lib/types";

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
      {/* Create New Surprise */}
      <form
        onSubmit={handleCreate}
        className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-3.5"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#143B2B]" />
          <div>
            <h2 className="font-display text-xl font-extrabold">
              Surprise Controller
            </h2>
            <p className="text-xs text-[#4B5563]">
              Drop spontaneous activities, mystery swaps, or DJ takeovers
              straight onto guest screens.
            </p>
          </div>
        </div>

        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Surprise title (e.g. Everyone Switch Seats!)"
          className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
        />

        <textarea
          required
          rows={2}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="What should guests do right now?"
          className="w-full rounded-2xl bg-white border border-[#EAE5D9] p-3.5 text-sm"
        />

        <div className="grid sm:grid-cols-2 gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as SurpriseCategory)}
            className="min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
          >
            <option value="icebreaker">Icebreaker</option>
            <option value="swap">Team / Seat Swap</option>
            <option value="mystery">Mystery Challenge</option>
            <option value="music">Music Takeover</option>
            <option value="challenge">Quick Challenge</option>
          </select>

          <select
            value={targetType}
            onChange={(e) =>
              setTargetType(e.target.value as SurpriseTargetType)
            }
            className="min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
          >
            <option value="all">Target: Everyone</option>
            <option value="random_guest">
              Target: 1 Random Checked-In Guest
            </option>
            <option value="random_pair">
              Target: Random Checked-In Pair
            </option>
          </select>
        </div>

        <button
          type="submit"
          disabled={busyId !== null}
          className="min-h-12 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-sm px-5 inline-flex items-center gap-2 cursor-pointer"
        >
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
              className={`rounded-3xl p-5 space-y-3 border ${
                isActive
                  ? "bg-[#BEF264] text-[#091C14] border-[#091C14]"
                  : "bg-[#F7F5EE] text-[#111827] border-transparent"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#0E2A1F] text-[#BEF264] px-2.5 py-0.5 text-[10px] font-mono uppercase font-bold">
                    {s.status}
                  </span>
                  <span className="text-xs font-mono uppercase text-[#4B5563]">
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
                  className="h-8 w-8 rounded-xl bg-black/10 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div>
                <h3 className="font-display text-lg font-extrabold">
                  {s.title}
                </h3>
                <p className="text-sm mt-1 opacity-85">{s.prompt}</p>
              </div>

              {targetNames.length > 0 && (
                <p className="text-xs font-bold">
                  Picked: {targetNames.join(" & ")}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {!isActive ? (
                  <button
                    type="button"
                    disabled={busyId === s.id}
                    onClick={() => void handleAction(s.id, "trigger")}
                    className="min-h-11 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-xs px-4 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Trigger Live Now
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={busyId === s.id}
                      onClick={() => void handleAction(s.id, "complete")}
                      className="min-h-11 rounded-2xl bg-[#091C14] text-[#BEF264] font-display font-bold text-xs px-4 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      End Surprise
                    </button>
                    <button
                      type="button"
                      disabled={busyId === s.id}
                      onClick={() => void handleAction(s.id, "cancel")}
                      className="min-h-11 rounded-2xl bg-red-600 text-white font-display font-bold text-xs px-4 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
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
