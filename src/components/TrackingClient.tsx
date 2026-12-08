"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, Circle, KeyRound, Loader2, MessageCircle, Phone, Radio, SearchCheck, WifiOff } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { rupiah } from "@/lib/format";
import { DRIVER_ACTIVE, FLOW, STATUS_LABEL, dateTime, type OrderStatus } from "@/lib/orders";
import { ago, clockTime, distanceKm, fetchRoute, fmtKm, fmtMin, type LatLng, type Route } from "@/lib/maps";
import { MapView, type MapMarker } from "./MapView";
import { ChatPanel, useUnread, type Channel } from "./ChatPanel";
import { StatusBadge } from "./StatusBadge";
import { DemoSimulator } from "./DemoSimulator";

type Order = {
  id: string; customer_id: string; status: OrderStatus; total: number; delivery_address: string | null; delivery_lat: number | null; delivery_lng: number | null;
  recipient_name: string | null; driver_id: string | null;
  stores: { name: string; address: string | null; lat: number | null; lng: number | null } | null;
  delivery_tracking: { id: string; status: OrderStatus; note: string | null; created_at: string }[];
};
type Info = { driver_id: string; name: string; phone: string | null; vehicle: string; plate: string | null };
type Loc = { lat: number; lng: number; accuracy_m: number | null; recorded_at: string };
const SELECT = "id,customer_id,status,total,delivery_address,delivery_lat,delivery_lng,recipient_name,driver_id,stores(name,address,lat,lng),delivery_tracking(id,status,note,created_at)";
const FRESH_MS = 30000;

export function TrackingClient({ id }: { id: string }) {
  const { user, loading: authLoading } = useAuth();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [info, setInfo] = useState<Info | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [loc, setLoc] = useState<Loc | null>(null);
  const [live, setLive] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [route, setRoute] = useState<Route | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [channel, setChannel] = useState<Channel>("driver");

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    const { data } = await supabase.from("orders").select(SELECT).eq("id", id).maybeSingle<Order>();
    if (!data || data.customer_id !== user.id) { setOrder(null); return; }
    setOrder(data);
    if (data.driver_id) {
      const r = await supabase.rpc("order_driver_info", { p_order: id });
      setInfo((r.data as Info | null) ?? null);
    } else setInfo(null);
    if (DRIVER_ACTIVE.includes(data.status)) {
      const c = await supabase.from("delivery_codes").select("code").eq("order_id", id).maybeSingle<{ code: string }>();
      setCode(c.data?.code ?? null);
    } else setCode(null);
  }, [id, user]);
  useEffect(() => { load(); }, [load]);

  // Perubahan status & riwayat langsung dari server (Supabase Realtime).
  useEffect(() => {
    if (!supabase || !user) return;
    const ch = supabase.channel(`track-${id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${id}` }, () => load())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "delivery_tracking", filter: `order_id=eq.${id}` }, () => load())
      .subscribe((s) => setLive(s === "SUBSCRIBED"));
    return () => { supabase?.removeChannel(ch); };
  }, [id, user, load]);

  const driverId = order?.driver_id ?? null;
  const active = !!order && DRIVER_ACTIVE.includes(order.status);

  // Posisi driver: realtime + polling cadangan 15 dtk. Hanya data GPS asli dari server, tidak pernah diisi/diperkirakan.
  const fetchLoc = useCallback(async () => {
    if (!supabase || !driverId) return;
    const { data } = await supabase.from("drivers_locations").select("lat,lng,accuracy_m,recorded_at").eq("driver_id", driverId).maybeSingle<Loc>();
    setLoc(data ?? null);
  }, [driverId]);
  useEffect(() => {
    if (!active || !driverId || !supabase) { setLoc(null); return; }
    fetchLoc();
    const ch = supabase.channel(`loc-${driverId}-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "drivers_locations", filter: `driver_id=eq.${driverId}` }, (p) => {
        const n = p.new as Partial<Loc> & { lat?: number };
        if (typeof n?.lat === "number" && typeof n.lng === "number" && n.recorded_at) setLoc({ lat: n.lat, lng: n.lng, accuracy_m: n.accuracy_m ?? null, recorded_at: n.recorded_at });
      }).subscribe();
    const poll = setInterval(fetchLoc, 15000);
    return () => { clearInterval(poll); supabase?.removeChannel(ch); };
  }, [active, driverId, id, fetchLoc]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 5000); return () => clearInterval(t); }, []);
  // Dipakai panel simulasi: muat ulang status dan posisi driver tanpa menunggu Realtime.
  const refreshAll = useCallback(async () => { await load(); await fetchLoc(); setNow(Date.now()); }, [load, fetchLoc]);

  const store: LatLng | null = order?.stores?.lat != null && order.stores.lng != null ? { lat: order.stores.lat, lng: order.stores.lng } : null;
  const cust: LatLng | null = order?.delivery_lat != null && order.delivery_lng != null ? { lat: order.delivery_lat, lng: order.delivery_lng } : null;
  const drv: LatLng | null = loc ? { lat: loc.lat, lng: loc.lng } : null;
  const age = loc ? now - new Date(loc.recorded_at).getTime() : null;
  const fresh = age !== null && age < FRESH_MS;
  const toStore = order?.status === "driver_assigned" || order?.status === "driver_picking_up";

  // Rute: driver -> (toko ->) pelanggan. Dihitung ulang bila driver bergeser >100 m atau 30 detik, dan hanya saat lokasi segar.
  const lastR = useRef<{ at: number; pos: LatLng | null; key: string } | null>(null);
  const rKey = `${order?.status}`;
  useEffect(() => {
    if (!order || !cust || order.status === "delivered" || order.status === "cancelled" || order.status === "rejected") { setRoute(null); return; }
    let pts: LatLng[] | null = null;
    if (active) {
      if (!drv || !fresh) return;
      pts = toStore && store ? [drv, store, cust] : [drv, cust];
    } else if (store) pts = [store, cust];
    if (!pts) return;
    const l = lastR.current;
    if (l && l.key === rKey && (!drv || (l.pos && distanceKm(l.pos, drv) < 0.1)) && Date.now() - l.at < 30000) return;
    lastR.current = { at: Date.now(), pos: drv, key: rKey };
    const ac = new AbortController();
    fetchRoute(pts, ac.signal).then(setRoute).catch(() => {});
    return () => ac.abort();
  }, [order, active, cust?.lat, cust?.lng, store?.lat, store?.lng, drv?.lat, drv?.lng, fresh, toStore, rKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const markers = useMemo<MapMarker[]>(() => {
    const m: MapMarker[] = [];
    if (store) m.push({ id: "store", pos: store, kind: "store", label: order?.stores?.name });
    if (cust) m.push({ id: "cust", pos: cust, kind: "customer", label: "Alamat Anda" });
    if (drv) m.push({ id: "drv", pos: drv, kind: "driver", label: info?.name ? `Driver: ${info.name}` : "Driver", stale: !fresh });
    return m;
  }, [store, cust, drv, fresh, info?.name, order?.stores?.name]);

  const unreadDriver = useUnread(id, "driver", user?.id, !!driverId);
  const unreadSeller = useUnread(id, "seller", user?.id, !!order);

  if (authLoading || (user && order === undefined)) return <p className="flex items-center gap-2 text-brand-deep/70"><Loader2 className="animate-spin" size={18} />Memuat pesanan...</p>;
  if (!user) return <div className="rounded-2xl bg-cream/60 p-10 text-center"><p className="font-semibold">Login untuk melacak pesanan.</p><Link href={`/login?next=/orders/${id}/track`} className="mt-4 inline-block rounded-full bg-brand px-6 py-2.5 font-semibold text-white">Login</Link></div>;
  if (!order) return <div className="rounded-2xl bg-cream/60 p-10 text-center"><p className="font-semibold">Pesanan tidak ditemukan.</p><Link href="/orders" className="mt-4 inline-block text-sm font-semibold underline">Kembali ke pesanan saya</Link></div>;

  const ended = order.status === "cancelled" || order.status === "rejected";
  const reached = new Map(order.delivery_tracking.map((t) => [t.status, t.created_at] as const));
  const eta = route && active && fresh ? route.durationMin : null;
  const chatClosed = ended ? "Pesanan ini sudah dibatalkan, chat ditutup." : null;
  const driverChatOff = channel === "driver" && !driverId;

  return (
    <div className="space-y-4">
      <Link href={`/orders/${id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-dark"><ArrowLeft size={16} />Detail pesanan</Link>
      <div className="grid gap-4 lg:grid-cols-[1fr_24rem]">
        <div className="relative">
          <MapView className="h-[55vh] lg:h-[calc(100vh-11rem)] lg:min-h-[28rem]" markers={markers} route={route?.coords ?? null} fitKey={`${order.status}-${drv ? "d" : "n"}`} ariaLabel="Peta pelacakan pesanan" />
          <div className="pointer-events-none absolute left-3 top-3 z-10 max-w-[70%] rounded-2xl bg-white/95 p-4 shadow-lg ring-1 ring-brand/10 backdrop-blur">
            {order.status === "delivered" ? <p className="font-display text-xl font-extrabold text-brand-dark">Pesanan tiba</p>
              : ended ? <p className="font-display text-xl font-extrabold text-red-700">{STATUS_LABEL[order.status]}</p>
              : eta !== null ? (
                <>
                  <p className="text-xs font-semibold text-brand-deep/60">Estimasi tiba</p>
                  <p className="font-display text-3xl font-extrabold leading-none text-brand-dark">{fmtMin(eta)}</p>
                  <p className="mt-1 text-xs text-brand-deep/70">sekitar {clockTime(eta)} - {route ? fmtKm(route.distanceKm) : ""}{route?.source === "estimate" ? " (garis lurus)" : ""}</p>
                </>
              ) : (
                <p className="text-sm font-semibold text-brand-dark">{order.status === "finding_driver" ? "Mencari driver terdekat..." : active ? "Menunggu lokasi driver..." : "Menunggu toko memproses"}</p>
              )}
          </div>
        </div>

        <aside className="space-y-4">
          {!ended && order.status !== "delivered" && <DemoSimulator orderId={id} onStep={refreshAll} />}
          {order.status === "delivered" && (
            <section className="rounded-2xl bg-brand-soft p-5 ring-1 ring-brand/20" aria-label="Pesanan selesai">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={26} className="mt-0.5 shrink-0 text-brand" />
                <div><p className="font-display text-xl font-extrabold text-brand-dark">Pesanan selesai</p><p className="mt-1 text-sm text-brand-deep/75">Pesanan sudah diterima. Terima kasih sudah belanja di SWK-hub.</p></div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Link href={`/orders/${id}`} className="flex min-h-11 items-center justify-center rounded-full border border-brand/30 bg-white text-sm font-bold text-brand-dark">Lihat rincian</Link>
                <Link href="/products" className="flex min-h-11 items-center justify-center rounded-full bg-brand-deep text-sm font-bold text-white">Belanja lagi</Link>
              </div>
            </section>
          )}
          <section className="rounded-2xl bg-white p-4 ring-1 ring-brand/10">
            <div className="flex items-center justify-between gap-2"><h1 className="font-display text-xl font-bold">Pesanan #{order.id.slice(0, 8)}</h1><StatusBadge status={order.status} /></div>
            <p className="mt-1 text-sm text-brand-deep/70">{order.stores?.name} - {rupiah(order.total)}</p>
            <p className={`mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${live ? "bg-brand-soft text-brand-dark" : "bg-cream text-brand-deep/70"}`}>
              {live ? <Radio size={14} /> : <WifiOff size={14} />}{live ? "Terhubung langsung ke server" : "Menghubungkan... data tetap diperbarui berkala"}
            </p>
            {order.status === "finding_driver" && <p className="mt-3 flex items-start gap-2 rounded-xl bg-cream p-3 text-sm"><SearchCheck size={16} className="mt-0.5 shrink-0 text-promo" />Pesanan sudah siap dan sedang dicarikan driver. Halaman ini otomatis berubah saat driver menerima.</p>}
            {active && !loc && <p className="mt-3 rounded-xl bg-cream p-3 text-sm">Driver sudah menerima pesanan, tetapi lokasinya belum masuk. Pelacakan tampil begitu GPS driver aktif.</p>}
            {active && loc && !fresh && <p role="status" className="mt-3 rounded-xl bg-promo/15 p-3 text-sm"><b>Pelacakan sedang tidak tersedia.</b> Menampilkan lokasi terakhir driver ({ago(age ?? 0)}). Marker abu-abu tidak bergerak sampai sinyal GPS driver kembali.</p>}
          </section>

          {code && (
            <section className="rounded-2xl border-2 border-promo bg-white p-4" aria-label="Kode serah-terima">
              <p className="flex items-center gap-2 text-sm font-bold"><KeyRound size={16} className="text-promo" />Kode serah-terima</p>
              <p className="mt-1 font-display text-4xl font-extrabold tracking-[0.35em] text-brand-dark" aria-label={`Kode ${code.split("").join(" ")}`}>{code}</p>
              <p className="mt-1 text-xs text-brand-deep/70">Berikan kode ini ke driver hanya saat pesanan sudah Anda terima. Jangan kirim lewat chat.</p>
            </section>
          )}

          {info && (
            <section className="rounded-2xl bg-white p-4 ring-1 ring-brand/10" aria-label="Driver">
              <p className="text-xs font-semibold text-brand-deep/60">Driver Anda</p>
              <p className="text-lg font-bold">{info.name}</p>
              <p className="text-sm text-brand-deep/70">{info.vehicle}{info.plate ? ` - ${info.plate}` : ""}</p>
              {active && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {info.phone ? <a href={`tel:${info.phone}`} className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-brand/30 text-sm font-bold"><Phone size={16} />Telepon</a> : <span className="grid min-h-11 place-items-center rounded-full bg-cream text-xs text-brand-deep/60">Nomor tidak tersedia</span>}
                  <button onClick={() => { setChannel("driver"); setChatOpen(true); }} className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand text-sm font-bold text-white"><MessageCircle size={16} />Chat{unreadDriver > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-promo px-1 text-[11px]">{unreadDriver}</span>}</button>
                </div>
              )}
              {drv && route && active && <p className="mt-3 text-sm">Jarak driver ke {toStore ? "toko" : "Anda"}: <b>{fmtKm(distanceKm(drv, toStore && store ? store : cust ?? drv))}</b></p>}
            </section>
          )}

          {!ended && (
            <section className="rounded-2xl bg-white p-4 ring-1 ring-brand/10" aria-label="Status pengiriman">
              <ol className="space-y-2">
                {FLOW.map((s) => {
                  const at = reached.get(s);
                  return (
                    <li key={s} className={`flex items-center gap-2 text-sm ${at ? "font-semibold text-brand-dark" : "text-brand-deep/40"}`} aria-current={order.status === s ? "step" : undefined}>
                      {at ? <CheckCircle2 size={18} className="shrink-0 text-brand" /> : <Circle size={18} className="shrink-0" />}
                      <span className="flex-1">{STATUS_LABEL[s]}</span>
                      {at && <time className="text-xs font-normal text-brand-deep/60" dateTime={at}>{dateTime(at).split(",").pop()?.trim()}</time>}
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          <button onClick={() => { setChannel(info ? channel : "seller"); setChatOpen((v) => !v); }} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-brand/30 text-sm font-semibold">
            <MessageCircle size={16} />{chatOpen ? "Tutup chat" : "Buka chat"}{!chatOpen && unreadDriver + unreadSeller > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-promo px-1 text-[11px] font-bold text-white">{unreadDriver + unreadSeller}</span>}
          </button>
          {chatOpen && (
            <div className="space-y-2">
              <div role="tablist" className="flex gap-2">
                {([["driver", "Driver", unreadDriver], ["seller", "Toko", unreadSeller]] as const).map(([k, label, n]) => (
                  <button key={k} role="tab" aria-selected={channel === k} onClick={() => setChannel(k)} className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ${channel === k ? "bg-brand text-white" : "bg-cream"}`}>{label}{n > 0 && channel !== k && <span className="rounded-full bg-promo px-1.5 text-[11px] text-white">{n}</span>}</button>
                ))}
              </div>
              {driverChatOff
                ? <p className="rounded-2xl bg-cream p-4 text-sm">Chat driver tersedia setelah driver menerima pesanan. Anda bisa chat dengan toko di tab Toko.</p>
                : <ChatPanel key={channel} orderId={id} channel={channel} meId={user.id} peerName={channel === "driver" ? info?.name ?? "Driver" : order.stores?.name ?? "Toko"} readOnlyReason={chatClosed} className="h-96" quickReplies={channel === "driver" ? ["Titip di satpam ya", "Saya sudah di depan", "Tolong telepon saya"] : ["Apakah stok masih ada?", "Boleh diganti produk serupa?"]} />}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
