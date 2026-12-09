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

  // Add guest modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newContribAmount, setNewContribAmount] = useState("0");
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
  const [editContribAmount, setEditContribAmount] = useState("0");
  const [editContribNote, setEditContribNote] = useState("");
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
      color: { dark: "#0E2A1F", light: "#F7F5EE" },
    }).then(setQrDataUrl);
  }, [venueQrUrl]);

  function copyText(key: string, text: string) {
    void navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  function buildWhatsappInvite(guest: GuestAdminDTO, pinHint?: string) {
    const link = `${origin}/join/${guest.inviteCode}`;
    const pinLine = pinHint ? `\nBackup PIN: ${pinHint}` : "";
    return `Hey ${guest.displayName}! Here's your personal Flux Babies picnic link for Dec 23 at Ndubuisi Kanu Park: ${link}${pinLine}\n\nTap it to confirm RSVP and drop your songs on the playlist!`;
  }

  async function handleAddGuest(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/guests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: newName,
        contributionAmount: Number(newContribAmount) || 0,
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
      setNewContribAmount("0");
      setAddOpen(false);
      await onRefresh();
    }
  }

  function openEdit(guest: GuestAdminDTO) {
    setEditingGuest(guest);
    setEditName(guest.displayName);
    setEditNickname(guest.nickname || guest.nicknameDraft);
    setEditMission(guest.secretMission || guest.secretMissionDraft);
    setEditContribStatus(guest.contributionStatus);
    setEditContribAmount(String(guest.contributionAmount));
    setEditContribNote(guest.contributionNote);
    setResetPinResult(null);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingGuest) return;
    await fetch(`/api/admin/guests/${editingGuest.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: editName,
        nickname: editingGuest.checkedInAt ? editNickname : undefined,
        nicknameDraft: editNickname,
        secretMission: editingGuest.checkedInAt ? editMission : undefined,
        secretMissionDraft: editMission,
        contributionStatus: editContribStatus,
        contributionAmount: Number(editContribAmount) || 0,
        contributionNote: editContribNote,
      }),
    });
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
          { label: "RSVP Going", val: goingCount },
          { label: "Checked In", val: checkedInCount },
          { label: "Paid Token", val: paidCount },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl bg-[#F7F5EE] text-[#111827] p-4"
          >
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#4B5563]">
              {kpi.label}
            </p>
            <p className="font-display text-2xl font-extrabold mt-1">
              {kpi.val}
            </p>
          </div>
        ))}
      </div>

      {/* Printable Park Gate QR Card */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 flex flex-col sm:flex-row items-center gap-5">
        <div className="shrink-0 rounded-2xl bg-[#0E2A1F] p-3 text-center">
          {qrDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt="Ndubuisi Kanu Park Check-In QR"
              className="w-40 h-40 rounded-xl"
            />
          )}
          <p className="font-mono text-[11px] text-[#BEF264] mt-2">
            {data.event.venueGateCode}
          </p>
        </div>

        <div className="flex-1 space-y-3 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#143B2B] font-bold">
            <QrCode className="h-4 w-4" />
            Physical Park Gate QR Code
          </div>
          <h3 className="font-display text-xl font-extrabold">
            Print &amp; bring this to Ndubuisi Kanu Park
          </h3>
          <p className="text-xs text-[#4B5563] leading-relaxed">
            Guests must scan this venue-gated QR at the park to switch from
            signed-in to physically Checked In (preventing remote prank
            check-ins from traffic).
          </p>
          <p className="font-mono text-[11px] bg-white border border-[#EAE5D9] rounded-xl px-3 py-2 break-all">
            {venueQrUrl}
          </p>
          <div className="flex flex-wrap gap-2 justify-center sm:justify-start no-print">
            <button
              type="button"
              onClick={() => copyText("venue-qr", venueQrUrl)}
              className="min-h-10 rounded-xl bg-[#0E2A1F] text-[#BEF264] text-xs font-bold px-3.5 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedKey === "venue-qr" ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              Copy URL
            </button>
            {qrDataUrl && (
              <a
                href={qrDataUrl}
                download="flux-babies-park-gate-qr.png"
                className="min-h-10 rounded-xl bg-[#EAE5D9] text-[#111827] text-xs font-bold px-3.5 inline-flex items-center gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                Download PNG
              </a>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-10 rounded-xl bg-[#EAE5D9] text-[#111827] text-xs font-bold px-3.5 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/admin/event", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ regenerateGateCode: true }),
                });
                await onRefresh();
              }}
              className="min-h-10 rounded-xl bg-white border border-[#EAE5D9] text-[#4B5563] text-xs font-bold px-3.5 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Rotate Gate Code
            </button>
          </div>
        </div>
      </section>

      {/* One-time Created Guest Credentials Banner */}
      {createdNotice && (
        <div className="rounded-3xl bg-[#BEF264] text-[#091C14] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="font-display font-extrabold text-sm">
              Added {createdNotice.name}! Share this one-time PIN:
            </p>
            <button
              type="button"
              onClick={() => setCreatedNotice(null)}
              className="h-7 w-7 rounded-full bg-black/10 flex items-center justify-center cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="font-mono text-xs">
            Invite URL: {origin}/join/{createdNotice.inviteCode} · Backup PIN:{" "}
            <strong>{createdNotice.pin}</strong>
          </p>
        </div>
      )}

      {/* Guest Roster */}
      <section className="rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-extrabold">
              Guest Manager &amp; Contributions
            </h3>
            <p className="text-xs text-[#4B5563]">
              Contribution statuses stay strictly private to organisers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="min-h-11 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-xs px-4 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            Add Guest
          </button>
        </div>

        <div className="space-y-2.5">
          {data.guests.map((guest) => (
            <div
              key={guest.id}
              className="rounded-2xl bg-white border border-[#EAE5D9] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display font-bold text-base">
                      {guest.displayName}
                    </p>
                    <span className="font-mono text-[11px] bg-[#EAE5D9] px-2 py-0.5 rounded-md">
                      {guest.inviteCode}
                    </span>
                    {guest.isPotentialDuplicate && (
                      <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-bold">
                        Possible Duplicate
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#4B5563] mt-0.5">
                    RSVP:{" "}
                    <strong className="capitalize">
                      {guest.rsvpStatus.replace("_", " ")}
                    </strong>{" "}
                    · Token:{" "}
                    <strong className="capitalize">
                      {guest.contributionStatus} (₦
                      {guest.contributionAmount.toLocaleString()})
                    </strong>
                  </p>
                  {guest.funFact && (
                    <p className="text-xs text-[#143B2B] mt-1 bg-[#F7F5EE] border border-[#EAE5D9] rounded-lg px-2.5 py-1.5">
                      <strong className="font-mono text-[10px] uppercase mr-1.5">
                        Secret Ammo:
                      </strong>
                      {guest.funFact}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        `inv-${guest.id}`,
                        buildWhatsappInvite(guest)
                      )
                    }
                    className="min-h-9 rounded-xl bg-[#EAE5D9] px-3 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === `inv-${guest.id}` ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> WhatsApp Invite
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
                    className={`min-h-9 rounded-xl px-3 text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                      guest.checkedInAt
                        ? "bg-[#BEF264] text-[#091C14]"
                        : "bg-white border border-[#EAE5D9] text-[#4B5563]"
                    }`}
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    {guest.checkedInAt ? "At Park" : "Mark Checked In"}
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
                        className="min-h-9 rounded-xl bg-[#0E2A1F] text-[#BEF264] px-3 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        Drop Into Smallest Team
                      </button>
                    )}

                  <button
                    type="button"
                    onClick={() => openEdit(guest)}
                    className="min-h-9 rounded-xl bg-[#0E2A1F] text-[#BEF264] px-3 text-xs font-semibold cursor-pointer"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    title="Merge duplicate guest"
                    onClick={() => {
                      setMergeSource(guest);
                      setMergeTargetId("");
                    }}
                    className="min-h-9 rounded-xl bg-[#EAE5D9] px-2.5 text-xs font-semibold inline-flex items-center cursor-pointer"
                  >
                    <GitMerge className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    aria-label={`Delete ${guest.displayName}`}
                    onClick={async () => {
                      await fetch(`/api/admin/guests/${guest.id}`, {
                        method: "DELETE",
                      });
                      await onRefresh();
                    }}
                    className="min-h-9 rounded-xl bg-red-50 text-red-700 px-2.5 inline-flex items-center cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Add Guest Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddGuest}
            className="w-full max-w-md rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold">
                Add Invited Guest
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="h-8 w-8 rounded-full bg-[#EAE5D9] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Display Name (e.g. Chidi)"
              className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
            />
            <input
              type="number"
              min={0}
              value={newContribAmount}
              onChange={(e) => setNewContribAmount(e.target.value)}
              placeholder="Contribution Amount (₦)"
              className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
            />
            <button
              type="submit"
              className="w-full min-h-12 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-sm cursor-pointer"
            >
              Generate Invite Link &amp; PIN
            </button>
          </form>
        </div>
      )}

      {/* Edit Guest Modal */}
      {editingGuest && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold">
                Edit {editingGuest.displayName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingGuest(null)}
                className="h-8 w-8 rounded-full bg-[#EAE5D9] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#4B5563]">
                Display Name
              </label>
              <input
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#4B5563]">
                Nickname / Alias
              </label>
              <input
                value={editNickname}
                onChange={(e) => setEditNickname(e.target.value)}
                className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#4B5563]">
                Secret Mission
              </label>
              <textarea
                rows={2}
                value={editMission}
                onChange={(e) => setEditMission(e.target.value)}
                className="w-full rounded-2xl bg-white border border-[#EAE5D9] p-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#4B5563]">
                  Contribution Status
                </label>
                <select
                  value={editContribStatus}
                  onChange={(e) =>
                    setEditContribStatus(e.target.value as ContributionStatus)
                  }
                  className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3 text-sm"
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="partial">Partial</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#4B5563]">
                  Amount (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editContribAmount}
                  onChange={(e) => setEditContribAmount(e.target.value)}
                  className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3 text-sm"
                />
              </div>
            </div>

            <input
              value={editContribNote}
              onChange={(e) => setEditContribNote(e.target.value)}
              placeholder="Private contribution note..."
              className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
            />

            <div className="rounded-2xl bg-[#EAE5D9]/60 p-3 flex items-center justify-between gap-2">
              <div className="text-xs">
                <p className="font-bold">Personal PIN</p>
                {resetPinResult ? (
                  <p className="font-mono text-sm font-bold text-[#0E2A1F]">
                    New PIN: {resetPinResult}
                  </p>
                ) : (
                  <p className="text-[#4B5563]">Stored securely as hash</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleRegeneratePin(editingGuest.id)}
                className="min-h-9 rounded-xl bg-white px-3 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Reset PIN
              </button>
            </div>

            <button
              type="submit"
              className="w-full min-h-12 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-sm cursor-pointer"
            >
              Save Changes
            </button>
          </form>
        </div>
      )}

      {/* Merge Duplicate Modal */}
      {mergeSource && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleMerge}
            className="w-full max-w-md rounded-3xl bg-[#F7F5EE] text-[#111827] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold">
                Merge Duplicate Guest
              </h3>
              <button
                type="button"
                onClick={() => setMergeSource(null)}
                className="h-8 w-8 rounded-full bg-[#EAE5D9] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[#4B5563]">
              Merge <strong>{mergeSource.displayName}</strong> into the primary
              guest record below. Songs, votes, RSVPs, and check-ins will be
              safely transferred before removing the duplicate.
            </p>
            <select
              required
              value={mergeTargetId}
              onChange={(e) => setMergeTargetId(e.target.value)}
              className="w-full min-h-11 rounded-2xl bg-white border border-[#EAE5D9] px-3.5 text-sm"
            >
              <option value="">Select primary guest to keep...</option>
              {data.guests
                .filter((g) => g.id !== mergeSource.id)
                .map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.displayName} ({g.inviteCode})
                  </option>
                ))}
            </select>
            <button
              type="submit"
              className="w-full min-h-12 rounded-2xl bg-[#0E2A1F] text-[#BEF264] font-display font-bold text-sm cursor-pointer"
            >
              Merge &amp; Remove Duplicate
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
