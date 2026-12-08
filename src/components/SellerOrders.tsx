"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, PackageCheck, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useSeller } from "@/lib/seller";
import { useToast } from "@/lib/toast";
import { rupiah } from "@/lib/format";
import { METHOD_LABEL, dateTime, friendlyError, type OrderStatus, type PaymentMethod, type PaymentStatus } from "@/lib/orders";
import { ConfirmModal } from "./ConfirmModal";
import { ChatPanel, useUnread } from "./ChatPanel";
import { useAuth } from "@/lib/auth";
import { MessageCircle, Bike, Phone } from "lucide-react";
import { PaymentBadge, StatusBadge } from "./StatusBadge";

type Row = {
  id: string; status: OrderStatus; total: number; subtotal: number; created_at: string; note: string | null;
  recipient_name: string | null; recipient_phone: string | null; delivery_address: string | null;
  order_items: { id: string; product_name: string; quantity: number; unit: string; unit_price: number; note: string | null }[];
  payments: { method: PaymentMethod; status: PaymentStatus; created_at: string }[];
  driver_id: string | null;
};
const SELECT = "id,driver_id,status,total,subtotal,created_at,note,recipient_name,recipient_phone,delivery_address,order_items(id,product_name,quantity,unit,unit_price,note),payments(method,status,created_at)";
const TABS = [
  { key: "new", label: "Baru", statuses: ["order_received"] },
  { key: "prep", label: "Disiapkan", statuses: ["preparing"] },
  { key: "ship", label: "Pengantaran", statuses: ["finding_driver", "driver_assigned", "driver_picking_up", "on_the_way", "arriving_soon"] },
  { key: "done", label: "Selesai", statuses: ["delivered"] },
  { key: "bad", label: "Batal/Ditolak", statuses: ["cancelled", "rejected"] }
] as const;

function DriverLine({ order }: { order: Row }) {
  const [info, setInfo] = useState<{ name: string; phone: string | null; vehicle: string; plate: string | null } | null>(null);
  useEffect(() => {
    if (!supabase || !order.driver_id) { setInfo(null); return; }
    supabase.rpc("order_driver_info", { p_order: order.id }).then(({ data }) => setInfo((data as typeof info) ?? null));
  }, [order.id, order.driver_id, order.status]);
  if (!order.driver_id) return <p className="text-xs text-brand-deep/60">Menunggu driver menerima pesanan. Pastikan pesanan sudah siap diambil.</p>;
  if (!info) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-brand-soft px-3 py-2 text-sm">
      <span className="flex items-center gap-1.5 font-semibold"><Bike size={15} />{info.name}</span>
      <span>{info.vehicle}{info.plate ? ` - ${info.plate}` : ""}</span>
      {info.phone && <a href={`tel:${info.phone}`} className="flex items-center gap-1 font-semibold underline"><Phone size={13} />{info.phone}</a>}
    </p>
  );
}

function BuyerChatButton({ order, onOpen }: { order: Row; onOpen: () => void }) {
  const { user } = useAuth();
  const n = useUnread(order.id, "seller", user?.id);
  return (
    <button onClick={onOpen} className="flex items-center gap-1 rounded-full border border-brand/30 px-4 py-2 text-sm font-semibold hover:bg-brand-soft"><MessageCircle size={15} />Chat pembeli{n > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-promo px-1 text-[11px] font-bold text-white">{n}</span>}</button>
  );
}

export function SellerOrders() {
  const { store } = useSeller();
  const toast = useToast();
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("new");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Row | null>(null);
  const [reason, setReason] = useState("");
  const [chatOrder, setChatOrder] = useState<Row | null>(null);
  const { user } = useAuth();

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.from("orders").select(SELECT).eq("store_id", store.id).order("created_at", { ascending: false }).limit(100).returns<Row[]>();
    setRows(data ?? []);
  }, [store.id]);
  useEffect(() => { load(); }, [load]);

  // Pesanan baru muncul otomatis.
  useEffect(() => {
    if (!supabase) return;
    const ch = supabase.channel(`seller-orders-${store.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `store_id=eq.${store.id}` }, (p) => {
        if (p.eventType === "INSERT") toast("ok", "Pesanan baru masuk.");
        load();
      }).subscribe();
    return () => { supabase?.removeChannel(ch); };
  }, [store.id, load, toast]);

  const act = async (o: Row, action: "accept" | "ready" | "reject", why?: string) => {
    if (!supabase) return;
    setBusyId(o.id);
    const { error } = await supabase.rpc("seller_order_action", { p_order: o.id, p_action: action, p_reason: why ?? null });
    setBusyId(null);
    if (error) toast("err", friendlyError(error.message));
    else toast("ok", action === "accept" ? "Pesanan diterima." : action === "ready" ? "Pesanan ditandai siap." : "Pesanan ditolak.");
    setRejecting(null); setReason(""); load();
  };

  const current = TABS.find((t) => t.key === tab)!;
  const list = (rows ?? []).filter((o) => (current.statuses as readonly string[]).includes(o.status));
  const countOf = (k: string) => (rows ?? []).filter((o) => (TABS.find((t) => t.key === k)!.statuses as readonly string[]).includes(o.status)).length;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold">Pesanan</h1>
      <div role="tablist" className="flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${tab === t.key ? "bg-brand text-white" : "bg-cream hover:bg-cream-dark"}`}>
            {t.label}{rows && countOf(t.key) > 0 ? ` (${countOf(t.key)})` : ""}
          </button>
        ))}
      </div>
      {rows === null ? <p className="flex items-center gap-2 text-brand-deep/70"><Loader2 className="animate-spin" size={18} />Memuat...</p>
        : list.length === 0 ? <p className="rounded-2xl bg-cream/60 p-10 text-center font-semibold">Tidak ada pesanan di tab ini.</p>
        : (
          <ul className="space-y-4">
            {list.map((o) => {
              const pay = [...o.payments].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
              const payable = pay?.method === "cod" || pay?.status === "paid";
              return (
                <li key={o.id} className="rounded-2xl bg-white p-5 ring-1 ring-brand/10">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><p className="font-bold">#{o.id.slice(0, 8)}</p><p className="text-xs text-brand-deep/60">{dateTime(o.created_at)}</p></div>
                    <div className="flex flex-wrap gap-2"><StatusBadge status={o.status} />{pay && <PaymentBadge status={pay.status} />}</div>
                  </div>
                  <ul className="mt-3 space-y-1 text-sm">
                    {o.order_items.map((i) => <li key={i.id}>{i.quantity} {i.unit} {i.product_name}{i.note && <span className="italic text-brand-deep/60"> - catatan: {i.note}</span>}</li>)}
                  </ul>
                  <p className="mt-3 text-sm text-brand-deep/70">Penerima: {o.recipient_name} ({o.recipient_phone}) - {o.delivery_address}</p>
                  {o.note && <p className="text-sm text-brand-deep/70">Catatan pembeli: {o.note}</p>}
                  <p className="mt-2 text-sm">Nilai barang <b>{rupiah(o.subtotal)}</b> - Total pembeli {rupiah(o.total)}{pay && ` - ${METHOD_LABEL[pay.method]}`}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {o.status === "order_received" && (
                      <>
                        <button onClick={() => act(o, "accept")} disabled={busyId === o.id || !payable || store.verification !== "verified"} className="flex items-center gap-1 rounded-full bg-brand px-4 py-2 text-sm font-bold text-white disabled:opacity-50"><Check size={15} />Terima</button>
                        <button onClick={() => setRejecting(o)} disabled={busyId === o.id} className="flex items-center gap-1 rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50"><X size={15} />Tolak</button>
                        {!payable && <p className="self-center text-xs text-brand-deep/60">Menunggu pembayaran pembeli sebelum bisa diterima.</p>}
                      </>
                    )}
                    {o.status === "preparing" && (
                      <>
                        <button onClick={() => act(o, "ready")} disabled={busyId === o.id} className="flex items-center gap-1 rounded-full bg-promo px-4 py-2 text-sm font-bold text-white disabled:opacity-50"><PackageCheck size={15} />Tandai siap diambil driver</button>
                        <button onClick={() => setRejecting(o)} disabled={busyId === o.id} className="rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50">Batalkan (stok habis)</button>
                      </>
                    )}
                    {["finding_driver", "driver_assigned", "driver_picking_up", "on_the_way", "arriving_soon"].includes(o.status) && <DriverLine order={o} />}
                    {!["cancelled", "rejected"].includes(o.status) && <BuyerChatButton order={o} onOpen={() => setChatOrder(o)} />}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      {chatOrder && user && (
        <div className="fixed inset-0 z-[70] grid place-items-end bg-brand-deep/50 p-0 sm:place-items-center sm:p-4" onClick={() => setChatOrder(null)}>
          <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <ChatPanel orderId={chatOrder.id} channel="seller" meId={user.id} peerName={chatOrder.recipient_name ?? "Pembeli"} className="h-[28rem]" quickReplies={["Pesanan sedang disiapkan", "Stok kurang, boleh diganti?", "Pesanan sudah siap"]} />
            <button onClick={() => setChatOrder(null)} className="mt-2 w-full rounded-full bg-white py-2.5 text-sm font-bold">Tutup</button>
          </div>
        </div>
      )}
      <ConfirmModal open={!!rejecting} title="Tolak pesanan?" confirmLabel="Tolak pesanan" danger busy={busyId === rejecting?.id} onConfirm={() => rejecting && act(rejecting, "reject", reason)} onClose={() => { setRejecting(null); setReason(""); }}>
        <p>Stok dikembalikan. {rejecting && rejecting.payments.some((p) => p.status === "paid") ? "Pesanan ini sudah dibayar; pengembalian dana diproses admin." : ""}</p>
        <label className="mt-3 block font-semibold">Alasan (dilihat pembeli)
          <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} placeholder="mis. stok habis" className="mt-1 w-full rounded-xl border border-brand/20 px-3 py-2 text-sm font-normal" />
        </label>
      </ConfirmModal>
    </div>
  );
}
