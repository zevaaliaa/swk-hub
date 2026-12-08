"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Loader2, RefreshCw, XCircle } from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

type Health = { schema: boolean; trigger: boolean; categories: number; products: number };
type Demo = "unknown" | "on" | "off" | "missing";
type Step = { ok: boolean | null; title: string; ok_text: string; fix: React.ReactNode };

export function SetupCheck() {
  const [health, setHealth] = useState<Health | null>(null);
  const [net, setNet] = useState<"idle" | "busy" | "ok" | "fail" | "nofn">("idle");
  const [detail, setDetail] = useState("");
  const [demo, setDemo] = useState<Demo>("unknown");

  const run = useCallback(async () => {
    if (!supabase) return;
    setNet("busy"); setDetail("");
    const { data, error } = await supabase.rpc("swk_health");
    if (error) {
      const m = error.message.toLowerCase();
      if (m.includes("could not find the function") || error.code === "PGRST202" || m.includes("schema cache")) { setNet("nofn"); setHealth(null); }
      else { setNet("fail"); setDetail(error.message); }
      return;
    }
    setHealth(data as Health); setNet("ok");
    const d = await supabase.rpc("demo_mode_on");
    setDemo(d.error ? "missing" : d.data === true ? "on" : "off");
  }, []);
  useEffect(() => { run(); }, [run]);

  const tablesReady = net === "ok" && !!health?.schema;
  const steps: Step[] = [
    { ok: isSupabaseConfigured, title: "1. Kunci Supabase di .env.local", ok_text: "URL dan anon key terbaca.",
      fix: <>Salin <code>NEXT_PUBLIC_SUPABASE_URL</code> dan <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> dari Supabase &gt; Settings &gt; API ke berkas <code>.env.local</code> (di folder utama), simpan, lalu <b>hentikan dan jalankan ulang</b> <code>npm run dev</code>.</> },
    { ok: !isSupabaseConfigured ? null : net === "busy" || net === "idle" ? null : net === "ok" || net === "nofn", title: "2. Situs bisa menghubungi Supabase", ok_text: "Server Supabase menjawab.",
      fix: <>Server tidak bisa dihubungi{detail ? ` (${detail})` : ""}. Pastikan URL benar (bentuknya <code>https://xxxx.supabase.co</code>), project tidak sedang <i>paused</i> (Supabase &gt; Project), dan internet aktif.</> },
    { ok: !isSupabaseConfigured || net === "busy" || net === "idle" || net === "fail" ? null : tablesReady, title: "3. Tabel dan trigger sudah dibuat", ok_text: health?.trigger ? "Tabel ada dan trigger pendaftaran terpasang." : "Tabel ada.",
      fix: <>Buka Supabase &gt; SQL Editor &gt; New query, tempel seluruh isi <code>supabase/01-setup.sql</code>, lalu Run. Bila muncul pesan tabel sudah ada, jalankan <code>00-reset.sql</code> dulu.</> },
    { ok: tablesReady ? (health?.categories ?? 0) > 0 : null, title: "4. Kategori produk terisi", ok_text: `${health?.categories ?? 0} kategori.`, fix: <>Jalankan ulang <code>supabase/01-setup.sql</code> (kategori ikut dibuat di dalamnya).</> },
    { ok: tablesReady ? (health?.products ?? 0) > 0 : null, title: "5. Produk (opsional untuk uji coba)", ok_text: `${health?.products ?? 0} produk aktif di database.`, fix: <>Belum ada produk. Daftar satu akun lewat <Link href="/register" className="font-bold underline">/register</Link>, lalu jalankan <code>supabase/02-produk-contoh.sql</code> untuk mengisi 120 produk contoh.</> }
  ];
  steps.push({ ok: tablesReady ? demo === "on" : null, title: "6. Mode simulasi pesanan (opsional)", ok_text: "Aktif: pesanan bisa disimulasikan sampai selesai dari halaman pesanan.",
    fix: demo === "off" ? <>Terpasang tetapi sedang dimatikan. Nyalakan: <code>update public.app_settings set value = &apos;on&apos; where key = &apos;demo_mode&apos;;</code></> : <>Belum dipasang. Jalankan <code>supabase/03-simulasi.sql</code> di SQL Editor (aman, tidak menghapus data).</> });
  const allReady = steps.slice(0, 4).every((s) => s.ok === true);

  return (
    <div className="mt-8">
      <ol className="space-y-3">
        {steps.map((s) => (
          <li key={s.title} className={`rounded-2xl border p-4 ${s.ok === true ? "border-brand/30 bg-brand-soft/60" : s.ok === false ? "border-red-200 bg-red-50" : "border-black/10 bg-white"}`}>
            <div className="flex items-center gap-2 font-bold">
              {s.ok === true ? <CheckCircle2 size={18} className="text-brand" /> : s.ok === false ? <XCircle size={18} className="text-red-600" /> : <Loader2 size={18} className={`text-brand-deep/40 ${net === "busy" ? "animate-spin" : ""}`} />}
              {s.title}
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-brand-deep/75">{s.ok === true ? s.ok_text : s.ok === false ? s.fix : "Menunggu langkah sebelumnya."}</p>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button onClick={run} disabled={!isSupabaseConfigured || net === "busy"} className="inline-flex items-center gap-2 rounded-full border border-brand-dark/25 px-5 py-2.5 text-sm font-bold text-brand-dark transition hover:bg-brand-soft disabled:opacity-50"><RefreshCw size={15} className={net === "busy" ? "animate-spin" : ""} />Cek ulang</button>
        {allReady && <Link href="/register" className="rounded-full bg-brand-deep px-6 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark">Siap! Buat akun &amp; login</Link>}
      </div>
      <div className="mt-8 rounded-2xl bg-[#F6F8F4] p-4 text-sm leading-relaxed text-brand-deep/75">
        <p className="font-bold text-brand-deep">Agar login langsung berhasil tanpa konfirmasi email</p>
        <p className="mt-1">Supabase &gt; Authentication &gt; Providers &gt; Email &gt; matikan <b>Confirm email</b>. Jika dibiarkan aktif, pengguna harus klik tautan di email dulu sebelum bisa login. Saat tahap uji, mematikannya lebih praktis.</p>
      </div>
    </div>
  );
}
