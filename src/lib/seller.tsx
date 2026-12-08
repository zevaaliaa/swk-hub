"use client";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, ClipboardList, Loader2, Package, Settings, Store as StoreIcon, FileText, Clock, MapPin } from "lucide-react";
import { supabase } from "./supabase";
import { useAuth } from "./auth";

export type MyStore = {
  id: string; name: string; market_name: string | null; address: string | null; logo_url: string | null;
  is_open: boolean; cod_enabled: boolean; lat: number | null; lng: number | null; verification: "pending" | "verified" | "rejected";
};
type Ctx = { store: MyStore; reload: () => Promise<void> };
const SellerCtx = createContext<Ctx | null>(null);
export const useSeller = () => { const c = useContext(SellerCtx); if (!c) throw new Error("SellerGate hilang"); return c; };

const nav = [
  { href: "/seller", label: "Ringkasan", icon: BarChart3 },
  { href: "/seller/orders", label: "Pesanan", icon: ClipboardList },
  { href: "/seller/products", label: "Produk", icon: Package },
  { href: "/seller/reports", label: "Laporan", icon: FileText },
  { href: "/seller/store", label: "Profil toko", icon: Settings }
];

/** Menjaga seluruh /seller: wajib login, dan wajib punya toko (kecuali halaman registrasi). */
export function SellerGate({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const [store, setStore] = useState<MyStore | null>(null);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    if (!supabase || !user) return;
    const { data } = await supabase.from("stores").select("id,name,market_name,address,logo_url,is_open,cod_enabled,lat,lng,verification").eq("owner_id", user.id).limit(1).maybeSingle<MyStore>();
    setStore(data ?? null); setReady(true);
  }, [user]);
  useEffect(() => { reload(); }, [reload]);

  const onRegister = path === "/seller/register";
  useEffect(() => {
    if (!authLoading && !user) router.replace(`/login?next=${encodeURIComponent(path)}`);
    else if (ready && !store && !onRegister) router.replace("/seller/register");
    else if (ready && store && onRegister) router.replace("/seller");
  }, [authLoading, user, ready, store, onRegister, path, router]);

  if (authLoading || !user || !ready || (!store && !onRegister) || (store && onRegister)) {
    return <p className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-16 text-brand-deep/70"><Loader2 className="animate-spin" size={18} />Memuat dashboard...</p>;
  }
  if (!store) return <>{children}</>;

  return (
    <SellerCtx.Provider value={{ store, reload }}>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[14rem_1fr]">
        <aside className="lg:sticky lg:top-28 lg:h-fit">
          <p className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><StoreIcon size={18} className="text-brand" /><span className="truncate">{store.name}</span></p>
          <nav aria-label="Menu seller" className="flex gap-1 overflow-x-auto lg:flex-col">
            {nav.map((n) => {
              const active = n.href === "/seller" ? path === "/seller" : path.startsWith(n.href);
              return (
                <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${active ? "bg-brand text-white" : "hover:bg-cream"}`}>
                  <n.icon size={16} />{n.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className="min-w-0">
          {store.verification !== "verified" && (
            <p className="mb-6 flex items-start gap-2 rounded-2xl border border-promo/40 bg-cream p-4 text-sm">
              <Clock size={16} className="mt-0.5 shrink-0 text-promo" />
              {store.verification === "pending"
                ? "Toko Anda menunggu verifikasi admin. Selama belum terverifikasi, toko dan produk belum tampil di marketplace dan belum bisa menerima pesanan."
                : "Verifikasi toko ditolak admin. Hubungi bantuan SWK-hub."}
            </p>
          )}
          {store.lat == null && (
            <p className="mb-6 flex items-start gap-2 rounded-2xl border border-promo/40 bg-cream p-4 text-sm">
              <MapPin size={16} className="mt-0.5 shrink-0 text-promo" />
              <span>Lokasi toko belum ditandai di peta. Pembeli belum bisa memesan dan driver tidak bisa menemukan toko Anda. <Link href="/seller/store" className="font-bold underline">Tandai lokasi toko</Link></span>
            </p>
          )}
          {children}
        </div>
      </div>
    </SellerCtx.Provider>
  );
}
