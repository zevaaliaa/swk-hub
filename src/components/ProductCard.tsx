import Link from "next/link";
import { Star, Store } from "lucide-react";
import { rupiah } from "@/lib/format";
import { finalPrice, primaryImage, type ProductRow } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { AddToCartButton } from "./AddToCartButton";
import { WishlistButton } from "./WishlistButton";

export function ProductCard({ p }: { p: ProductRow }) {
  const fp = finalPrice(p);
  const closed = p.stores ? !p.stores.is_open : false;
  const soldOut = p.stock < 1;
  const demo = p.id.startsWith("demo-");
  const href = demo ? "/products" : `/products/${p.id}`;
  const low = !soldOut && p.stock <= 5;
  return (
    <li className="group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.06] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-12px_rgba(20,83,45,0.25)]">
      <div className="relative">
        <Link href={href} className="relative block aspect-[4/3] overflow-hidden bg-brand-soft/60" aria-label={p.name}>
          <div className="h-full w-full transition duration-500 group-hover:scale-[1.04]"><ProductImage url={primaryImage(p.product_images)} alt={p.name} /></div>
        </Link>
        {p.discount_percent > 0 && <span className="absolute left-0 top-3 rounded-r-md bg-red-600 px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-white shadow-sm">DISKON {p.discount_percent}%</span>}
        <WishlistButton productId={p.id} className="absolute right-2.5 top-2.5" />
      </div>
      <div className="flex flex-1 flex-col p-3.5">
        <p className="flex items-center gap-1 text-[11px] font-medium text-brand-deep/55"><Store size={11} />{p.stores?.name ?? "Toko lokal"}</p>
        <Link href={href} className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug hover:text-brand-dark">{p.name}</Link>
        <p className="mt-1.5 flex items-center gap-2 text-[11px]">
          <span className="inline-flex items-center gap-0.5 font-semibold"><Star size={12} className="fill-promo text-promo" />{Number(p.rating_avg).toFixed(1)}</span>
          <span className="text-brand-deep/30">|</span>
          <span className={soldOut ? "font-semibold text-red-600" : low ? "font-semibold text-promo-dark" : "text-brand-deep/60"}>{soldOut ? "Stok habis" : closed ? "Toko tutup" : low ? `Sisa ${p.stock}` : `Stok ${p.stock}`}</span>
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            <p className={`text-base font-extrabold ${p.discount_percent > 0 ? "text-red-600" : "text-brand-dark"}`}>{rupiah(fp)}<span className="text-[11px] font-medium text-brand-deep/55"> /{p.unit}</span></p>
            {p.discount_percent > 0 && <p className="text-[11px] text-brand-deep/45 line-through">{rupiah(p.price)}</p>}
          </div>
          <AddToCartButton productId={p.id} disabled={soldOut || closed} preview={demo} />
        </div>
      </div>
    </li>
  );
}
