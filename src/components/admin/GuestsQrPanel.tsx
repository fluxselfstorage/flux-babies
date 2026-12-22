"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Download,
  GitMerge,
  KeyRound,
  Printer,
  QrCode,
  RefreshCw,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import type {
  AdminDashboardDTO,
  ContributionStatus,
  GuestAdminDTO,
} from "@/lib/types";
import {
  BTN_ICON_DESTRUCTIVE,
  BTN_ICON_SECONDARY,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLS,
  INPUT_CLS,
  LABEL_CLS,
  TEXTAREA_CLS,
} from "@/components/admin/AdminUi";

export function GuestsQrPanel({
  data,
  onRefresh,
}: {
  data: AdminDashboardDTO;
  onRefresh: () => Promise<void>;
}) {
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  );
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  // Add guest modal — Contribution starts EMPTY (""), NEVER "0"
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newContribAmount, setNewContribAmount] = useState("");
  const [createdNotice, setCreatedNotice] = useState<{
    name: string;
    inviteCode: string;
    pin: string;
  } | null>(null);

  // Edit guest modal
  const [editingGuest, setEditingGuest] = useState<GuestAdminDTO | null>(null);
  const [editName, setEditName] = useState("");
  const [editNickname, setEditNickname] = useState("");
  const [editMission, setEditMission] = useState("");
  const [editContribStatus, setEditContribStatus] =
    useState<ContributionStatus>("unpaid");
  const [editContribAmount, setEditContribAmount] = useState("");
  const [editContribNote, setEditContribNote] = useState("");
  const [editError, setEditError] = useState("");
  const [resetPinResult, setResetPinResult] = useState<string | null>(null);

  // Merge guest modal
  const [mergeSource, setMergeSource] = useState<GuestAdminDTO | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState("");

  const venueQrUrl = `${origin}/checkin?gate=${encodeURIComponent(
    data.event.venueGateCode
  )}`;

  useEffect(() => {
    void QRCode.toDataURL(venueQrUrl, {
      width: 320,
      margin: 2,
      color: { dark: "#0E2A1F", light: "#FFFFFF" },
    }).then(setQrDataUrl);
  }, [venueQrUrl]);

  function copyText(key: string, text: string) {
    void navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  function buildWhatsappInvite(guest: GuestAdminDTO, pinHint?: string) {
    const firstName =
      guest.displayName.trim().split(/\s+/)[0] || guest.displayName;
    const link = `${origin}/join/${guest.inviteCode}`;
    const pinLine = pinHint ? `\nBackup PIN: ${pinHint}` : "";
    const songCount = data.event.maxSongsPerGuest || 8;
    return `Hey ${firstName}! Your personal pass for the Flux Babies picnic (Wed, Dec 23 · Ndubuisi Kanu Park) is ready:\n${link}${pinLine}\n\nOpen it to:\n1. Confirm RSVP + drop 1 secret fun fact\n2. Copy the OPay account for your picnic token\n3. Drop Spotify links to your top ${songCount} favorite songs (stays anonymous!)`;
  }

  async function handleAddGuest(e: React.FormEvent) {
    e.preventDefault();
    const amount = newContribAmount.trim()
      ? Math.max(0, Number(newContribAmount) || 0)
      : 0;
    const res = await fetch("/api/admin/guests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: newName,
        contributionAmount: amount,
        contributionStatus: amount > 0 ? "paid" : "unpaid",
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setCreatedNotice({
        name: json.guest.displayName,
        inviteCode: json.guest.inviteCode,
        pin: json.oneTimePin,
      });
      setNewName("");
      setNewContribAmount("");
      setAddOpen(false);
      await onRefresh();
    } else {
      window.alert(json.error ?? "Could not add guest.");
    }
  }

  function openEdit(guest: GuestAdminDTO) {
    setEditingGuest(guest);
    setEditError("");
    setEditName(guest.displayName);
    setEditNickname(guest.nickname || guest.nicknameDraft);
    setEditMission(guest.secretMission || guest.secretMissionDraft);
    setEditContribStatus(guest.contributionStatus);
    setEditContribAmount(
      guest.contributionAmount ? String(guest.contributionAmount) : ""
    );
    setEditContribNote(guest.contributionNote);
    setResetPinResult(null);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingGuest) return;
    setEditError("");
    const res = await fetch(`/api/admin/guests/${editingGuest.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: editName,
        nickname: editingGuest.checkedInAt ? editNickname : undefined,
        nicknameDraft: editNickname,
        secretMission: editingGuest.checkedInAt ? editMission : undefined,
        secretMissionDraft: editMission,
        contributionStatus: editContribStatus,
        contributionAmount: editContribAmount.trim()
          ? Number(editContribAmount) || 0
          : 0,
        contributionNote: editContribNote,
      }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setEditError(json.error ?? "Could not save changes. Check your inputs.");
      return;
    }
    setEditingGuest(null);
    await onRefresh();
  }

  async function handleRegeneratePin(guestId: string) {
    const res = await fetch(`/api/admin/guests/${guestId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ regeneratePin: true }),
    });
    const json = await res.json();
    if (res.ok && json.oneTimePin) {
      setResetPinResult(json.oneTimePin);
      await onRefresh();
    }
  }

  async function handleMerge(e: React.FormEvent) {
    e.preventDefault();
    if (!mergeSource || !mergeTargetId) return;
    const res = await fetch("/api/admin/guests/merge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sourceGuestId: mergeSource.id,
        targetGuestId: mergeTargetId,
      }),
    });
    if (res.ok) {
      setMergeSource(null);
      setMergeTargetId("");
      await onRefresh();
    } else {
      const json = await res.json().catch(() => ({}));
      window.alert(json.error ?? "Could not merge guests.");
    }
  }

  const goingCount = data.guests.filter((g) => g.rsvpStatus === "going").length;
  const checkedInCount = data.guests.filter((g) => Boolean(g.checkedInAt)).length;
  const paidCount = data.guests.filter(
    (g) => g.contributionStatus === "paid"
  ).length;
  const assignedTeamGuestIds = new Set(
    data.teams.flatMap((t) => t.members.map((m) => m.guestId))
  );

  return (
    <div className="space-y-5">
      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Invited", val: data.guests.length },
          { label: "Going", val: goingCount },
          { label: "Checked In", val: checkedInCount },
          { label: "Paid Token", val: paidCount },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl bg-white border border-neutral-200 p-4"
          >
            <p className="text-xs font-medium text-neutral-500">{kpi.label}</p>
            <p className="font-display text-2xl font-bold text-neutral-900 mt-1 tabular-nums">
              {kpi.val}
            </p>
          </div>
        ))}
      </div>

      {/* One-time Created Guest Credentials Banner */}
      {createdNotice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-[#0E2A1F] p-4 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-sm">
              Added {createdNotice.name} — share their link and backup PIN
            </p>
            <button
              type="button"
              onClick={() => setCreatedNotice(null)}
              className="h-7 w-7 rounded-lg hover:bg-emerald-100 flex items-center justify-center cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="font-mono text-xs text-neutral-700 break-all">
            {origin}/join/{createdNotice.inviteCode} · PIN:{" "}
            <strong className="text-[#0E2A1F]">{createdNotice.pin}</strong>
          </p>
        </div>
      )}

      {/* Guest List */}
      <section className={`${CARD_CLS} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-neutral-900">
              Guests &amp; Contributions
            </h2>
            <p className="text-xs text-neutral-500">
              Payment status is only visible to hosts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setNewName("");
              setNewContribAmount("");
              setAddOpen(true);
            }}
            className={BTN_PRIMARY}
          >
            <UserPlus className="h-4 w-4" />
            Add Guest
          </button>
        </div>

        <div className="divide-y divide-neutral-100 border-t border-neutral-100">
          {data.guests.map((guest) => (
            <div
              key={guest.id}
              className="py-3.5 flex flex-wrap items-start justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-sm text-neutral-900">
                    {guest.displayName}
                  </p>
                  <span className="font-mono text-[11px] bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded-md">
                    {guest.inviteCode}
                  </span>
                  {guest.isPotentialDuplicate && (
                    <span className="rounded-full bg-amber-50 border border-amber-200 text-amber-800 px-2 py-0.5 text-[11px] font-medium">
                      Possible duplicate
                    </span>
                  )}
                </div>
                <p className="text-xs text-neutral-500">
                  RSVP:{" "}
                  <strong className="text-neutral-700 capitalize">
                    {guest.rsvpStatus.replace("_", " ")}
                  </strong>{" "}
                  · Token:{" "}
                  <strong className="text-neutral-700 capitalize">
                    {guest.contributionStatus} (₦
                    {guest.contributionAmount.toLocaleString()})
                  </strong>
                </p>
                {guest.funFact && (
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5">
                    Secret fun fact submitted ✓
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    copyText(`inv-${guest.id}`, buildWhatsappInvite(guest))
                  }
                  className={`${BTN_SECONDARY} h-9 px-3 text-xs`}
                >
                  {copiedKey === `inv-${guest.id}` ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy WhatsApp Link
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/guests/${guest.id}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        checkedIn: !Boolean(guest.checkedInAt),
                      }),
                    });
                    await onRefresh();
                  }}
                  className={`h-9 rounded-xl px-3 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition border ${
                    guest.checkedInAt
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-50"
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  {guest.checkedInAt ? "Checked In" : "Check In"}
                </button>

                {data.teams.length > 0 &&
                  Boolean(guest.checkedInAt) &&
                  !assignedTeamGuestIds.has(guest.id) && (
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/admin/randomiser/teams", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            action: "drop_latecomer",
                            guestId: guest.id,
                          }),
                        });
                        await onRefresh();
                      }}
                      className={`${BTN_PRIMARY} h-9 px-3 text-xs`}
                    >
                      Add to Smallest Team
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => openEdit(guest)}
                  className={`${BTN_SECONDARY} h-9 px-3 text-xs`}
                >
                  Edit
                </button>

                <button
                  type="button"
                  title="Merge duplicate guest"
                  aria-label={`Merge ${guest.displayName}`}
                  onClick={() => {
                    setMergeSource(guest);
                    setMergeTargetId("");
                  }}
                  className={BTN_ICON_SECONDARY}
                >
                  <GitMerge className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  aria-label={`Delete ${guest.displayName}`}
                  onClick={async () => {
                    if (
                      !window.confirm(
                        `Delete ${guest.displayName}? This removes their songs, scores, votes, and check-in permanently.`
                      )
                    ) {
                      return;
                    }
                    const res = await fetch(`/api/admin/guests/${guest.id}`, {
                      method: "DELETE",
                    });
                    if (!res.ok) {
                      window.alert("Could not delete guest.");
                      return;
                    }
                    await onRefresh();
                  }}
                  className={BTN_ICON_DESTRUCTIVE}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Printable Park Check-In QR */}
      <section
        className={`${CARD_CLS} flex flex-col sm:flex-row items-center gap-5`}
      >
        <div className="shrink-0 rounded-xl bg-[#F4F5F6] border border-neutral-200 p-3 text-center">
          {qrDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt="Ndubuisi Kanu Park Check-In QR"
              className="w-36 h-36 rounded-lg"
            />
          )}
          <p className="font-mono text-[11px] text-neutral-500 mt-2">
            {data.event.venueGateCode}
          </p>
        </div>

        <div className="flex-1 space-y-3 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E2A1F]">
            <QrCode className="h-4 w-4" />
            Park Check-In QR
          </div>
          <p className="text-sm text-neutral-700 leading-relaxed">
            Print this QR for the park entrance. Guests scan it when they
            arrive.
          </p>
          <p className="font-mono text-xs bg-[#F4F5F6] border border-neutral-200 rounded-xl px-3 py-2 break-all text-neutral-600">
            {venueQrUrl}
          </p>
          <div className="flex flex-wrap gap-2 justify-center sm:justify-start no-print">
            <button
              type="button"
              onClick={() => copyText("venue-qr", venueQrUrl)}
              className={BTN_PRIMARY}
            >
              {copiedKey === "venue-qr" ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              Copy Link
            </button>
            {qrDataUrl && (
              <a
                href={qrDataUrl}
                download="flux-babies-park-qr.png"
                className={BTN_SECONDARY}
              >
                <Download className="h-4 w-4" />
                Download PNG
              </a>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className={BTN_SECONDARY}
            >
              <Printer className="h-4 w-4" />
              Print
            </button>
            <button
              type="button"
              onClick={async () => {
                if (
                  !window.confirm(
                    "Rotate the Gate QR code? Any previously printed QR code will immediately stop working."
                  )
                ) {
                  return;
                }
                const res = await fetch("/api/admin/event", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ regenerateGateCode: true }),
                });
                if (!res.ok) {
                  window.alert("Could not rotate Gate QR code.");
                  return;
                }
                await onRefresh();
              }}
              className={BTN_SECONDARY}
            >
              <RefreshCw className="h-4 w-4" />
              Rotate Code
            </button>
          </div>
        </div>
      </section>

      {/* Add Guest Modal */}
      {addOpen && (
        <div
          onClick={() => setAddOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleAddGuest}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl bg-white border border-neutral-200 text-neutral-900 p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Add Guest</h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close modal"
                className="h-8 w-8 rounded-lg hover:bg-neutral-100 flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label htmlFor="add-guest-name" className={LABEL_CLS}>
                Name
              </label>
              <input
                id="add-guest-name"
                required
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Chidi"
                className={INPUT_CLS}
              />
            </div>

            <div>
              <label htmlFor="add-guest-contrib" className={LABEL_CLS}>
                Contribution ₦ (optional)
              </label>
              <input
                id="add-guest-contrib"
                type="number"
                min={0}
                value={newContribAmount}
                onChange={(e) => setNewContribAmount(e.target.value)}
                placeholder="Leave blank if unpaid"
                className={INPUT_CLS}
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button type="submit" className={BTN_PRIMARY}>
                Add &amp; Generate Link
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Guest Modal */}
      {editingGuest && (
        <div
          onClick={() => setEditingGuest(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl bg-white border border-neutral-200 text-neutral-900 p-5 space-y-3.5 max-h-[90vh] overflow-y-auto shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                Edit {editingGuest.displayName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingGuest(null)}
                aria-label="Close edit modal"
                className="h-8 w-8 rounded-lg hover:bg-neutral-100 flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                {editError}
              </p>
            )}

            <div>
              <label htmlFor="edit-guest-name" className={LABEL_CLS}>
                Display Name
              </label>
              <input
                id="edit-guest-name"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className={INPUT_CLS}
              />
            </div>

            <details className="rounded-xl bg-[#F4F5F6] border border-neutral-200 p-3">
              <summary className="text-xs font-semibold text-neutral-700 cursor-pointer select-none">
                Edit Secret Mission &amp; Alias (Spoilers!)
              </summary>
              <div className="space-y-3 pt-3">
                <div>
                  <label htmlFor="edit-guest-nickname" className={LABEL_CLS}>
                    Nickname / Alias
                  </label>
                  <input
                    id="edit-guest-nickname"
                    value={editNickname}
                    onChange={(e) => setEditNickname(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>

                <div>
                  <label htmlFor="edit-guest-mission" className={LABEL_CLS}>
                    Secret Mission
                  </label>
                  <textarea
                    id="edit-guest-mission"
                    rows={2}
                    value={editMission}
                    onChange={(e) => setEditMission(e.target.value)}
                    className={TEXTAREA_CLS}
                  />
                </div>
              </div>
            </details>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="edit-contrib-status" className={LABEL_CLS}>
                  Payment Status
                </label>
                <select
                  id="edit-contrib-status"
                  value={editContribStatus}
                  onChange={(e) =>
                    setEditContribStatus(e.target.value as ContributionStatus)
                  }
                  className={INPUT_CLS}
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="partial">Partial</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
              <div>
                <label htmlFor="edit-contrib-amount" className={LABEL_CLS}>
                  Contribution (₦)
                </label>
                <input
                  id="edit-contrib-amount"
                  type="number"
                  min={0}
                  value={editContribAmount}
                  onChange={(e) => setEditContribAmount(e.target.value)}
                  placeholder="0"
                  className={INPUT_CLS}
                />
              </div>
            </div>

            <div>
              <label htmlFor="edit-contrib-note" className={LABEL_CLS}>
                Private Note (Optional)
              </label>
              <input
                id="edit-contrib-note"
                value={editContribNote}
                onChange={(e) => setEditContribNote(e.target.value)}
                placeholder="e.g. Sent transfer receipt on WhatsApp"
                className={INPUT_CLS}
              />
            </div>

            <div className="rounded-xl bg-[#F4F5F6] border border-neutral-200 p-3 flex items-center justify-between gap-2">
              <div className="text-xs">
                <p className="font-semibold text-neutral-900">Personal PIN</p>
                {resetPinResult ? (
                  <p className="font-mono text-sm font-bold text-[#0E2A1F]">
                    New PIN: {resetPinResult}
                  </p>
                ) : (
                  <p className="text-neutral-500">Encrypted</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleRegeneratePin(editingGuest.id)}
                className={`${BTN_SECONDARY} h-9 px-3 text-xs`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                Reset PIN
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingGuest(null)}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button type="submit" className={BTN_PRIMARY}>
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Merge Duplicate Modal */}
      {mergeSource && (
        <div
          onClick={() => setMergeSource(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleMerge}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl bg-white border border-neutral-200 text-neutral-900 p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                Merge Duplicate Guest
              </h3>
              <button
                type="button"
                onClick={() => setMergeSource(null)}
                aria-label="Close merge modal"
                className="h-8 w-8 rounded-lg hover:bg-neutral-100 flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Move all songs, votes, and check-ins from{" "}
              <strong>{mergeSource.displayName}</strong> into the primary guest
              below, then delete the duplicate entry.
            </p>
            <div>
              <label htmlFor="merge-target-select" className={LABEL_CLS}>
                Primary Guest to Keep
              </label>
              <select
                id="merge-target-select"
                required
                value={mergeTargetId}
                onChange={(e) => setMergeTargetId(e.target.value)}
                className={INPUT_CLS}
              >
                <option value="">Select primary guest...</option>
                {data.guests
                  .filter((g) => g.id !== mergeSource.id)
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.displayName} ({g.inviteCode})
                    </option>
                  ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMergeSource(null)}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button type="submit" className={BTN_PRIMARY}>
                Merge &amp; Remove Duplicate
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
