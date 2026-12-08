"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useWishlist } from "@/lib/wishlist";
import { PRODUCT_SELECT, type ProductRow } from "@/lib/types";
import { ProductCard } from "./ProductCard";
import { PREVIEW } from "@/lib/preview";

export function WishlistClient() {
  const { ids } = useWishlist();
  const [rows, setRows] = useState<ProductRow[] | null>(null);
  const key = ids.join(",");
  useEffect(() => {
    const demo = PREVIEW.filter((p) => ids.includes(p.id));
    const real = ids.filter((i) => !i.startsWith("demo-"));
    if (!supabase || real.length === 0) { setRows(demo); return; }
    supabase.from("products").select(PRODUCT_SELECT).in("id", real).eq("is_active", true).returns<ProductRow[]>().then(({ data }) => setRows([...(data ?? []), ...demo]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (rows === null) return <p className="mt-8 flex items-center gap-2 text-sm text-brand-deep/60"><Loader2 size={16} className="animate-spin" />Memuat...</p>;
  if (rows.length === 0) return (
    <div className="mt-8 grid place-items-center rounded-3xl bg-[#F6F8F4] py-16 text-center">
      <Heart size={36} className="text-brand-dark/40" />
      <p className="mt-3 font-bold">Wishlist masih kosong</p>
      <Link href="/products" className="mt-4 rounded-md bg-brand px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-dark">Cari produk</Link>
    </div>
  );
  return <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">{rows.map((p) => <ProductCard key={p.id} p={p} />)}</ul>;
}
