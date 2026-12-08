"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Clock3, Loader2, MapPinned, RefreshCw, RotateCcw, XCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { apiPost } from "@/lib/api";
import { rupiah } from "@/lib/format";
import { METHOD_LABEL, PAYMENT_LABEL, dateTime, type OrderStatus, type PaymentMethod, type PaymentStatus } from "@/lib/orders";
import { Stepper } from "./Stepper";

type Row = {
  id: string; customer_id: string; status: OrderStatus; total: number; created_at: string;
  payments: { id: string; method: PaymentMethod; status: PaymentStatus; amount: number; expires_at: string | null; paid_at: string | null; created_at: string }[];
};
const SELECT = "id,customer_id,status,total,created_at,payments(id,method,status,amount,expires_at,paid_at,created_at)";

const VIEW = {
  paid: { icon: CheckCircle2, tone: "text-brand bg-brand-soft", title: "Pembayaran berhasil", text: "Terima kasih. Pesanan Anda diteruskan ke toko." },
  pending: { icon: Clock3, tone: "text-promo-dark bg-amber-50", title: "Menunggu pembayaran", text: "Kami menunggu konfirmasi dari Midtrans. Halaman ini diperbarui otomatis." },
  failed: { icon: XCircle, tone: "text-red-600 bg-red-50", title: "Pembayaran gagal", text: "Pembayaran ditolak atau dibatalkan. Tidak ada dana yang diproses untuk pesanan ini." },
  expired: { icon: Clock3, tone: "text-red-600 bg-red-50", title: "Pembayaran kedaluwarsa", text: "Batas waktu pembayaran habis dan pesanan dibatalkan. Stok dikembalikan ke toko." },
  refunded: { icon: RotateCcw, tone: "text-sky-700 bg-sky-50", title: "Dana dikembalikan", text: "Pembayaran ini sudah dikembalikan." },
  cod: { icon: CheckCircle2, tone: "text-brand bg-brand-soft", title: "Pesanan dibuat", text: "Bayar tunai ke driver saat pesanan tiba." }
} as const;

export function PaymentResult({ id }: { id: string }) {
  const { user, loading } = useAuth();
  const toast = useToast();
  const [order, setOrder] = useState<Row | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    const { data } = await supabase.from("orders").select(SELECT).eq("id", id).maybeSingle<Row>();
    setOrder(data && data.customer_id === user.id ? data : null);
  }, [id, user]);
  useEffect(() => { load(); }, [load]);

  const pay = order ? [...order.payments].sort((a, b) => b.created_at.localeCompare(a.created_at))[0] : undefined;
  // Status HANYA dari database (diperbarui webhook Midtrans), bukan dari kembalinya pengguna ke halaman ini.
  const key = !pay ? "pending" : pay.method === "cod" && pay.status === "pending" ? "cod" : pay.status;
  const waiting = key === "pending";
  useEffect(() => { if (!waiting) return; const t = setInterval(load, 4000); return () => clearInterval(t); }, [waiting, load]);

  const resume = async () => {
    setBusy(true);
    const r = await apiPost<{ redirect_url?: string }>("/api/payments/midtrans/charge", { orderId: id });
    if (r.ok && r.data.redirect_url) { window.location.href = r.data.redirect_url; return; }
    setBusy(false);
    toast("err", r.data.error === "payment_expired" ? "Batas waktu pembayaran sudah habis." : "Gagal membuka halaman pembayaran.");
    load();
  };

  if (loading || order === undefined) return <p className="flex items-center justify-center gap-2 py-16 text-brand-deep/60"><Loader2 className="animate-spin" size={18} />Memuat status...</p>;
  if (!user) return <p className="py-16 text-center"><Link href={`/login?next=${encodeURIComponent(`/payment/result?order=${id}`)}`} className="font-semibold underline">Login</Link> untuk melihat status pembayaran.</p>;
  if (!order) return <p className="py-16 text-center font-semibold">Pesanan tidak ditemukan.</p>;

  const v = VIEW[key]; const Icon = v.icon;
  const ok = key === "paid" || key === "cod";
  const bad = key === "failed" || key === "expired";
  return (
    <div>
      <Stepper current={ok ? 3 : 2} />
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-10 rounded-3xl border border-black/[0.07] bg-white p-7 text-center shadow-[0_12px_40px_-20px_rgba(20,83,45,0.35)] sm:p-10">
        <motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 16 }} className={`mx-auto grid h-20 w-20 place-items-center rounded-full ${v.tone}`}>
          {waiting ? <Loader2 size={38} className="animate-spin" /> : <Icon size={40} strokeWidth={1.6} />}
        </motion.span>
        <h1 className="mt-5 font-display text-2xl font-extrabold">{v.title}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-brand-deep/65">{v.text}</p>

        <dl className="mt-7 divide-y divide-black/[0.06] rounded-2xl bg-[#F6F8F4] px-5 text-left text-sm">
          <div className="flex justify-between py-3"><dt className="text-brand-deep/60">Nomor pesanan</dt><dd className="font-bold">#{order.id.slice(0, 8).toUpperCase()}</dd></div>
          <div className="flex justify-between py-3"><dt className="text-brand-deep/60">Total pembayaran</dt><dd className="font-bold">{rupiah(order.total)}</dd></div>
          {pay && <div className="flex justify-between py-3"><dt className="text-brand-deep/60">Metode</dt><dd className="font-semibold">{METHOD_LABEL[pay.method]}</dd></div>}
          {pay && <div className="flex justify-between py-3"><dt className="text-brand-deep/60">Status transaksi</dt><dd className="font-semibold">{PAYMENT_LABEL[pay.status]}</dd></div>}
          <div className="flex justify-between py-3"><dt className="text-brand-deep/60">Dibuat</dt><dd>{dateTime(order.created_at)}</dd></div>
        </dl>

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          {waiting && pay && pay.method !== "cod" && <button onClick={resume} disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60">{busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}Lanjutkan pembayaran</button>}
          {bad && <Link href="/cart" className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-bold text-white hover:bg-brand-dark"><RotateCcw size={16} />Coba bayar lagi</Link>}
          <Link href={`/orders/${order.id}`} className={`inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-bold ${ok ? "bg-brand text-white hover:bg-brand-dark" : "border border-black/15 hover:border-brand"}`}>Lihat Pesanan</Link>
          {ok && <Link href={`/orders/${order.id}/track`} className="inline-flex items-center justify-center gap-2 rounded-xl border border-black/15 px-6 py-3 text-sm font-bold hover:border-brand"><MapPinned size={16} />Lacak Pengiriman</Link>}
        </div>
      </motion.div>
    </div>
  );
}
