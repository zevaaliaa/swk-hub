"use client";
import { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useSeller } from "@/lib/seller";
import { rupiah } from "@/lib/format";
import { dateTime } from "@/lib/orders";
import { BarChart } from "./BarChart";

type Day = { day: string; orders: number; revenue: number };
type Tx = { id: string; order_id: string | null; type: string; amount: number; created_at: string };
const PERIODS = [7, 30, 90] as const;
const TYPE_LABEL: Record<string, string> = { sale: "Penjualan", payout: "Pencairan", refund: "Pengembalian", fee: "Biaya", driver_earning: "Pendapatan driver" };

export function SellerReports() {
  const { store } = useSeller();
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>(30);
  const [days, setDays] = useState<Day[] | null>(null);
  const [txs, setTxs] = useState<Tx[] | null>(null);

  useEffect(() => {
    if (!supabase) return;
    const sb = supabase;
    setDays(null); setTxs(null);
    sb.rpc("seller_stats", { p_store: store.id, p_days: period }).then(({ data }) => setDays(((data ?? []) as Day[]).map((d) => ({ ...d, orders: Number(d.orders), revenue: Number(d.revenue) }))));
    const since = new Date(Date.now() - period * 86400000).toISOString();
    sb.from("transactions").select("id,order_id,type,amount,created_at").gte("created_at", since).order("created_at", { ascending: false }).limit(500).returns<Tx[]>().then(({ data }) => setTxs(data ?? []));
  }, [store.id, period]);

  const orderValue = (days ?? []).reduce((n, d) => n + d.revenue, 0);
  const orderCount = (days ?? []).reduce((n, d) => n + d.orders, 0);
  const paid = (txs ?? []).filter((t) => t.type === "sale").reduce((n, t) => n + t.amount, 0);

  const exportCsv = () => {
    const rows = [["tanggal", "jenis", "pesanan", "jumlah_rupiah"], ...(txs ?? []).map((t) => [t.created_at, t.type, t.order_id ?? "", String(t.amount)])];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `swk-hub-transaksi-${period}hari.csv`; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Laporan</h1>
        <div className="flex gap-2">{PERIODS.map((p) => <button key={p} onClick={() => setPeriod(p)} aria-pressed={period === p} className={`rounded-full px-4 py-2 text-sm font-semibold ${period === p ? "bg-brand text-white" : "bg-cream"}`}>{p} hari</button>)}</div>
      </div>
      <ul className="grid gap-3 sm:grid-cols-3">
        <li className="rounded-2xl bg-white p-5 ring-1 ring-brand/10"><p className="text-2xl font-extrabold text-brand-dark">{rupiah(paid)}</p><p className="text-sm text-brand-deep/70">Pendapatan terbayar (online)</p></li>
        <li className="rounded-2xl bg-white p-5 ring-1 ring-brand/10"><p className="text-2xl font-extrabold text-brand-dark">{rupiah(orderValue)}</p><p className="text-sm text-brand-deep/70">Nilai semua pesanan aktif</p></li>
        <li className="rounded-2xl bg-white p-5 ring-1 ring-brand/10"><p className="text-2xl font-extrabold text-brand-dark">{orderCount}</p><p className="text-sm text-brand-deep/70">Jumlah pesanan</p></li>
      </ul>
      <p className="text-xs text-brand-deep/60">Pendapatan terbayar dicatat saat pembayaran online lunas. Pendapatan COD akan tercatat setelah pengantaran selesai (Tahap 4). Pencairan dana ke penjual belum tersedia.</p>
      <section className="rounded-2xl bg-white p-5 ring-1 ring-brand/10">
        <h2 className="mb-3 font-bold">Nilai pesanan per hari</h2>
        {days ? <BarChart data={days.map((d) => ({ label: d.day.slice(8, 10) + "/" + d.day.slice(5, 7), value: d.revenue, sub: `${d.orders} pesanan` }))} /> : <Loader2 className="animate-spin" size={18} />}
      </section>
      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Riwayat transaksi</h2>
          <button onClick={exportCsv} disabled={!txs?.length} className="flex items-center gap-2 rounded-full border border-brand/30 px-4 py-2 text-sm font-semibold disabled:opacity-40"><Download size={15} />Ekspor CSV</button></div>
        {txs === null ? <Loader2 className="animate-spin" size={18} /> : txs.length === 0 ? <p className="rounded-2xl bg-cream/60 p-8 text-center text-sm">Belum ada transaksi pada periode ini.</p> : (
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-brand/10">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-brand-deep/60"><tr><th className="p-3">Waktu</th><th className="p-3">Jenis</th><th className="p-3">Pesanan</th><th className="p-3 text-right">Jumlah</th></tr></thead>
              <tbody>{txs.map((t) => <tr key={t.id} className="border-t border-brand/10"><td className="p-3">{dateTime(t.created_at)}</td><td className="p-3">{TYPE_LABEL[t.type] ?? t.type}</td><td className="p-3">{t.order_id ? `#${t.order_id.slice(0, 8)}` : "-"}</td><td className="p-3 text-right font-semibold">{rupiah(t.amount)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
