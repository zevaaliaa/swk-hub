"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, Search, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { escapeLike } from "@/lib/types";
import { rupiah } from "@/lib/format";

const KEY = "swk_search_history"; // hanya kenyamanan per-perangkat, bukan data utama
type Hit = { id: string; name: string; price: number; unit: string };

export function SearchBox({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<Hit[]>([]);
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => { try { setHistory(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { /* abaikan */ } }, []);

  useEffect(() => {
    const term = q.trim();
    if (!supabase || term.length < 2) { setHits([]); return; }
    let stop = false;
    const t = setTimeout(async () => {
      const { data } = await supabase!.from("products").select("id,name,price,unit")
        .eq("is_active", true).ilike("name", `%${escapeLike(term)}%`).order("sold_count", { ascending: false }).limit(5).returns<Hit[]>();
      if (!stop) setHits(data ?? []);
    }, 250);
    return () => { stop = true; clearTimeout(t); };
  }, [q]);

  const saveHistory = (list: string[]) => { setHistory(list); try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* abaikan */ } };
  const go = (term: string) => {
    const t = term.trim(); if (!t) return;
    saveHistory([t, ...history.filter((h) => h !== t)].slice(0, 5));
    setOpen(false);
    router.push(`/products?q=${encodeURIComponent(t)}`);
  };

  const showHistory = q.trim().length < 2 && history.length > 0;
  return (
    <div className={`relative ${className}`} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false); }}>
      <form onSubmit={(e) => { e.preventDefault(); go(q); }} role="search" className="flex items-center gap-2 rounded-full bg-[#F3F5F2] px-4 py-2.5 ring-1 ring-transparent focus-within:bg-white focus-within:ring-brand">
        <Search size={16} className="text-brand-dark/60" />
        <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          maxLength={60} aria-label="Cari produk" placeholder="Cari cabai, ayam, sayuran, sembako..."
          className="w-full bg-transparent text-sm outline-none placeholder:text-brand-dark/50" />
      </form>
      {open && (showHistory || hits.length > 0) && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl bg-white p-2 text-sm shadow-xl ring-1 ring-brand/10">
          {showHistory ? (
            <>
              <div className="flex items-center justify-between px-3 py-1 text-xs text-brand-deep/60">Pencarian terakhir
                <button onClick={() => saveHistory([])} className="inline-flex items-center gap-1 hover:text-brand"><X size={12} />Hapus</button></div>
              {history.map((h) => (
                <button key={h} onClick={() => go(h)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-cream"><Clock size={14} className="text-brand-deep/50" />{h}</button>
              ))}
            </>
          ) : (
            <>
              {hits.map((h) => (
                <Link key={h.id} href={`/products/${h.id}`} onClick={() => setOpen(false)} className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-cream">
                  <span className="font-semibold">{h.name}</span><span className="text-xs text-brand-deep/60">{rupiah(h.price)}/{h.unit}</span>
                </Link>
              ))}
              <button onClick={() => go(q)} className="mt-1 w-full rounded-lg bg-brand-soft px-3 py-2 text-left font-semibold text-brand-dark">Lihat semua hasil untuk &quot;{q.trim()}&quot;</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
