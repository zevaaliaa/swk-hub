import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, MapPin, Star, Store } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Gallery } from "@/components/Gallery";
import { PurchasePanel } from "@/components/PurchasePanel";
import { ProductCard } from "@/components/ProductCard";
import { supabase } from "@/lib/supabase";
import { rupiah } from "@/lib/format";
import { finalPrice, isUuid, PRODUCT_SELECT, type ProductRow } from "@/lib/types";

export const dynamic = "force-dynamic";
type Review = { id: string; rating: number; comment: string | null; created_at: string };

export default async function ProductDetail({ params }: { params: { id: string } }) {
  if (!supabase || !isUuid(params.id)) notFound();
  const { data: p } = await supabase.from("products").select(PRODUCT_SELECT).eq("id", params.id).eq("is_active", true).maybeSingle<ProductRow>();
  if (!p) notFound();

  const [rel, rev, cat] = await Promise.all([
    supabase.from("products").select(PRODUCT_SELECT).eq("is_active", true).eq("category_id", p.category_id).neq("id", p.id).order("sold_count", { ascending: false }).limit(4).returns<ProductRow[]>(),
    supabase.from("reviews").select("id,rating,comment,created_at").eq("product_id", p.id).order("created_at", { ascending: false }).limit(5).returns<Review[]>(),
    supabase.from("categories").select("name,slug").eq("id", p.category_id).maybeSingle<{ name: string; slug: string }>()
  ]);

  const fp = finalPrice(p);
  const closed = p.stores ? !p.stores.is_open : false;
  const reason = p.stock < 1 ? "Stok habis." : closed ? "Toko sedang tutup." : undefined;
  const urls = [...p.product_images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary)).map((i) => i.url);

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-brand-deep/70">
          <Link href="/products" className="hover:text-brand">Produk</Link><ChevronRight size={14} />
          {cat.data && <><Link href={`/products?category=${cat.data.slug}`} className="hover:text-brand">{cat.data.name}</Link><ChevronRight size={14} /></>}
          <span className="font-semibold text-brand-deep">{p.name}</span>
        </nav>

        <div className="mt-6 grid gap-10 md:grid-cols-2">
          <Gallery urls={urls} alt={p.name} />
          <div>
            <h1 className="font-display text-4xl font-extrabold leading-tight text-brand-deep">{p.name}</h1>
            <p className="mt-2 flex items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1"><Star size={15} className="fill-promo text-promo" />{Number(p.rating_avg).toFixed(1)}</span>
              <span className="text-brand-deep/60">{p.sold_count} terjual</span>
              <span className={p.stock > 0 ? "font-semibold text-brand" : "font-semibold text-red-600"}>{p.stock > 0 ? `Stok ${p.stock} ${p.unit}` : "Habis"}</span>
            </p>
            <div className="mt-5">
              {p.discount_percent > 0 && <p className="text-sm text-brand-deep/50 line-through">{rupiah(p.price)}</p>}
              <p className="text-3xl font-bold text-brand-dark">{rupiah(fp)}<span className="text-base font-normal text-brand-deep/60"> / {p.unit}</span>
                {p.discount_percent > 0 && <span className="ml-3 rounded-full bg-promo px-2.5 py-0.5 align-middle text-sm font-bold text-white">-{p.discount_percent}%</span>}</p>
            </div>
            <p className="mt-5 max-w-prose leading-relaxed text-brand-deep/80">{p.description || "Belum ada deskripsi."}</p>
            <div className="mt-6"><PurchasePanel productId={p.id} stock={p.stock} disabled={p.stock < 1 || closed} reason={reason} /></div>

            {p.stores && (
              <div className="mt-8 flex items-center gap-4 rounded-2xl bg-cream/60 p-4">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-dark text-cream"><Store size={22} /></span>
                <div className="flex-1">
                  <p className="font-bold">{p.stores.name}</p>
                  <p className="flex items-center gap-1 text-sm text-brand-deep/70"><MapPin size={13} />{p.stores.market_name ?? "Surabaya"}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${p.stores.is_open ? "bg-brand-soft text-brand-dark" : "bg-red-100 text-red-700"}`}>{p.stores.is_open ? "Buka" : "Tutup"}</span>
              </div>
            )}
          </div>
        </div>

        <section className="mt-14">
          <h2 className="font-display text-2xl font-bold">Ulasan pembeli</h2>
          {(rev.data ?? []).length === 0 ? <p className="mt-3 text-sm text-brand-deep/70">Belum ada ulasan.</p> : (
            <ul className="mt-4 space-y-3">
              {(rev.data ?? []).map((r) => (
                <li key={r.id} className="rounded-2xl bg-cream/60 p-4 text-sm">
                  <span className="inline-flex items-center gap-1 font-semibold"><Star size={14} className="fill-promo text-promo" />{r.rating}/5</span>
                  <span className="ml-3 text-brand-deep/50">{new Date(r.created_at).toLocaleDateString("id-ID")}</span>
                  {r.comment && <p className="mt-1">{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>

        {(rel.data ?? []).length > 0 && (
          <section className="mt-14">
            <h2 className="font-display text-2xl font-bold">Produk serupa</h2>
            <ul className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">{(rel.data ?? []).map((r) => <ProductCard key={r.id} p={r} />)}</ul>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
