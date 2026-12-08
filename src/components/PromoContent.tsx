import Link from "next/link";
import { ArrowRight, BadgePercent, Clock, ShoppingBasket } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { PRODUCT_SELECT, finalPrice, primaryImage, type ProductRow } from "@/lib/types";
import { PREVIEW } from "@/lib/preview";
import { CATEGORIES } from "@/lib/categories";
import { rupiah } from "@/lib/format";
import { Countdown } from "./Countdown";
import { ProductImage } from "./ProductImage";
import { AddToCartButton } from "./AddToCartButton";
import { RoundProductCard } from "./RoundProductCard";
import { ChainImg } from "./ChainImg";
import { ProducePlate } from "./ProduceArt";
import { ScrollRow } from "./ScrollRow";

const PHOTO = /tomat|terong|kentang|jagung|kembang kol|bawang merah|bawang bombay|jahe|pisang|jeruk|apel|mangga|semangka|melon|nanas|anggur|alpukat/i;

async function load(): Promise<{ rows: ProductRow[]; preview: boolean }> {
  const fromPreview = () => ({ rows: PREVIEW.filter((p) => p.discount_percent > 0), preview: true });
  if (!supabase) return fromPreview();
  const { data } = await supabase.from("products").select(PRODUCT_SELECT).eq("is_active", true).gt("stock", 0).gt("discount_percent", 0).order("discount_percent", { ascending: false }).limit(150).returns<ProductRow[]>();
  return data && data.length > 0 ? { rows: data, preview: false } : fromPreview();
}

/** Halaman Promo: spanduk + hitung mundur, tiga diskon terbesar, lalu baris geser per kategori (bukan daftar produk biasa). */
export async function PromoContent() {
  const { rows, preview } = await load();
  const sorted = [...rows].sort((a, b) => b.discount_percent - a.discount_percent);
  const top = [...sorted.filter((p) => PHOTO.test(p.name)), ...sorted.filter((p) => !PHOTO.test(p.name))].slice(0, 3);
  const max = sorted[0]?.discount_percent ?? 0;
  const groups = CATEGORIES.map((c, i) => ({ c, items: sorted.filter((p) => p.category_id === i + 1) })).filter((g) => g.items.length > 0);

  return (
    <main>
      <section className="mx-auto max-w-7xl px-4 pt-8">
        <div className="relative overflow-hidden rounded-[36px] bg-brand-dark px-7 py-12 text-white sm:px-14 sm:py-16">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -right-16 top-1/2 hidden h-[430px] w-[430px] -translate-y-1/2 lg:block xl:-right-6">
            <ChainImg srcs={["/images/tentang.jpg"]} alt="" className="h-full w-full rounded-full object-cover ring-[10px] ring-white/90" fallback={<ProducePlate variant="chili" className="h-full w-full" />} />
            <span className="absolute -left-4 top-6 grid h-24 w-24 -rotate-6 place-items-center rounded-full bg-red-600 text-center font-display text-3xl font-extrabold leading-none text-white shadow-xl ring-4 ring-white/90">-{max}%</span>
          </div>
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-200"><BadgePercent size={14} />Promo hari ini</p>
          <h1 className="mt-5 max-w-2xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">Diskon sampai <span className="text-emerald-300">{max}%</span><br />untuk bahan dapur Anda</h1>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/70">Harga turun, bahan tetap segar langsung dari lapak pasar Surabaya. Promo berganti setiap hari, jadi amankan keranjang Anda sebelum waktunya habis.</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
            <div><p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/60"><Clock size={13} />Berakhir dalam</p><Countdown /></div>
            <span className="h-10 w-px bg-white/15" aria-hidden="true" />
            <p className="text-sm text-white/75"><b className="block font-display text-3xl font-extrabold text-white">{rows.length}</b>produk diskon</p>
          </div>
        </div>
      </section>

      {preview && <div className="mx-auto mt-6 max-w-7xl px-4"><p className="rounded-xl border border-promo/40 bg-amber-50 px-4 py-3 text-xs text-brand-deep/80"><b>Contoh tampilan.</b> Database belum berisi produk, jadi ini hanya pratinjau dan tidak bisa dibeli. Buka /setup untuk panduan.</p></div>}

      {top.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-14">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-brand-deep">Diskon terbesar</h2>
          <p className="mt-1 text-sm text-brand-deep/60">Tiga penawaran dengan potongan harga paling tinggi hari ini.</p>
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {top.map((p, i) => {
              const demo = p.id.startsWith("demo-");
              return (
                <li key={p.id} className="group relative overflow-hidden rounded-[28px] bg-white ring-1 ring-black/[0.06] transition hover:shadow-[0_24px_50px_-28px_rgba(20,83,45,0.5)]">
                  <Link href={demo ? "/promo" : `/products/${p.id}`} className="relative block aspect-square overflow-hidden bg-brand-soft" aria-label={p.name}>
                    <div className="h-full w-full transition duration-500 group-hover:scale-[1.04]"><ProductImage url={primaryImage(p.product_images)} alt={p.name} /></div>
                    <span className="absolute left-4 top-4 rounded-xl bg-red-600 px-3 py-1.5 font-display text-xl font-extrabold text-white shadow-lg">-{p.discount_percent}%</span>
                    {i === 0 && <span className="absolute right-4 top-4 rounded-full bg-white/95 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-brand-dark shadow">Terbaik</span>}
                  </Link>
                  <div className="p-5">
                    <p className="text-xs font-medium text-brand-deep/55">{p.stores?.name ?? "Pedagang pasar"}</p>
                    <h3 className="mt-1 text-xl font-extrabold leading-tight">{p.name}</h3>
                    <div className="mt-4 flex items-end justify-between">
                      <div><p className="text-2xl font-extrabold text-red-600">{rupiah(finalPrice(p))}<span className="text-xs font-medium text-brand-deep/50"> /{p.unit}</span></p><p className="text-sm text-brand-deep/45 line-through">{rupiah(p.price)}</p></div>
                      <AddToCartButton productId={p.id} disabled={p.stock < 1} preview={demo} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {groups.map(({ c, items }, idx) => (
        <section key={c.slug} className={`py-10 ${idx % 2 === 0 ? "bg-[#F6F8F4]" : ""}`}>
          <div className="mx-auto max-w-7xl px-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-full bg-white text-brand-dark shadow-sm ring-1 ring-black/5"><c.icon size={20} strokeWidth={1.7} /></span><div><h2 className="font-display text-2xl font-extrabold tracking-tight text-brand-deep">{c.name}</h2><p className="text-xs text-brand-deep/55">{items.length} produk diskon</p></div></div>
              <Link href={`/products?category=${c.slug}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-dark hover:underline">Lihat kategori <ArrowRight size={14} /></Link>
            </div>
            <ScrollRow label={`Promo ${c.name}`}>{items.map((p) => <RoundProductCard key={p.id} p={p} />)}</ScrollRow>
          </div>
        </section>
      ))}

      {groups.length === 0 && <section className="mx-auto max-w-7xl px-4 py-20 text-center"><ShoppingBasket className="mx-auto text-brand-deep/30" size={44} /><p className="mt-4 font-bold">Belum ada promo hari ini.</p><Link href="/products" className="mt-4 inline-block rounded-full bg-brand-deep px-6 py-2.5 text-sm font-bold text-white">Lihat semua produk</Link></section>}
    </main>
  );
}
