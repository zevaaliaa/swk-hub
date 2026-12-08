"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Circle, Loader2, MapPinned, XCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { apiPost } from "@/lib/api";
import { rupiah } from "@/lib/format";
import { FLOW, METHOD_LABEL, STATUS_LABEL, TRACKABLE, dateTime, type OrderStatus, type PaymentMethod, type PaymentStatus } from "@/lib/orders";
import { ConfirmModal } from "./ConfirmModal";
import { DemoSimulator } from "./DemoSimulator";
import { PaymentBadge, StatusBadge } from "./StatusBadge";

type Order = {
  id: string; customer_id: string; status: OrderStatus; subtotal: number; shipping_fee: number; discount: number; total: number;
  note: string | null; cancel_reason: string | null; created_at: string;
  recipient_name: string | null; recipient_phone: string | null; delivery_address: string | null;
  stores: { name: string; market_name: string | null } | null;
  order_items: { id: string; product_name: string; unit_price: number; unit: string; quantity: number; note: string | null }[];
  payments: { id: string; method: PaymentMethod; status: PaymentStatus; amount: number; expires_at: string | null; created_at: string }[];
  delivery_tracking: { id: string; status: OrderStatus; note: string | null; created_at: string }[];
};
const SELECT = "id,customer_id,status,subtotal,shipping_fee,discount,total,note,cancel_reason,created_at,recipient_name,recipient_phone,delivery_address,stores(name,market_name),order_items(id,product_name,unit_price,unit,quantity,note),payments(id,method,status,amount,expires_at,created_at),delivery_tracking(id,status,note,created_at)";

export function OrderDetail({ id }: { id: string }) {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [paying, setPaying] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    const { data } = await supabase.from("orders").select(SELECT).eq("id", id).maybeSingle<Order>();
    setOrder(data && data.customer_id === user.id ? data : null);
  }, [id, user]);
  useEffect(() => { load(); }, [load]);

  const pay = order ? [...order.payments].sort((a, b) => b.created_at.localeCompare(a.created_at))[0] : undefined;
  const waiting = !!order && order.status === "order_received" && pay?.status === "pending" && pay.method !== "cod";

  // Status pembayaran datang dari webhook server -> cek berkala selama menunggu.
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(load, 6000);
    return () => clearInterval(t);
  }, [waiting, load]);
  // Perubahan status dari toko/driver.
  useEffect(() => {
    if (!supabase || !user) return;
    const ch = supabase.channel(`order-${id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${id}` }, () => load())
      .subscribe();
    return () => { supabase?.removeChannel(ch); };
  }, [id, user, load]);

  const payNow = async () => {
    setPaying(true);
    const r = await apiPost<{ redirect_url?: string }>("/api/payments/midtrans/charge", { orderId: id });
    if (r.ok && r.data.redirect_url) { window.location.href = r.data.redirect_url; return; }
    setPaying(false);
    toast("err", r.data.error === "payment_not_configured" ? "Pembayaran online belum dikonfigurasi di server." : r.data.error === "payment_expired" ? "Batas waktu pembayaran sudah habis." : "Gagal membuka halaman pembayaran. Coba lagi.");
    load();
  };
  const cancel = async () => {
    setCancelling(true);
    const r = await apiPost("/api/orders/cancel", { orderId: id });
    setCancelling(false); setCancelOpen(false);
    if (!r.ok) return toast("err", r.data.error ?? "Gagal membatalkan pesanan.");
    toast("ok", "Pesanan dibatalkan."); load();
  };

  if (authLoading || (user && order === undefined)) return <p className="flex items-center gap-2 text-brand-deep/70"><Loader2 className="animate-spin" size={18} />Memuat pesanan...</p>;
  if (!user) return <div className="rounded-2xl bg-cream/60 p-10 text-center"><p className="font-semibold">Login untuk melihat pesanan.</p><Link href={`/login?next=/orders/${id}`} className="mt-4 inline-block rounded-full bg-brand px-6 py-2.5 font-semibold text-white">Login</Link></div>;
  if (!order) return <div className="rounded-2xl bg-cream/60 p-10 text-center"><p className="font-semibold">Pesanan tidak ditemukan.</p><Link href="/orders" className="mt-4 inline-block text-sm font-semibold underline">Kembali ke pesanan saya</Link></div>;

  const ended = order.status === "cancelled" || order.status === "rejected";
  const reached = new Set(order.delivery_tracking.map((t) => t.status));
  const canCancel = order.status === "order_received" && pay?.status !== "paid";
  const expired = !!pay?.expires_at && new Date(pay.expires_at) < new Date();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-brand-deep">Pesanan #{order.id.slice(0, 8)}</h1>
          <p className="text-sm text-brand-deep/70">{order.stores?.name}{order.stores?.market_name ? ` - ${order.stores.market_name}` : ""} - {dateTime(order.created_at)}</p>
        </div>
        <div className="flex gap-2"><StatusBadge status={order.status} />{pay && <PaymentBadge status={pay.status} />}</div>
      </div>

      {waiting && (
        <div className="rounded-2xl border border-promo/40 bg-cream p-4 text-sm">
          <p className="font-bold">Menunggu pembayaran {METHOD_LABEL[pay!.method]}</p>
          <p className="mt-1 text-brand-deep/80">Selesaikan pembayaran sebelum {pay!.expires_at ? dateTime(pay!.expires_at) : "batas waktu"}; setelah itu pesanan batal otomatis. Halaman ini memperbarui diri saat pembayaran terkonfirmasi.</p>
          {!expired && <button onClick={payNow} disabled={paying} className="mt-3 flex items-center gap-2 rounded-full bg-promo px-5 py-2 font-bold text-white hover:bg-promo-dark disabled:opacity-60">{paying && <Loader2 size={16} className="animate-spin" />}Bayar sekarang</button>}
        </div>
      )}
      {order.status === "delivered" && (
        <div className="flex items-start gap-3 rounded-2xl bg-brand-soft p-4 text-sm">
          <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-brand" />
          <div><p className="font-bold text-brand-dark">Pesanan selesai</p><p className="mt-0.5 text-brand-deep/75">Pesanan sudah diterima{pay?.status === "paid" ? " dan pembayaran lunas" : ""}. Terima kasih sudah belanja di SWK-hub.</p></div>
        </div>
      )}
      {!ended && order.status !== "delivered" && <DemoSimulator orderId={order.id} onStep={load} />}
      {pay?.method === "cod" && order.status === "order_received" && <p className="rounded-2xl bg-brand-soft p-4 text-sm">Bayar tunai ke driver saat pesanan tiba: <b>{rupiah(order.total)}</b>.</p>}
      {ended && <p className="flex items-start gap-2 rounded-2xl bg-red-50 p-4 text-sm text-red-700"><XCircle size={18} className="mt-0.5 shrink-0" />{order.status === "rejected" ? "Pesanan ditolak toko" : "Pesanan dibatalkan"}{order.cancel_reason ? `: ${order.cancel_reason}` : "."}{pay?.status === "paid" ? " Pembayaran sudah masuk; pengembalian dana diproses melalui admin SWK-hub." : ""}</p>}

      {!ended && (
        <ol className="grid gap-2 rounded-2xl bg-white p-5 ring-1 ring-brand/10 sm:grid-cols-2">
          {FLOW.map((s) => (
            <li key={s} className={`flex items-center gap-2 text-sm ${reached.has(s) ? "font-semibold text-brand-dark" : "text-brand-deep/40"}`}>
              {reached.has(s) ? <CheckCircle2 size={18} className="text-brand" /> : <Circle size={18} />}{STATUS_LABEL[s]}
            </li>
          ))}
        </ol>
      )}
      {TRACKABLE.includes(order.status) && (
        <Link href={`/orders/${order.id}/track`} className="flex items-center justify-center gap-2 rounded-full bg-brand py-3 font-bold text-white hover:bg-brand-dark">
          <MapPinned size={18} />{order.status === "delivered" ? "Lihat perjalanan pesanan" : "Lacak driver di peta"}
        </Link>
      )}

      <section>
        <h2 className="font-bold">Rincian</h2>
        <ul className="mt-3 divide-y divide-brand/10 rounded-2xl bg-white ring-1 ring-brand/10">
          {order.order_items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3 p-4 text-sm">
              <div><p className="font-semibold">{i.product_name}</p><p className="text-brand-deep/70">{i.quantity} x {rupiah(i.unit_price)} / {i.unit}</p>{i.note && <p className="mt-1 text-xs italic text-brand-deep/60">Catatan: {i.note}</p>}</div>
              <p className="font-bold">{rupiah(i.unit_price * i.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{rupiah(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Ongkos kirim</dt><dd>{rupiah(order.shipping_fee)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between text-brand-dark"><dt>Diskon</dt><dd>-{rupiah(order.discount)}</dd></div>}
          <div className="flex justify-between border-t border-brand/10 pt-2 text-base font-extrabold"><dt>Total</dt><dd>{rupiah(order.total)}</dd></div>
        </dl>
      </section>

      <section className="rounded-2xl bg-cream/60 p-5 text-sm">
        <h2 className="font-bold">Dikirim ke</h2>
        <p className="mt-1">{order.recipient_name} ({order.recipient_phone})<br />{order.delivery_address}</p>
        {order.note && <p className="mt-2 text-brand-deep/70">Catatan: {order.note}</p>}
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/orders" className="rounded-full border border-brand/30 px-5 py-2 text-sm font-semibold">Semua pesanan</Link>
        {canCancel && <button onClick={() => setCancelOpen(true)} className="rounded-full border border-red-300 px-5 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">Batalkan pesanan</button>}
        {order.status === "order_received" && pay?.status === "paid" && <p className="self-center text-xs text-brand-deep/60">Pesanan sudah dibayar. Pembatalan lewat penjual atau bantuan SWK-hub.</p>}
      </div>

      <ConfirmModal open={cancelOpen} title="Batalkan pesanan?" confirmLabel="Ya, batalkan" danger busy={cancelling} onConfirm={cancel} onClose={() => setCancelOpen(false)}>
        Stok dikembalikan ke toko dan voucher (jika ada) dapat dipakai lagi.
      </ConfirmModal>
    </div>
  );
}
