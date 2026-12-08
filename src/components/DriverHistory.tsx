"use client";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { rupiah } from "@/lib/format";
import { dateTime } from "@/lib/orders";
import { fmtKm } from "@/lib/maps";
import { BarChart } from "./BarChart";

type H = { order_id: string; store_name: string; earning: number; km: number | null; delivered_at: string | null };
type S = { day: string; deliveries: number; earning: number };
const DAYS = [7, 30] as const;

export function DriverHistory() {
  const [days, setDays] = useState<(typeof DAYS)[number]>(7);
  const [hist, setHist] = useState<H[] | null>(null);
  const [stats, setStats] = useState<S[] | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.rpc("driver_history", { p_limit: 100 }).then(({ data }) => setHist((data ?? []) as H[]));
  }, []);
  useEffect(() => {
    if (!supabase) return;
    setStats(null);
    supabase.rpc("driver_stats", { p_days: days }).then(({ data }) => setStats(((data ?? []) as S[]).map((r) => ({ day: r.day, deliveries: Number(r.deliveries), earning: Number(r.earning) }))));
  }, [days]);

  const total = (stats ?? []).reduce((n, s) => n + s.earning, 0);
  const count = (stats ?? []).reduce((n, s) => n + s.deliveries, 0);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold">Riwayat & pendapatan</h1>
      <section className="rounded-2xl bg-white p-5 ring-1 ring-brand/10">
        <div className="flex items-center justify-between gap-2">
          <div role="tablist" className="flex gap-2">
            {DAYS.map((n) => <button key={n} role="tab" aria-selected={days === n} onClick={() => setDays(n)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${days === n ? "bg-brand text-white" : "bg-cream"}`}>{n} hari</button>)}
          </div>
          <p className="text-right text-sm"><b className="font-display text-lg">{rupiah(total)}</b><br /><span className="text-brand-deep/60">{count} pengantaran</span></p>
        </div>
        <div className="mt-4">
          {stats === null ? <p className="flex items-center gap-2 text-sm text-brand-deep/70"><Loader2 size={14} className="animate-spin" />Memuat...</p>
            : <BarChart data={stats.map((s) => ({ label: s.day.slice(8), value: s.earning, sub: `${s.deliveries} antar` }))} />}
        </div>
      </section>
      <section>
        <h2 className="font-bold">Pengantaran selesai</h2>
        {hist === null ? <p className="mt-3 flex items-center gap-2 text-sm text-brand-deep/70"><Loader2 size={14} className="animate-spin" />Memuat...</p>
          : hist.length === 0 ? <p className="mt-3 rounded-2xl bg-white p-8 text-center text-sm ring-1 ring-brand/10">Belum ada pengantaran selesai.</p>
          : <ul className="mt-3 divide-y divide-brand/10 rounded-2xl bg-white ring-1 ring-brand/10">
              {hist.map((h) => (
                <li key={h.order_id} className="flex items-center justify-between gap-3 p-4 text-sm">
                  <div><p className="font-semibold">{h.store_name}</p><p className="text-xs text-brand-deep/60">{h.delivered_at ? dateTime(h.delivered_at) : "-"}{h.km != null ? ` - ${fmtKm(h.km)}` : ""}</p></div>
                  <p className="font-extrabold text-brand-dark">{rupiah(h.earning)}</p>
                </li>
              ))}
            </ul>}
      </section>
    </div>
  );
}
