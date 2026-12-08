"use client";
import { useEffect, useRef, useState } from "react";
import { FlaskConical, Loader2, Play, SkipForward, Square } from "lucide-react";
import { supabase } from "@/lib/supabase";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Panel simulasi: menjalankan alur pesanan (bayar, toko, driver, sampai) tanpa akun penjual/driver sungguhan. Hanya tampil bila mode simulasi menyala di database. */
export function DemoSimulator({ orderId, onStep }: { orderId: string; onStep: () => void | Promise<void> }) {
  const [state, setState] = useState<"checking" | "on" | "off" | "missing">("checking");
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(false);
  const [last, setLast] = useState("");
  const [err, setErr] = useState("");
  const stop = useRef(false);
  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;

  useEffect(() => {
    let live = true;
    (async () => {
      if (!supabase) return;
      const { data, error } = await supabase.rpc("demo_mode_on");
      if (!live) return;
      if (error) setState(/could not find|PGRST202|schema cache/i.test(error.message + (error.code ?? "")) ? "missing" : "off");
      else setState(data === true ? "on" : "off");
    })();
    return () => { live = false; stop.current = true; };
  }, []);

  /** Satu langkah. Mengembalikan true bila masih ada langkah berikutnya. */
  const step = async (): Promise<boolean> => {
    if (!supabase) return false;
    setBusy(true); setErr("");
    const { data, error } = await supabase.rpc("demo_advance_order", { p_order: orderId });
    setBusy(false);
    if (error) {
      const m = error.message;
      setErr(/demo_off/.test(m) ? "Mode simulasi sedang dimatikan." : /order_finished/.test(m) ? "Pesanan ini sudah selesai." : /order_not_found/.test(m) ? "Pesanan tidak ditemukan." : "Simulasi gagal: " + m);
      await onStepRef.current();
      return false;
    }
    const r = data as { label: string; done: boolean };
    setLast(r.label);
    await onStepRef.current();
    return !r.done;
  };
  const runAll = async () => {
    stop.current = false; setAuto(true);
    while (!stop.current) { const more = await step(); if (!more) break; await sleep(1800); }
    setAuto(false);
  };

  if (state === "checking" || state === "off") return null;
  if (state === "missing") return <p className="rounded-2xl border border-dashed border-black/15 p-4 text-xs text-brand-deep/60">Mode simulasi belum dipasang. Jalankan <code>supabase/03-simulasi.sql</code> di Supabase &gt; SQL Editor untuk mengaktifkannya.</p>;
  return (
    <section className="rounded-2xl border-2 border-dashed border-brand/40 bg-brand-soft/50 p-5" aria-label="Mode simulasi">
      <div className="flex flex-wrap items-center gap-2">
        <FlaskConical size={18} className="text-brand-dark" />
        <h2 className="font-bold">Mode simulasi</h2>
        <span className="rounded-md bg-brand-dark px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">Demo</span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-brand-deep/75">Belum ada toko dan driver sungguhan? Jalankan proses pesanan ini otomatis: pembayaran berhasil, toko menerima, driver mengantar, sampai pesanan selesai.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {!auto ? (
          <button onClick={runAll} disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-brand-dark px-6 py-2.5 text-sm font-bold text-white transition hover:bg-brand-deep disabled:opacity-60"><Play size={15} />Jalankan sampai selesai</button>
        ) : (
          <button onClick={() => { stop.current = true; }} className="inline-flex items-center gap-2 rounded-full bg-red-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-red-700"><Square size={14} />Hentikan</button>
        )}
        <button onClick={() => { void step(); }} disabled={busy || auto} className="inline-flex items-center gap-2 rounded-full border border-brand-dark/30 px-5 py-2.5 text-sm font-bold text-brand-dark transition hover:bg-white disabled:opacity-50"><SkipForward size={15} />Langkah berikutnya</button>
        {busy && <Loader2 size={18} className="animate-spin text-brand-dark" />}
      </div>
      {last && <p className="mt-3 text-sm font-semibold text-brand-dark" role="status">Terakhir: {last}</p>}
      {err && <p className="mt-3 text-sm font-semibold text-red-700" role="alert">{err}</p>}
    </section>
  );
}
