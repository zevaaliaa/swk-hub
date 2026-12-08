"use client";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { History, Inbox, Loader2, LocateOff, Navigation, Power } from "lucide-react";
import { supabase } from "./supabase";
import { useAuth } from "./auth";
import { useToast } from "./toast";
import { DRIVER_ACTIVE, friendlyError, type OrderStatus, type PaymentMethod, type PaymentStatus } from "./orders";
import { ago, geoErrorMessage, type LatLng } from "./maps";
import { LogoMark } from "@/components/Logo";

export type DriverProfile = { vehicle_type: string; plate_number: string | null; is_online: boolean; verification: "pending" | "verified" | "rejected" };
export type ActiveOrder = {
  id: string; status: OrderStatus; total: number; shipping_fee: number; note: string | null; customer_id: string;
  recipient_name: string | null; recipient_phone: string | null; delivery_address: string | null;
  delivery_lat: number | null; delivery_lng: number | null;
  stores: { id: string; name: string; address: string | null; market_name: string | null; lat: number | null; lng: number | null } | null;
  order_items: { id: string; product_name: string; quantity: number; unit: string; note: string | null }[];
  payments: { method: PaymentMethod; status: PaymentStatus; created_at: string }[];
};
const ACTIVE_SELECT = "id,status,total,shipping_fee,note,customer_id,recipient_name,recipient_phone,delivery_address,delivery_lat,delivery_lng,stores(id,name,address,market_name,lat,lng),order_items(id,product_name,quantity,unit,note),payments(method,status,created_at)";

type GpsState = "idle" | "requesting" | "active" | "denied" | "error";
type Gps = { state: GpsState; pos: LatLng | null; accuracy: number | null; fixAt: number | null; error: string | null };
type Ctx = {
  profile: DriverProfile; online: boolean; gps: Gps; lastPingOkAt: number | null; pingError: string | null;
  active: ActiveOrder | null | undefined; reloadActive: () => Promise<void>;
  setOnline: (v: boolean) => Promise<string | null>; userId: string;
};
const DriverCtx = createContext<Ctx | null>(null);
export const useDriver = () => { const c = useContext(DriverCtx); if (!c) throw new Error("DriverGate hilang"); return c; };

const nav = [
  { href: "/driver", label: "Pesanan", icon: Inbox },
  { href: "/driver/active", label: "Pengantaran", icon: Navigation },
  { href: "/driver/history", label: "Riwayat", icon: History }
];

function Shell({ children }: { children: React.ReactNode }) {
  const d = useDriver();
  const path = usePathname();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 5000); return () => clearInterval(t); }, []);

  const toggle = async () => {
    setBusy(true);
    const err = await d.setOnline(!d.online);
    setBusy(false);
    if (err) toast("err", err);
    else toast("ok", d.online ? "Anda offline." : "Anda online. Pesanan terdekat akan muncul.");
  };

  const silentMs = d.lastPingOkAt ? Date.now() - d.lastPingOkAt : null;
  const trackingBroken = d.online && (d.gps.state === "denied" || d.gps.state === "error" || (silentMs !== null && silentMs > 45000));

  return (
    <div className="min-h-screen bg-cream/40 pb-24 md:pb-8">
      <header className="sticky top-0 z-40 border-b border-brand/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <Link href="/" aria-label="Kembali ke SWK-hub" className="flex items-center gap-2"><LogoMark size={34} /><span className="font-display text-lg font-extrabold text-brand-dark">Driver</span></Link>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm text-brand-deep/70 sm:block">{d.profile.vehicle_type}{d.profile.plate_number ? ` - ${d.profile.plate_number}` : ""}</span>
            <button role="switch" aria-checked={d.online} onClick={toggle} disabled={busy}
              className={`flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold text-white disabled:opacity-70 ${d.online ? "bg-brand" : "bg-brand-deep/70"}`}>
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Power size={16} />}{d.online ? "Online" : "Offline"}
            </button>
          </div>
        </div>
        <nav aria-label="Menu driver" className="mx-auto hidden max-w-3xl gap-1 px-4 pb-2 md:flex">
          {nav.map((n) => {
            const on = n.href === "/driver" ? path === "/driver" : path.startsWith(n.href);
            return <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${on ? "bg-brand text-white" : "hover:bg-cream"}`}><n.icon size={16} />{n.label}</Link>;
          })}
        </nav>
      </header>

      {trackingBroken && (
        <div role="alert" className="mx-auto mt-4 flex max-w-3xl items-start gap-2 px-4">
          <p className="flex w-full items-start gap-2 rounded-2xl border border-promo/50 bg-white p-4 text-sm">
            <LocateOff size={18} className="mt-0.5 shrink-0 text-promo" />
            <span>
              <b>Lokasi Anda tidak terkirim.</b>{" "}
              {d.gps.state === "denied" || d.gps.state === "error" ? d.gps.error : `Terakhir terkirim ${ago(silentMs ?? 0)}. Pelanggan hanya melihat lokasi terakhir. Biarkan layar menyala dan halaman ini tetap terbuka; browser menghentikan GPS saat layar mati atau aplikasi di latar belakang.`}
            </span>
          </p>
        </div>
      )}

      <main className="mx-auto max-w-3xl px-4 py-5">{children}</main>

      <nav aria-label="Menu driver" className="fixed inset-x-0 bottom-0 z-40 border-t border-brand/10 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="mx-auto grid max-w-3xl grid-cols-3">
          {nav.map((n) => {
            const on = n.href === "/driver" ? path === "/driver" : path.startsWith(n.href);
            return (
              <li key={n.href}>
                <Link href={n.href} aria-current={on ? "page" : undefined} className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${on ? "text-brand" : "text-brand-deep/60"}`}>
                  <n.icon size={20} />{n.label}
                  {n.href === "/driver/active" && d.active && <span className="absolute right-[30%] top-2 h-2.5 w-2.5 rounded-full bg-promo" aria-label="Ada pengantaran aktif" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

export function DriverGate({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading, signOut } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState<ActiveOrder | null | undefined>(undefined);
  const [gps, setGps] = useState<Gps>({ state: "idle", pos: null, accuracy: null, fixAt: null, error: null });
  const [lastPingOkAt, setLastPingOkAt] = useState<number | null>(null);
  const [pingError, setPingError] = useState<string | null>(null);

  const fix = useRef<{ lat: number; lng: number; acc: number; heading: number | null; ts: number } | null>(null);
  const sent = useRef<{ ts: number; at: number } | null>(null);
  const pinging = useRef(false);

  const reloadProfile = useCallback(async () => {
    if (!supabase || !user) return;
    const { data } = await supabase.from("driver_profiles").select("vehicle_type,plate_number,is_online,verification").eq("user_id", user.id).maybeSingle<DriverProfile>();
    setProfile(data ?? null); setReady(true);
  }, [user]);
  useEffect(() => { reloadProfile(); }, [reloadProfile]);

  const onRegister = path === "/driver/register";
  useEffect(() => {
    if (!authLoading && !user) router.replace(`/login?next=${encodeURIComponent(path)}`);
    else if (ready && !profile && !onRegister) router.replace("/driver/register");
    else if (ready && profile && onRegister) router.replace("/driver");
  }, [authLoading, user, ready, profile, onRegister, path, router]);

  const verified = profile?.verification === "verified";
  const online = !!profile?.is_online && verified;

  // Pesanan aktif driver (diperbarui realtime + setelah setiap aksi).
  const reloadActive = useCallback(async () => {
    if (!supabase || !user || !verified) return;
    const { data } = await supabase.from("orders").select(ACTIVE_SELECT).eq("driver_id", user.id).in("status", DRIVER_ACTIVE)
      .order("updated_at", { ascending: false }).limit(1).maybeSingle<ActiveOrder>();
    setActive(data ?? null);
  }, [user, verified]);
  useEffect(() => { reloadActive(); }, [reloadActive]);
  useEffect(() => {
    if (!supabase || !user || !verified) return;
    const ch = supabase.channel(`driver-orders-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `driver_id=eq.${user.id}` }, () => reloadActive())
      .subscribe();
    return () => { supabase?.removeChannel(ch); };
  }, [user, verified, reloadActive]);

  // ---- Pelacak GPS: hanya berjalan saat online. Tidak ada posisi buatan; semua dari GPS perangkat.
  const sendPing = useCallback(async () => {
    const f = fix.current;
    if (!f || !supabase || pinging.current) return;
    if (Date.now() - f.ts > 30000) { setPingError("Sinyal GPS lemah: tidak ada pembaruan posisi."); return; }
    if (sent.current && sent.current.ts === f.ts && Date.now() - sent.current.at < 10000) return;
    pinging.current = true;
    const { error } = await supabase.rpc("driver_ping", { p_lat: f.lat, p_lng: f.lng, p_accuracy: Number.isFinite(f.acc) ? f.acc : null, p_heading: f.heading != null && Number.isFinite(f.heading) ? f.heading : null });
    pinging.current = false;
    if (error) {
      setPingError(friendlyError(error.message));
      if (error.message.includes("driver_offline")) reloadProfile();
      return;
    }
    sent.current = { ts: f.ts, at: Date.now() };
    setLastPingOkAt(Date.now()); setPingError(null);
  }, [reloadProfile]);

  useEffect(() => {
    if (!online) { setGps({ state: "idle", pos: null, accuracy: null, fixAt: null, error: null }); fix.current = null; return; }
    if (typeof navigator === "undefined" || !navigator.geolocation || !window.isSecureContext) {
      setGps({ state: "error", pos: null, accuracy: null, fixAt: null, error: geoErrorMessage(undefined, window.isSecureContext) });
      return;
    }
    setGps((g) => ({ ...g, state: "requesting", error: null }));
    const id = navigator.geolocation.watchPosition(
      (p) => {
        fix.current = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, heading: p.coords.heading, ts: p.timestamp };
        setGps({ state: "active", pos: { lat: p.coords.latitude, lng: p.coords.longitude }, accuracy: p.coords.accuracy, fixAt: p.timestamp, error: null });
      },
      (err) => setGps((g) => ({ ...g, state: err.code === 1 ? "denied" : "error", error: geoErrorMessage(err.code, true) })),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 }
    );
    const timer = setInterval(sendPing, 4000);
    // Jaga layar tetap menyala selama online (browser menghentikan GPS saat layar mati).
    let lock: WakeLockSentinel | null = null;
    const grab = async () => { try { lock = (await navigator.wakeLock?.request("screen")) ?? null; } catch { lock = null; } };
    grab();
    const onVis = () => { if (document.visibilityState === "visible") { grab(); sendPing(); } };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      navigator.geolocation.clearWatch(id); clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
      lock?.release().catch(() => {});
    };
  }, [online, sendPing]);
  // Kirim ping pertama segera setelah fix pertama masuk.
  useEffect(() => { if (online && gps.state === "active" && !lastPingOkAt) sendPing(); }, [online, gps.state, lastPingOkAt, sendPing]);

  const setOnline = useCallback(async (v: boolean): Promise<string | null> => {
    if (!supabase) return "Database belum terhubung.";
    if (v) {
      const err = await new Promise<string | null>((res) => {
        if (!navigator.geolocation) return res("Perangkat ini tidak mendukung lokasi.");
        navigator.geolocation.getCurrentPosition(() => res(null), (e) => res(geoErrorMessage(e.code, window.isSecureContext)), { enableHighAccuracy: true, timeout: 15000 });
      });
      if (err) return err;
    }
    const { error } = await supabase.rpc("driver_set_online", { p_online: v });
    if (error) return friendlyError(error.message);
    setProfile((p) => (p ? { ...p, is_online: v } : p));
    if (!v) { setLastPingOkAt(null); setPingError(null); }
    return null;
  }, []);

  if (authLoading || !user || !ready || (!profile && !onRegister) || (profile && onRegister)) {
    return <p className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-16 text-brand-deep/70"><Loader2 className="animate-spin" size={18} />Memuat dashboard driver...</p>;
  }
  if (!profile) return <>{children}</>;

  if (!verified) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <LogoMark size={56} />
        <h1 className="mt-4 font-display text-2xl font-bold">{profile.verification === "pending" ? "Menunggu verifikasi admin" : "Verifikasi ditolak"}</h1>
        <p className="mt-2 text-sm text-brand-deep/70">
          {profile.verification === "pending"
            ? "Data kendaraan dan SIM Anda sedang ditinjau. Anda baru bisa online dan menerima pesanan setelah akun diverifikasi."
            : "Pendaftaran driver Anda ditolak. Hubungi bantuan SWK-hub untuk informasi lebih lanjut."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={reloadProfile} className="rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white">Cek status</button>
          <button onClick={() => signOut().then(() => router.push("/"))} className="rounded-full border border-brand/30 px-5 py-2.5 text-sm font-semibold">Keluar</button>
        </div>
      </div>
    );
  }

  return (
    <DriverCtx.Provider value={{ profile, online, gps, lastPingOkAt, pingError, active, reloadActive, setOnline, userId: user.id }}>
      <Shell>{children}</Shell>
    </DriverCtx.Provider>
  );
}
