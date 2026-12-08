"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, Check, Loader2, MessageCircle, Navigation, Phone, Store } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useDriver } from "@/lib/driver";
import { useToast } from "@/lib/toast";
import { rupiah } from "@/lib/format";
import { friendlyError, STATUS_LABEL } from "@/lib/orders";
import { clockTime, distanceKm, fetchRoute, fmtKm, fmtMin, navUrl, type LatLng, type Route } from "@/lib/maps";
import { MapView, type MapMarker } from "./MapView";
import { ChatPanel, useUnread } from "./ChatPanel";
import { ConfirmModal } from "./ConfirmModal";
import { StatusBadge } from "./StatusBadge";

const QUICK = ["Saya menuju toko", "Saya sudah di toko", "Saya dalam perjalanan", "Saya sudah di depan", "Mohon share lokasi/patokan"];

export function DriverActive() {
  const d = useDriver();
  const toast = useToast();
  const router = useRouter();
  const o = d.active;
  const [busy, setBusy] = useState(false);
  const [chat, setChat] = useState(false);
  const [deliverOpen, setDeliverOpen] = useState(false);
  const [code, setCode] = useState("");
  const [cashOk, setCashOk] = useState(false);
  const [codeErr, setCodeErr] = useState<string | null>(null);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [why, setWhy] = useState("");
  const [route, setRoute] = useState<Route | null>(null);
  const unread = useUnread(o?.id ?? "", "driver", d.userId, !!o);

  const toStore = !!o && (o.status === "driver_assigned" || o.status === "driver_picking_up");
  const store: LatLng | null = o?.stores?.lat != null && o.stores.lng != null ? { lat: o.stores.lat, lng: o.stores.lng } : null;
  const cust: LatLng | null = o?.delivery_lat != null && o.delivery_lng != null ? { lat: o.delivery_lat, lng: o.delivery_lng } : null;
  const target = toStore ? store : cust;
  const me = d.gps.pos;

  // Rute dari posisi driver ke tujuan berikutnya; dihitung ulang bila driver bergeser >120 m, tujuan berganti, atau 40 detik berlalu.
  const last = useRef<{ at: number; pos: LatLng; key: string } | null>(null);
  const tKey = `${o?.id}-${toStore}`;
  useEffect(() => {
    if (!me || !target) return;
    const l = last.current;
    if (l && l.key === tKey && distanceKm(l.pos, me) < 0.12 && Date.now() - l.at < 40000) return;
    last.current = { at: Date.now(), pos: me, key: tKey };
    const ac = new AbortController();
    fetchRoute([me, target], ac.signal).then(setRoute).catch(() => {});
    return () => ac.abort();
  }, [me, target, tKey]);
  useEffect(() => { setRoute(null); last.current = null; }, [tKey]);

  const markers = useMemo<MapMarker[]>(() => {
    const m: MapMarker[] = [];
    if (store) m.push({ id: "store", pos: store, kind: "store", label: o?.stores?.name });
    if (cust) m.push({ id: "cust", pos: cust, kind: "customer", label: o?.recipient_name ?? "Pelanggan" });
    if (me) m.push({ id: "me", pos: me, kind: "driver", label: "Anda", stale: d.gps.state !== "active" });
    return m;
  }, [store, cust, me, d.gps.state, o?.stores?.name, o?.recipient_name]);

  if (o === undefined) return <p className="flex items-center gap-2 text-brand-deep/70"><Loader2 className="animate-spin" size={18} />Memuat...</p>;
  if (o === null) return (
    <div className="rounded-2xl bg-white p-10 text-center ring-1 ring-brand/10">
      <p className="font-bold">Tidak ada pengantaran aktif.</p>
      <Link href="/driver" className="mt-4 inline-block rounded-full bg-brand px-6 py-2.5 font-semibold text-white">Lihat pesanan masuk</Link>
    </div>
  );

  const pay = [...o.payments].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const collect = pay?.method === "cod" && pay.status === "pending";
  const canRelease = o.status === "driver_assigned" || o.status === "driver_picking_up";
  const canFinish = o.status === "on_the_way" || o.status === "arriving_soon";

  const advance = async (status: "driver_picking_up" | "on_the_way" | "arriving_soon") => {
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.rpc("driver_advance", { p_order: o.id, p_status: status });
    setBusy(false);
    if (error) return toast("err", friendlyError(error.message));
    await d.reloadActive();
  };

  const deliver = async () => {
    if (!supabase) return;
    setCodeErr(null);
    if (!/^\d{4}$/.test(code)) return setCodeErr("Kode terdiri dari 4 angka.");
    if (collect && !cashOk) return setCodeErr("Konfirmasi dulu bahwa tunai sudah diterima.");
    setBusy(true);
    const v = await supabase.rpc("driver_verify_code", { p_order: o.id, p_code: code });
    if (v.error) { setBusy(false); return setCodeErr(friendlyError(v.error.message)); }
    if (v.data !== true) { setBusy(false); return setCodeErr("Kode salah. Minta pelanggan menunjukkan kode di halaman pesanannya (maks. 5 percobaan)."); }
    const { error } = await supabase.rpc("driver_advance", { p_order: o.id, p_status: "delivered" });
    setBusy(false);
    if (error) return setCodeErr(friendlyError(error.message));
    setDeliverOpen(false); setCode(""); setCashOk(false);
    toast("ok", `Pengantaran selesai. Pendapatan ${rupiah(o.shipping_fee)}.`);
    await d.reloadActive();
    router.push("/driver");
  };

  const release = async () => {
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.rpc("driver_release_order", { p_order: o.id, p_reason: why.trim() || null });
    setBusy(false); setReleaseOpen(false);
    if (error) return toast("err", friendlyError(error.message));
    toast("ok", "Pesanan dilepas. Sistem mencarikan driver lain.");
    await d.reloadActive();
    router.push("/driver");
  };

  const tName = toStore ? o.stores?.name ?? "Toko" : o.recipient_name ?? "Pelanggan";
  const tAddr = toStore ? o.stores?.address : o.delivery_address;
  const straight = me && target ? distanceKm(me, target) : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold">Pesanan #{o.id.slice(0, 8)}</h1>
        <StatusBadge status={o.status} />
      </div>

      <MapView className="h-64 sm:h-80" markers={markers} route={route?.coords ?? null} fitKey={tKey} ariaLabel="Peta rute pengantaran" />

      <section className="rounded-2xl bg-white p-4 ring-1 ring-brand/10" aria-label="Tujuan berikutnya">
        <p className="text-xs font-semibold text-brand-deep/60">{toStore ? "Tujuan: ambil barang di toko" : "Tujuan: antar ke pelanggan"}</p>
        <p className="mt-1 flex items-center gap-2 text-lg font-bold">{toStore ? <Store size={18} className="text-brand" /> : null}{tName}</p>
        <p className="text-sm text-brand-deep/75">{tAddr}</p>
        {!toStore && o.note && <p className="mt-2 rounded-xl bg-cream p-3 text-sm">Catatan pelanggan: {o.note}</p>}
        <p className="mt-3 text-sm font-semibold">
          {!me ? "Menunggu lokasi Anda..." : route ? <>{fmtKm(route.distanceKm)} - sekitar {fmtMin(route.durationMin)} (tiba {clockTime(route.durationMin)}){route.source === "estimate" && <span className="font-normal text-brand-deep/60"> - estimasi garis lurus, rute jalan belum tersedia</span>}</> : straight !== null ? `Jarak garis lurus ${fmtKm(straight)}` : "Menghitung rute..."}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {target && <a href={navUrl(target, d.profile.vehicle_type)} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand-dark font-bold text-white"><Navigation size={16} />Buka navigasi</a>}
          {!toStore && o.recipient_phone && <a href={`tel:${o.recipient_phone}`} className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-brand/30 font-bold"><Phone size={16} />Telepon</a>}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 ring-1 ring-brand/10">
        <h2 className="font-bold">Barang yang diambil</h2>
        <ul className="mt-2 divide-y divide-brand/10 text-sm">
          {o.order_items.map((i) => <li key={i.id} className="py-2"><b>{i.quantity} {i.unit}</b> {i.product_name}{i.note && <span className="block text-xs italic text-brand-deep/60">Catatan: {i.note}</span>}</li>)}
        </ul>
        {collect
          ? <p className="mt-3 flex items-center gap-2 rounded-xl bg-promo/15 p-3 text-sm font-bold text-promo-dark"><Banknote size={18} />COD: tagih tunai {rupiah(o.total)} ke pelanggan</p>
          : <p className="mt-3 rounded-xl bg-brand-soft p-3 text-sm">Sudah dibayar online. Jangan menagih uang ke pelanggan.</p>}
        <p className="mt-2 text-sm">Pendapatan Anda: <b>{rupiah(o.shipping_fee)}</b></p>
      </section>

      <div className="space-y-2">
        {o.status === "driver_assigned" && <button onClick={() => advance("driver_picking_up")} disabled={busy} className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-brand text-lg font-bold text-white hover:bg-brand-dark disabled:opacity-60">{busy && <Loader2 className="animate-spin" size={18} />}Saya sudah di toko</button>}
        {o.status === "driver_picking_up" && <button onClick={() => advance("on_the_way")} disabled={busy} className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-brand text-lg font-bold text-white hover:bg-brand-dark disabled:opacity-60">{busy && <Loader2 className="animate-spin" size={18} />}Pesanan sudah saya ambil</button>}
        {o.status === "on_the_way" && <button onClick={() => advance("arriving_soon")} disabled={busy} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-brand/40 font-bold disabled:opacity-60">Tandai hampir tiba</button>}
        {canFinish && <button onClick={() => setDeliverOpen(true)} disabled={busy} className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-promo text-lg font-bold text-white hover:bg-promo-dark disabled:opacity-60"><Check size={20} />Selesaikan pengantaran</button>}
        <button onClick={() => setChat((v) => !v)} className="relative flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-brand/30 font-semibold"><MessageCircle size={18} />{chat ? "Tutup chat" : "Chat pelanggan"}{!chat && unread > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-promo px-1 text-[11px] font-bold text-white">{unread}</span>}</button>
        {canRelease && <button onClick={() => setReleaseOpen(true)} className="w-full py-2 text-sm font-semibold text-red-700 underline">Lepas pesanan ini</button>}
      </div>

      {chat && <ChatPanel orderId={o.id} channel="driver" meId={d.userId} peerName={o.recipient_name ?? "Pelanggan"} quickReplies={QUICK} className="h-96" />}
      <p className="text-center text-xs text-brand-deep/55">Status saat ini: {STATUS_LABEL[o.status]}. Posisi GPS Anda dikirim ke pelanggan selama pengantaran.</p>

      <ConfirmModal open={deliverOpen} title="Serahkan pesanan" confirmLabel="Selesaikan" busy={busy} onConfirm={deliver} onClose={() => { setDeliverOpen(false); setCodeErr(null); }}>
        <label className="block font-semibold">Kode serah-terima dari pelanggan
          <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" autoComplete="off" placeholder="4 angka"
            className="mt-1 w-full rounded-xl border border-brand/25 px-3 py-3 text-center font-display text-2xl font-bold tracking-[0.5em] outline-none focus:border-brand" />
        </label>
        {collect && <label className="mt-3 flex items-start gap-2 font-semibold"><input type="checkbox" checked={cashOk} onChange={(e) => setCashOk(e.target.checked)} className="mt-1 accent-[#22A06B]" />Saya sudah menerima tunai {rupiah(o.total)} dari pelanggan.</label>}
        {codeErr && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-red-700">{codeErr}</p>}
      </ConfirmModal>

      <ConfirmModal open={releaseOpen} title="Lepas pesanan?" confirmLabel="Ya, lepas" danger busy={busy} onConfirm={release} onClose={() => setReleaseOpen(false)}>
        <p>Pesanan dikembalikan ke daftar untuk driver lain. Chat dengan pelanggan dihapus.</p>
        <label className="mt-3 block font-semibold">Alasan (opsional)<input value={why} onChange={(e) => setWhy(e.target.value)} maxLength={120} placeholder="mis. ban bocor" className="mt-1 w-full rounded-xl border border-brand/20 px-3 py-2 text-sm font-normal" /></label>
      </ConfirmModal>
    </div>
  );
}
