"use client";
import { Heart } from "lucide-react";
import { useWishlist } from "@/lib/wishlist";
import { useToast } from "@/lib/toast";

export function WishlistButton({ productId, className = "" }: { productId: string; className?: string }) {
  const { has, toggle } = useWishlist();
  const toast = useToast();
  const on = has(productId);
  return (
    <button type="button" aria-pressed={on} aria-label={on ? "Hapus dari wishlist" : "Simpan ke wishlist"}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toast("ok", toggle(productId) ? "Disimpan ke wishlist." : "Dihapus dari wishlist."); }}
      className={`grid h-8 w-8 place-items-center rounded-full bg-white/90 text-brand-deep/60 shadow-sm ring-1 ring-black/5 transition hover:text-red-500 ${on ? "!text-red-500" : ""} ${className}`}>
      <Heart size={16} className={on ? "fill-red-500" : ""} />
    </button>
  );
}
