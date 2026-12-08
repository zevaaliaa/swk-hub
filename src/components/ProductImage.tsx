"use client";
import { Apple, Beef, Drumstick, Egg, Fish, Flame, Leaf, Milk, Package, Wheat, type LucideIcon } from "lucide-react";
import { ChainImg } from "./ChainImg";
import { KEYS, productSrcs } from "@/lib/photos";

const ICON: Record<string, LucideIcon> = { cabai: Flame, bawang: Flame, sayur: Leaf, tomat: Apple, wortel: Leaf, ayam: Drumstick, daging: Beef, udang: Fish, ikan: Fish, telur: Egg, beras: Wheat, pisang: Apple, jeruk: Apple, buah: Apple, susu: Milk };
/** Warna latar + ikon per jenis bahan, dipakai bila foto belum tersedia (tidak pernah tampil kotak abu-abu kosong). */
const TONE: Record<string, string> = {
  cabai: "from-red-100 to-red-50 text-red-500", bawang: "from-fuchsia-100 to-pink-50 text-fuchsia-600", sayur: "from-emerald-100 to-green-50 text-emerald-600", tomat: "from-red-100 to-orange-50 text-red-500",
  wortel: "from-orange-100 to-amber-50 text-orange-500", ayam: "from-amber-100 to-orange-50 text-amber-600", daging: "from-rose-100 to-red-50 text-rose-600", udang: "from-orange-100 to-rose-50 text-orange-500",
  ikan: "from-sky-100 to-cyan-50 text-sky-600", telur: "from-yellow-100 to-amber-50 text-amber-500", beras: "from-yellow-100 to-stone-50 text-yellow-600", pisang: "from-yellow-100 to-lime-50 text-yellow-600",
  jeruk: "from-orange-100 to-yellow-50 text-orange-500", buah: "from-lime-100 to-green-50 text-lime-600", susu: "from-sky-50 to-white text-sky-500"
};

export function ProductImage({ url, alt }: { url: string | null; alt: string }) {
  const k = KEYS.find(([r]) => r.test(alt));
  const I = (k && ICON[k[1]]) || Package;
  const tone = (k && TONE[k[1]]) || "from-brand-soft to-white text-brand-dark/50";
  return (
    <ChainImg srcs={productSrcs(url, alt)} alt={alt} className="h-full w-full object-cover"
      fallback={<div className={`grid h-full w-full place-items-center bg-gradient-to-br ${tone}`}><I className="h-1/2 w-1/2 max-h-14 max-w-14" strokeWidth={1.3} /></div>} />
  );
}
