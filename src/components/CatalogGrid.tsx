"use client";
import { useMemo, useState } from "react";
import { CATEGORIES, slugById } from "@/lib/categories";
import { finalPrice, type ProductRow } from "@/lib/types";
import { ProductCard } from "./ProductCard";

const PAGE = 24;
const SORTS = { popular: "Terlaris", rating: "Rating tertinggi", cheap: "Harga terendah", pricey: "Harga tertinggi", promo: "Diskon terbesar" } as const;

/** Semua produk di beranda: filter kategori + urutan + muat lebih banyak (dirender di klien dari data yang sudah diambil server). */
export function CatalogGrid({ rows }: { rows: ProductRow[] }) {
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState<keyof typeof SORTS>("popular");
  const [shown, setShown] = useState(PAGE);
  const counts = useMemo(() => { const m: Record<string, number> = {}; rows.forEach((p) => { const s = slugById(p.category_id); if (s) m[s] = (m[s] ?? 0) + 1; }); return m; }, [rows]);
  const list = useMemo(() => {
    const f = cat === "all" ? rows : rows.filter((p) => slugById(p.category_id) === cat);
    const by = { popular: (a: ProductRow, b: ProductRow) => b.sold_count - a.sold_count, rating: (a: ProductRow, b: ProductRow) => b.rating_avg - a.rating_avg, cheap: (a: ProductRow, b: ProductRow) => finalPrice(a) - finalPrice(b), pricey: (a: ProductRow, b: ProductRow) => finalPrice(b) - finalPrice(a), promo: (a: ProductRow, b: ProductRow) => b.discount_percent - a.discount_percent }[sort];
    return [...f].sort(by);
  }, [rows, cat, sort]);
  const chip = (on: boolean) => `shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold transition ${on ? "bg-brand-dark text-white" : "bg-[#F1F3EF] text-brand-deep/75 hover:bg-brand-soft"}`;

  return (
    <section id="semua-produk" className="mx-auto max-w-7xl scroll-mt-32 px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-brand-deep md:text-[1.8rem]">Semua Produk</h2>
          <p className="mt-1 text-sm text-brand-deep/60">{list.length} produk{cat !== "all" ? ` di ${CATEGORIES.find((c) => c.slug === cat)?.name}` : " dari pedagang pasar Surabaya"}</p>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-brand-deep/70">Urutkan
          <select value={sort} onChange={(e) => { setSort(e.target.value as keyof typeof SORTS); setShown(PAGE); }} className="rounded-full border border-black/10 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-brand">
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>
      <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <button className={chip(cat === "all")} onClick={() => { setCat("all"); setShown(PAGE); }}>Semua ({rows.length})</button>
        {CATEGORIES.filter((c) => counts[c.slug]).map((c) => <button key={c.slug} className={chip(cat === c.slug)} onClick={() => { setCat(c.slug); setShown(PAGE); }}>{c.name} ({counts[c.slug]})</button>)}
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{list.slice(0, shown).map((p) => <ProductCard key={p.id} p={p} />)}</ul>
      {shown < list.length && (
        <div className="mt-8 text-center">
          <button onClick={() => setShown((n) => n + PAGE)} className="rounded-full border border-brand-dark/25 bg-white px-8 py-3 text-xs font-bold uppercase tracking-[0.12em] text-brand-dark transition hover:border-brand-dark hover:bg-brand-soft">Tampilkan lebih banyak ({list.length - shown})</button>
        </div>
      )}
    </section>
  );
}
