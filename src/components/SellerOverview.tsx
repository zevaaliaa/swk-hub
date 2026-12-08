"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useSeller } from "@/lib/seller";
import { rupiah } from "@/lib/format";
import { BarChart } from "./BarChart";

type Day = { day: string; orders: number; revenue: number };

export function SellerOverview() {
  const { store } = useSeller();
  const [days, setDays] = useState<Day[] | null>(null);
  const [counts, setCounts] = useState({ fresh: 0, active: 0, lowStock: 0, products: 0 });

  useEffect(() => {
    if (!supabase) return;
    const sb = supabase;
    (async () => {
      const { data } = await sb.rpc("seller_stats", { p_store: store.id, p_days: 7 });
      setDays(((data ?? []) as Day[]).map((d) => ({ ...d, orders: Number(d.orders), revenue: Number(d.revenue) })));
      const [fresh, active, prods, low] = await Promise.all([
        sb.from("orders").select("id", { count: "exact", head: true }).eq("store_id", store.id).eq("status", "order_received"),
        sb.from("orders").select("id", { count: "exact", head: true }).eq("store_id", store.id).in("status", ["preparing", "finding_driver", "driver_assigned", "driver_picking_up", "on_the_way", "arriving_soon"]),
        sb.from("products").select("id", { count: "exact", head: true }).eq("store_id", store.id),
        sb.from("products").select("id", { count: "exact", head: true }).eq("store_id", store.id).lte("stock", 5)
      ]);
      setCounts({ fresh: fresh.count ?? 0, active: active.count ?? 0, products: prods.count ?? 0, lowStock: low.count ?? 0 });
    })();
  }, [store.id]);

  const total = (days ?? []).reduce((n, d) => n + d.revenue, 0);
  const orders = (days ?? []).reduce((n, d) => n + d.orders, 0);
  const cards = [
    { label: "Pesanan baru", value: counts.fresh, href: "/seller/orders" },
    { label: "Sedang diproses", value: counts.active, href: "/seller/orders" },
    { label: "Produk aktif & nonaktif", value: counts.products, href: "/seller/products" },
    { label: "Stok menipis (5 atau kurang)", value: counts.lowStock, href: "/seller/products" }
  ];
  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-bold">Ringkasan toko</h1>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <li key={c.label}><Link href={c.href} className="block rounded-2xl bg-white p-5 ring-1 ring-brand/10 hover:ring-brand"><p className="text-3xl font-extrabold text-brand-dark">{c.value}</p><p className="mt-1 text-sm text-brand-deep/70">{c.label}</p></Link></li>
        ))}
      </ul>
      <section className="rounded-2xl bg-white p-5 ring-1 ring-brand/10">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-bold">Nilai pesanan 7 hari terakhir</h2>
          <p className="text-sm text-brand-deep/70">{orders} pesanan - <b>{rupiah(total)}</b></p>
        </div>
        <div className="mt-4">{days ? <BarChart data={days.map((d) => ({ label: d.day.slice(8, 10) + "/" + d.day.slice(5, 7), value: d.revenue, sub: `${d.orders} pesanan` }))} /> : <p className="text-sm text-brand-deep/60">Memuat grafik...</p>}</div>
        <p className="mt-3 text-xs text-brand-deep/60">Termasuk pesanan yang belum dibayar/diantar; tidak termasuk yang dibatalkan atau ditolak. Pendapatan terbayar ada di <Link href="/seller/reports" className="underline">Laporan</Link>.</p>
      </section>
    </div>
  );
}
