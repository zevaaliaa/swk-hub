import Link from "next/link";
import { SearchX } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProductCard } from "@/components/ProductCard";
import { supabase } from "@/lib/supabase";
import { PREVIEW } from "@/lib/preview";
import { CATEGORIES } from "@/lib/categories";
import { escapeLike, PRODUCT_SELECT, type ProductRow } from "@/lib/types";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 20;
const SORTS: Record<string, { label: string; col: string; asc: boolean }> = {
  popular: { label: "Terlaris", col: "sold_count", asc: false },
  rating: { label: "Rating tertinggi", col: "rating_avg", asc: false },
  price_asc: { label: "Harga terendah", col: "price", asc: true },
  price_desc: { label: "Harga tertinggi", col: "price", asc: false },
  newest: { label: "Terbaru", col: "created_at", asc: false }
};
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const num = (v: string) => { const n = Number(v); return v !== "" && Number.isFinite(n) && n >= 0 ? Math.floor(n) : null; };

export default async function ProductsPage({ searchParams }: { searchParams: SP }) {
  const q = one(searchParams.q).trim().slice(0, 60);
  const category = one(searchParams.category);
  const sortKey = SORTS[one(searchParams.sort)] ? one(searchParams.sort) : "popular";
  const min = num(one(searchParams.min));
  const max = num(one(searchParams.max));
  const promoOnly = one(searchParams.promo) === "1";
  const page = Math.max(1, Math.min(500, Math.floor(Number(one(searchParams.page))) || 1));

  let rows: ProductRow[] = [];
  let total = 0;
  let error: string | null = null;
  let cats: { id: number; name: string; slug: string }[] = [];
  let preview = !supabase;

  if (supabase) {
    const { data } = await supabase.from("categories").select("id,name,slug").order("sort_order");
    cats = data ?? [];
    const cat = cats.find((c) => c.slug === category);
    let query = supabase.from("products").select(PRODUCT_SELECT, { count: "exact" }).eq("is_active", true);
    if (q) query = query.ilike("name", `%${escapeLike(q)}%`);
    if (cat) query = query.eq("category_id", cat.id);
    if (promoOnly) query = query.gt("discount_percent", 0);
    if (min !== null) query = query.gte("price", min);
    if (max !== null) query = query.lte("price", max);
    const s = SORTS[sortKey];
    const from = (page - 1) * PAGE_SIZE;
    const res = await query.order(s.col, { ascending: s.asc }).range(from, from + PAGE_SIZE - 1).returns<ProductRow[]>();
    if (res.error) error = res.error.message;
    rows = res.data ?? [];
    total = res.count ?? 0;
    if (!error && total === 0) {
      // Database terhubung tetapi belum punya produk sama sekali: tampilkan katalog contoh (bukan halaman kosong).
      const all = await supabase.from("products").select("id", { count: "exact", head: true }).eq("is_active", true);
      if (!all.error && (all.count ?? 0) === 0) preview = true;
    }
  }

  if (preview) {
    error = null;
    const slugOf = (id: number) => CATEGORIES[id - 1]?.slug;
    let list = PREVIEW.filter((p) =>
      (!q || p.name.toLowerCase().includes(q.toLowerCase())) && (!category || slugOf(p.category_id) === category) &&
      (!promoOnly || p.discount_percent > 0) && (min === null || p.price >= min) && (max === null || p.price <= max));
    const cmp: Record<string, (a: ProductRow, b: ProductRow) => number> = {
      popular: (a, b) => b.sold_count - a.sold_count, rating: (a, b) => b.rating_avg - a.rating_avg,
      price_asc: (a, b) => a.price - b.price, price_desc: (a, b) => b.price - a.price, newest: (a, b) => Number(b.id.slice(5)) - Number(a.id.slice(5))
    };
    list = [...list].sort(cmp[sortKey]);
    total = list.length;
    rows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    cats = CATEGORIES.map((c, i) => ({ id: i + 1, name: c.name, slug: c.slug }));
  }
  const showPreview = preview;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (over: Record<string, string>) => {
    const p = new URLSearchParams();
    const cur: Record<string, string> = { promo: promoOnly ? "1" : "", q, category, sort: sortKey, min: min?.toString() ?? "", max: max?.toString() ?? "", ...over };
    Object.entries(cur).forEach(([k, v]) => v && p.set(k, v));
    return `/products?${p.toString()}`;
  };
  const activeCat = cats.find((c) => c.slug === category);

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10">
        <h1 className="font-display text-3xl font-bold text-brand-deep">{q ? `Hasil untuk "${q}"` : promoOnly ? "Promo hari ini" : activeCat ? activeCat.name : "Semua produk"}</h1>
        <p className="mt-1 text-sm text-brand-deep/70">{showPreview ? `${total} produk. Contoh tampilan: database belum berisi produk, produk ini belum bisa dibeli.` : `${total} produk ditemukan`}</p>

        <div className="mt-6 grid gap-8 lg:grid-cols-[16rem_1fr]">
          <aside>
            <form action="/products" className="space-y-4 rounded-2xl bg-cream/60 p-4 text-sm">
              {promoOnly && <input type="hidden" name="promo" value="1" />}
              <label className="block font-semibold">Kata kunci
                <input name="q" defaultValue={q} maxLength={60} className="mt-1 w-full rounded-xl border border-brand/20 bg-white px-3 py-2 font-normal" /></label>
              <label className="block font-semibold">Kategori
                <select name="category" defaultValue={category} className="mt-1 w-full rounded-xl border border-brand/20 bg-white px-3 py-2 font-normal">
                  <option value="">Semua kategori</option>{cats.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select></label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block font-semibold">Harga min<input name="min" type="number" min={0} defaultValue={min ?? ""} className="mt-1 w-full rounded-xl border border-brand/20 bg-white px-3 py-2 font-normal" /></label>
                <label className="block font-semibold">Harga maks<input name="max" type="number" min={0} defaultValue={max ?? ""} className="mt-1 w-full rounded-xl border border-brand/20 bg-white px-3 py-2 font-normal" /></label>
              </div>
              <label className="block font-semibold">Urutkan
                <select name="sort" defaultValue={sortKey} className="mt-1 w-full rounded-xl border border-brand/20 bg-white px-3 py-2 font-normal">
                  {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
              <button className="w-full rounded-full bg-brand py-2.5 font-bold text-white hover:bg-brand-dark">Terapkan filter</button>
              <Link href="/products" className="block text-center text-xs font-semibold text-brand-dark underline">Reset</Link>
            </form>
          </aside>

          <section>
            {error && <p className="rounded-xl border border-red-300 p-4 text-sm">Gagal memuat produk: {error}</p>}
            {!error && rows.length === 0 && (
              <div className="grid place-items-center rounded-2xl bg-cream/60 py-16 text-center">
                <SearchX size={40} className="text-brand-dark/50" />
                <p className="mt-3 font-semibold">Tidak ada produk yang cocok.</p>
                <p className="text-sm text-brand-deep/70">Coba kata kunci lain atau reset filter.</p>
              </div>
            )}
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">{rows.map((p) => <ProductCard key={p.id} p={p} />)}</ul>
            {pages > 1 && (
              <nav aria-label="Halaman" className="mt-8 flex items-center justify-center gap-3 text-sm font-semibold">
                {page > 1 && <Link href={link({ page: String(page - 1) })} className="rounded-full border border-brand/30 px-4 py-2 hover:bg-cream">Sebelumnya</Link>}
                <span>Halaman {page} dari {pages}</span>
                {page < pages && <Link href={link({ page: String(page + 1) })} className="rounded-full border border-brand/30 px-4 py-2 hover:bg-cream">Berikutnya</Link>}
              </nav>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
