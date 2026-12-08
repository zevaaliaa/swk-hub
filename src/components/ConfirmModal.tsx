"use client";
import { useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";

type Props = {
  open: boolean; title: string; children?: React.ReactNode; confirmLabel: string; cancelLabel?: string;
  danger?: boolean; busy?: boolean; onConfirm: () => void; onClose: () => void;
};

export function ConfirmModal({ open, title, children, confirmLabel, cancelLabel = "Kembali", danger, busy, onConfirm, onClose }: Props) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    ref.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, busy, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-brand-deep/50 p-4" onClick={() => !busy && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="font-display text-xl font-bold">{title}</h2>
        {children && <div className="mt-3 text-sm text-brand-deep/80">{children}</div>}
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={onClose} disabled={busy} className="rounded-full border border-brand/30 px-5 py-2 text-sm font-semibold disabled:opacity-50">{cancelLabel}</button>
          <button ref={ref} onClick={onConfirm} disabled={busy}
            className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold text-white disabled:opacity-60 ${danger ? "bg-red-600 hover:bg-red-700" : "bg-brand hover:bg-brand-dark"}`}>
            {busy && <Loader2 size={16} className="animate-spin" />}{confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
