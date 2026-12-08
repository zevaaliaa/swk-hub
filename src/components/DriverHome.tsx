"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, Bike, Check, Loader2, MapPin, PackageOpen, Power, Route as RouteIcon, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useDriver } from "@/lib/driver";
import { useToast } from "@/lib/toast";
import { rupiah } from "@/lib/format";
import { friendlyError } from "@/lib/orders";
import { fmtKm } from "@/lib/maps";
import { MapView, type MapMarker } from "./MapView";
import { StatusBadge } from "./StatusBadge";

type Avail = {
  order_id: string; store_name: string; store_address: string | null; store_lat: number; store_lng: number;
  trip_km: number; pickup_km: number; earning: number; total: number; items: number; method: string | null; created_at: string;
};

export function DriverHome() {
  const d = useDriver();
  const toast = useToast();
  const router = useRouter();
  const [list, setList] = useState<Avail[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [today, setToday] = useState<{ deliveries: number; earning: number } | null>(null);

  const load = useCallback(async () => {
    if (!supabase || !d.online) return;
    const { data, error } = await supabase.rpc("driver_available_orders");
    if (error) { setErr(friendlyError(error.message)); setList([]); return; }
    setErr(null); setList((data ?? []) as Avail[]);
  }, [d.online]);

  // Driver tidak boleh melihat pesanan mentah (privasi pelanggan), jadi daftar diambil berkala lewat fungsi server.
  const hasGps = d.gps.state === "active" && d.lastPingOkAt !== null;
  useEffect(() => {
    if (!d.online || d.active || !hasGps) { setList(null); return; }
    load();
    const t = setInterval(load, 6000);
    return () => clearInterval(t);
  }, [d.online, d.active, hasGps, load]);

  useEffect(() => {
    if (!supabase) return;
    supabase.rpc("driver_stats", { p_days: 1 }).then(({ data }) => {
      const r = (data as { deliveries: number; earning: number }[] | null)?.[0];
      setToday(r ? { deliveries: Number(r.deliveries), earning: Number(r.earning) } : { deliveries: 0, earning: 0 });
    });
  }, [d.active]);

  const accept = async (o: Avail) => {
    if (!supabase) return;
    setBusyId(o.order_id);
    const { error } = await supabase.rpc("driver_accept_order", { p_order: o.order_id });
    setBusyId(null);
    if (error) { toast("err", friendlyError(error.message)); load(); return; }
    toast("ok", "Pesanan diterima. Menuju toko.");
    await d.reloadActive();
    router.push("/driver/active");
  };
  const decline = async (o: Avail) => {
    if (!supabase) return;
    setList((v) => (v ?? []).filter((x) => x.order_id !== o.order_id));
    await supabase.rpc("driver_decline_order", { p_order: o.order_id });
  };

  const markers = useMemo<MapMarker[]>(() => {
    const m: MapMarker[] = (list ?? []).map((o, i) => ({ id: `s${i}`, pos: { lat: o.store_lat, lng: o.store_lng }, kind: "store", label: o.store_name }));
    if (d.gps.pos) m.push({ id: "me", pos: d.gps.pos, kind: "driver", label: "Anda" });
    return m;
  }, [list, d.gps.pos]);

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-brand-dark p-4 text-cream">
          <p className="text-xs text-cream/70">Pendapatan hari ini</p>
          <p className="mt-1 font-display text-2xl font-extrabold">{today ? rupiah(today.earning) : "-"}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 ring-1 ring-brand/10">
          <p className="text-xs text-brand-deep/60">Pengantaran selesai hari ini</p>
          <p className="mt-1 font-display text-2xl font-extrabold">{today ? today.deliveries : "-"}</p>
        </div>
      </section>

      {d.active ? (
        <Link href="/driver/active" className="block rounded-2xl border-2 border-promo bg-white p-5">
          <div className="flex items-center justify-between gap-2"><p className="font-bold">Pengantaran sedang berjalan</p><StatusBadge status={d.active.status} /></div>
          <p className="mt-1 text-sm text-brand-deep/70">{d.active.stores?.name} ke {d.active.recipient_name}. Ketuk untuk melanjutkan.</p>
        </Link>
      ) : !d.online ? (
        <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-brand/10">
          <Power size={40} className="mx-auto text-brand-deep/40" />
          <p className="mt-3 font-bold">Anda sedang offline</p>
          <p className="mt-1 text-sm text-brand-deep/70">Tekan tombol Online di atas. Browser akan meminta izin lokasi; posisi Anda hanya dikirim saat online.</p>
        </div>
      ) : !hasGps ? (
        <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-brand/10">
          <Loader2 size={32} className="mx-auto animate-spin text-brand" />
          <p className="mt-3 font-bold">Menunggu sinyal GPS</p>
          <p className="mt-1 text-sm text-brand-deep/70">{d.gps.error ?? d.pingError ?? "Pesanan sekitar muncul setelah lokasi Anda terkirim ke server."}</p>
        </div>
      ) : (
        <>
          <MapView className="h-56" markers={markers} fitKey={`n${list?.length ?? 0}`} ariaLabel="Peta toko dengan pesanan di sekitar Anda" />
          <section aria-label="Pesanan masuk" className="space-y-3">
            <h2 className="font-display text-xl font-bold">Pesanan masuk {list && list.length > 0 && `(${list.length})`}</h2>
            {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
            {list === null ? <p className="flex items-center gap-2 text-sm text-brand-deep/70"><Loader2 size={16} className="animate-spin" />Mencari pesanan...</p>
              : list.length === 0 ? (
                <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-brand/10"><PackageOpen size={36} className="mx-auto text-brand-deep/40" /><p className="mt-2 font-semibold">Belum ada pesanan dalam radius 10 km.</p><p className="text-sm text-brand-deep/60">Daftar diperbarui otomatis tiap beberapa detik.</p></div>
              ) : list.map((o) => (
                <article key={o.order_id} className="rounded-2xl bg-white p-4 ring-1 ring-brand/10">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-bold">{o.store_name}</p>
                      <p className="flex items-start gap-1 text-sm text-brand-deep/70"><MapPin size={14} className="mt-0.5 shrink-0" /><span className="line-clamp-2">{o.store_address ?? "Alamat toko"}</span></p>
                    </div>
                    <p className="shrink-0 text-right font-display text-xl font-extrabold text-brand-dark">{rupiah(o.earning)}</p>
                  </div>
                  <ul className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                    <li className="flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1"><Bike size={13} />Ke toko {fmtKm(o.pickup_km)}</li>
                    <li className="flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1"><RouteIcon size={13} />Antar {fmtKm(o.trip_km)}</li>
                    <li className="rounded-full bg-cream px-3 py-1">{o.items} barang</li>
                    {o.method === "cod" ? <li className="flex items-center gap-1 rounded-full bg-promo/20 px-3 py-1 text-promo-dark"><Banknote size={13} />Tagih tunai {rupiah(o.total)}</li> : <li className="rounded-full bg-cream px-3 py-1">Sudah dibayar online</li>}
                  </ul>
                  <p className="mt-2 text-xs text-brand-deep/55">Alamat lengkap pelanggan terbuka setelah Anda menerima pesanan.</p>
                  <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
                    <button onClick={() => accept(o)} disabled={busyId === o.order_id} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand font-bold text-white hover:bg-brand-dark disabled:opacity-60">{busyId === o.order_id ? <Loader2 size={16} className="animate-spin" /> : <Check size={18} />}Terima pesanan</button>
                    <button onClick={() => decline(o)} disabled={busyId === o.order_id} aria-label="Tolak pesanan" className="grid min-h-12 w-12 place-items-center rounded-full border border-red-300 text-red-700 hover:bg-red-50"><X size={18} /></button>
                  </div>
                </article>
              ))}
          </section>
        </>
      )}
    </div>
  );
}
