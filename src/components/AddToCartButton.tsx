"use client";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Plus, ShoppingBasket } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useToast } from "@/lib/toast";

type Props = { productId: string; qty?: number; disabled?: boolean; label?: string; full?: boolean; preview?: boolean };

export function AddToCartButton({ productId, qty = 1, disabled, label, full, preview }: Props) {
  const { user, loading: authLoading } = useAuth();
  const { add } = useCart();
  const toast = useToast();
  const router = useRouter();
  const path = usePathname();
  const [busy, setBusy] = useState(false);

  const click = async () => {
    if (preview) { toast("err", "Ini contoh tampilan. Produk asli bisa dibeli setelah database terhubung."); return; }
    if (!user) { toast("err", "Login dulu untuk mulai belanja."); router.push(`/login?next=${encodeURIComponent(path)}`); return; }
    setBusy(true);
    const err = await add(productId, qty);
    setBusy(false);
    toast(err ? "err" : "ok", err ?? "Ditambahkan ke keranjang.");
  };

  const off = disabled || busy || authLoading;
  return full ? (
    <button onClick={click} disabled={off} className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-promo px-6 py-3 font-bold text-white transition hover:bg-promo-dark disabled:cursor-not-allowed disabled:opacity-50">
      {busy ? <Loader2 size={18} className="animate-spin" /> : <ShoppingBasket size={18} />} {label ?? "Tambah ke keranjang"}
    </button>
  ) : (
    <button onClick={click} disabled={off} aria-label="Tambah ke keranjang" className="grid h-9 w-9 place-items-center rounded-full bg-brand text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40">
      {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={18} />}
    </button>
  );
}
