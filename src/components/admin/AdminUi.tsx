"use client";

export const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#0E2A1F] hover:bg-[#163C2D] text-white px-4 text-sm font-medium transition disabled:opacity-50 cursor-pointer";

export const BTN_SECONDARY =
  "inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-800 px-4 text-sm font-medium transition disabled:opacity-50 cursor-pointer";

export const BTN_DESTRUCTIVE =
  "inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-white border border-red-200 hover:bg-red-50 text-red-600 px-3.5 text-sm font-medium transition disabled:opacity-50 cursor-pointer";

export const BTN_ICON_SECONDARY =
  "inline-flex items-center justify-center h-9 w-9 shrink-0 rounded-xl bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-700 transition disabled:opacity-50 cursor-pointer";

export const BTN_ICON_DESTRUCTIVE =
  "inline-flex items-center justify-center h-9 w-9 shrink-0 rounded-xl bg-white border border-red-200 hover:bg-red-50 text-red-600 transition disabled:opacity-50 cursor-pointer";

export const INPUT_CLS =
  "w-full h-10 rounded-xl bg-white border border-neutral-300 px-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#0E2A1F]/20 focus:border-[#0E2A1F] transition";

export const TEXTAREA_CLS =
  "w-full rounded-xl bg-white border border-neutral-300 p-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#0E2A1F]/20 focus:border-[#0E2A1F] transition";

export const LABEL_CLS = "block text-xs font-medium text-neutral-600 mb-1.5";

export const CARD_CLS =
  "rounded-xl bg-white border border-neutral-200 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]";

export function ToggleSwitch({
  checked,
  disabled,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div className="min-w-0">
        <p className="text-sm font-medium text-neutral-900">{label}</p>
        {description && (
          <p className="text-xs text-neutral-500 mt-0.5">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-200 cursor-pointer disabled:opacity-50 ${
          checked ? "bg-[#0E2A1F]" : "bg-neutral-300"
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 mt-0.5 ${
            checked ? "translate-x-5.5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}
