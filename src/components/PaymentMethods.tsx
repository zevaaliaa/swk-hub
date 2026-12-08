"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Banknote, CreditCard, Landmark, QrCode, Store, Wallet, type LucideIcon } from "lucide-react";
import { PayLogo } from "./PayLogo";
import type { PaymentMethod } from "@/lib/orders";

type Def = { key: PaymentMethod; title: string; desc: string; icon: LucideIcon; logos: string[]; how: string };

export const METHOD_DEFS: Def[] = [
  { key: "qris", title: "QRIS", desc: "Scan dengan aplikasi bank atau e-wallet apa pun", icon: QrCode, logos: ["qris"], how: "Kode QR ditampilkan di halaman pembayaran Midtrans. Scan lewat aplikasi bank atau e-wallet Anda sebelum batas waktu habis." },
  { key: "ewallet", title: "E-Wallet", desc: "GoPay, ShopeePay, dan e-wallet lain yang aktif di Midtrans", icon: Wallet, logos: ["gopay", "shopeepay", "dana", "ovo"], how: "Anda diarahkan ke halaman pembayaran resmi Midtrans, lalu ke aplikasi e-wallet untuk konfirmasi. DANA, OVO, dan LinkAja tampil bila sudah diaktifkan di akun Midtrans toko." },
  { key: "bank_transfer", title: "Virtual Account", desc: "Transfer lewat ATM, m-banking, atau internet banking", icon: Landmark, logos: ["bca", "bni", "bri", "mandiri", "permata"], how: "Nomor Virtual Account dan tombol salin ditampilkan di halaman Midtrans setelah Anda memilih bank." },
  { key: "card", title: "Kartu Debit / Kredit", desc: "Visa dan Mastercard", icon: CreditCard, logos: ["visa", "mastercard"], how: "Data kartu diisi di halaman aman Midtrans (3-D Secure). SWK-hub tidak pernah menyimpan atau melihat nomor kartu Anda." },
  { key: "retail", title: "Gerai Retail", desc: "Bayar tunai di Alfamart atau Indomaret", icon: Store, logos: ["alfamart", "indomaret"], how: "Anda mendapat kode pembayaran. Tunjukkan kode itu ke kasir gerai sebelum batas waktu habis." },
  { key: "cod", title: "Bayar di Tempat (COD)", desc: "Bayar tunai ke driver saat pesanan tiba", icon: Banknote, logos: [], how: "Siapkan uang pas. Pembayaran diserahkan ke driver saat pesanan diterima." }
];

export function PaymentMethods({ value, onChange, online, disabledCod, codHint }: {
  value: PaymentMethod; onChange: (m: PaymentMethod) => void; online: boolean | null; disabledCod: boolean; codHint?: string;
}) {
  const state = (k: PaymentMethod) => k === "cod" ? { off: disabledCod, why: codHint } : { off: !online, why: online === false ? "Belum dikonfigurasi" : undefined };
  return (
    <div className="mt-4 space-y-2.5">
      {METHOD_DEFS.map((m) => {
        const { off, why } = state(m.key);
        const sel = value === m.key && !off;
        const Icon = m.icon;
        return (
          <div key={m.key}>
            <label className={`flex items-center gap-4 rounded-2xl border p-4 transition ${off ? "cursor-not-allowed border-black/[0.06] bg-[#F7F7F5] opacity-60" : sel ? "cursor-pointer border-brand bg-brand-soft/60 shadow-[0_0_0_1px_#22A06B]" : "cursor-pointer border-black/10 bg-white hover:border-brand/50"}`}>
              <input type="radio" name="method" disabled={off} checked={sel} onChange={() => onChange(m.key)} className="h-4 w-4 accent-[#22A06B]" />
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${sel ? "bg-brand text-white" : "bg-[#F1F3EF] text-brand-dark"}`}><Icon size={20} strokeWidth={1.7} /></span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2"><b className="text-sm">{m.title}</b>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${off ? "bg-black/5 text-brand-deep/55" : "bg-brand-soft text-brand-dark"}`}>{off ? "Tidak tersedia" : "Tersedia"}</span></span>
                <span className="mt-0.5 block text-xs text-brand-deep/60">{off && why ? why : m.desc}</span>
              </span>
              <span className="hidden flex-wrap justify-end gap-1.5 sm:flex sm:max-w-[16rem]">{m.logos.map((l) => <PayLogo key={l} code={l} />)}</span>
            </label>
            <AnimatePresence initial={false}>
              {sel && (
                <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-4 pt-2 text-xs leading-relaxed text-brand-deep/65">{m.how}</motion.p>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
