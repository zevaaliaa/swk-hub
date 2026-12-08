import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { primaryImage, type ProductRow } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { Countdown } from "./Countdown";

/** Ajakan promo yang ringkas (bukan daftar produk): daftar lengkap ada di halaman Promo. */
export function PromoStrip({ rows }: { rows: ProductRow[] }) {
  if (rows.length === 0) return null;
  const max = Math.max(...rows.map((r) => r.discount_percent));
  const pics = rows.slice(0, 3);
  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <div className="grid items-center gap-8 overflow-hidden rounded-[32px] bg-brand-dark px-7 py-10 text-white sm:px-12 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-300">Promo hari ini</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold leading-tight sm:text-4xl">Diskon sampai {max}% untuk bahan pilihan</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/70">Harga turun, bahan tetap segar. Berakhir dalam:</p>
          <div className="mt-4"><Countdown /></div>
          <Link href="/promo" className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-bold text-brand-deep transition hover:bg-brand-soft">Lihat semua promo <ArrowRight size={16} /></Link>
        </div>
        <ul className="flex justify-center">
          {pics.map((p, i) => (
            <li key={p.id} className={`relative h-36 w-36 overflow-hidden rounded-full bg-brand-soft ring-[5px] ring-brand-dark sm:h-44 sm:w-44 ${i ? "-ml-8" : ""}`} style={{ zIndex: 3 - i }}>
              <ProductImage url={primaryImage(p.product_images)} alt={p.name} />
              <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-extrabold">-{p.discount_percent}%</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
