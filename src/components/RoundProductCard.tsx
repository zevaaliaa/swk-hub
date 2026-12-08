import Link from "next/link";
import { rupiah } from "@/lib/format";
import { finalPrice, primaryImage, type ProductRow } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { AddToCartButton } from "./AddToCartButton";

/** Kartu produk dengan foto bundar yang menimpa tepi atas kartu (dipakai di beranda dan halaman Promo). */
export function RoundProductCard({ p }: { p: ProductRow }) {
  const demo = p.id.startsWith("demo-");
  return (
    <li className="relative w-[236px] shrink-0 snap-start rounded-[28px] bg-white px-5 pb-5 pt-[7.5rem] shadow-[0_18px_40px_-22px_rgba(23,37,29,0.35)] ring-1 ring-black/[0.05]">
      <Link href={demo ? "/products" : `/products/${p.id}`} className="absolute -top-12 left-1/2 block h-36 w-36 -translate-x-1/2 overflow-hidden rounded-full bg-brand-soft shadow-lg ring-[6px] ring-white" aria-label={p.name}><ProductImage url={primaryImage(p.product_images)} alt={p.name} /></Link>
      {p.discount_percent > 0 && <span className="absolute right-4 top-4 rounded-md bg-red-600 px-2 py-1 text-[11px] font-extrabold text-white">-{p.discount_percent}%</span>}
      <h3 className="text-center text-lg font-extrabold leading-tight">{p.name}</h3>
      <p className="mt-1 line-clamp-1 text-center text-xs text-brand-deep/55">{p.stores?.name ?? "Pedagang pasar"}</p>
      <div className="mt-4 flex items-end justify-between">
        <div>
          <p className={`text-lg font-extrabold ${p.discount_percent > 0 ? "text-red-600" : "text-brand-deep"}`}>{rupiah(finalPrice(p))}<span className="text-xs font-medium text-brand-deep/50"> /{p.unit}</span></p>
          {p.discount_percent > 0 && <p className="text-xs text-brand-deep/45 line-through">{rupiah(p.price)}</p>}
        </div>
        <AddToCartButton productId={p.id} disabled={p.stock < 1} preview={demo} />
      </div>
    </li>
  );
}
