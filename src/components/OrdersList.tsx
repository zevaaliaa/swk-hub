"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2, PackageOpen } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { rupiah } from "@/lib/format";
import { dateTime, TRACKABLE, type OrderStatus, type PaymentMethod, type PaymentStatus, METHOD_LABEL } from "@/lib/orders";
import { PaymentBadge, StatusBadge } from "./StatusBadge";

type Row = {
  id: string; status: OrderStatus; total: number; created_at: string;
  stores: { name: string } | null;
  payments: { method: PaymentMethod; status: PaymentStatus; created_at: string }[];
};

export function OrdersList() {
  const { user, loading: authLoading } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    if (!supabase || !user) return;
    supabase.from("orders").select("id,status,total,created_at,stores(name),payments(method,status,created_at)")
      .eq("customer_id", user.id).order("created_at", { ascending: false }).limit(50).returns<Row[]>()
      .then(({ data }) => setRows(data ?? []));
  }, [user]);

  if (authLoading || (user && rows === null)) return <p className="mt-10 flex items-center gap-2 text-brand-deep/70"><Loader2 className="animate-spin" size={18} />Memuat pesanan...</p>;
  if (!user) return (
    <div className="mt-10 rounded-2xl bg-cream/60 p-10 text-center">
      <p className="font-semibold">Login untuk melihat pesanan Anda.</p>
      <Link href="/login?next=/orders" className="mt-4 inline-block rounded-full bg-brand px-6 py-2.5 font-semibold text-white">Login</Link>
    </div>
  );
  if (!rows || rows.length === 0) return (
    <div className="mt-10 grid place-items-center rounded-2xl bg-cream/60 py-16 text-center">
      <PackageOpen size={44} className="text-brand-dark/50" />
      <p className="mt-3 font-semibold">Belum ada pesanan.</p>
      <Link href="/products" className="mt-4 rounded-full bg-promo px-6 py-2.5 font-bold text-white hover:bg-promo-dark">Mulai belanja</Link>
    </div>
  );
  return (
    <ul className="mt-8 space-y-3">
      {rows.map((o) => {
        const pay = [...o.payments].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
        return (
          <li key={o.id}>
            <Link href={`/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-brand/10 hover:ring-brand">
              <div>
                <p className="font-bold">{o.stores?.name ?? "Toko"}</p>
                <p className="text-xs text-brand-deep/60">{dateTime(o.created_at)} - #{o.id.slice(0, 8)}</p>
                <div className="mt-2 flex flex-wrap gap-2"><StatusBadge status={o.status} />{pay && <PaymentBadge status={pay.status} />}</div>
              </div>
              <div className="text-right">
                <p className="font-extrabold text-brand-dark">{rupiah(o.total)}</p>
                {pay && <p className="text-xs text-brand-deep/60">{METHOD_LABEL[pay.method]}</p>}
                {TRACKABLE.includes(o.status) && o.status !== "delivered" && <p className="mt-1 text-xs font-bold text-brand">Lacak di peta</p>}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
