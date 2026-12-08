"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import { useAuth } from "./auth";
import { finalPrice } from "./types";

export type CartLine = {
  id: string; product_id: string; quantity: number; note: string | null;
  products: {
    name: string; price: number; unit: string; stock: number; discount_percent: number; is_active: boolean;
    stores: { id: string; name: string } | null;
    product_images: { url: string; is_primary: boolean }[];
  } | null;
};

type Ctx = {
  lines: CartLine[]; count: number; subtotal: number; loading: boolean; refresh: () => Promise<void>;
  add: (productId: string, qty?: number) => Promise<string | null>;
  setQty: (lineId: string, qty: number) => Promise<string | null>;
  setNote: (lineId: string, note: string) => Promise<string | null>;
  remove: (lineId: string) => Promise<string | null>;
};
const CartCtx = createContext<Ctx | null>(null);
export const useCart = () => { const c = useContext(CartCtx); if (!c) throw new Error("CartProvider hilang"); return c; };

const ERR: Record<string, string> = {
  not_authenticated: "Silakan login terlebih dahulu.",
  out_of_stock: "Stok produk habis.",
  product_unavailable: "Produk sudah tidak tersedia.",
  invalid_quantity: "Jumlah tidak valid."
};
const msg = (m: string) => ERR[Object.keys(ERR).find((k) => m.includes(k)) ?? ""] ?? "Terjadi kesalahan. Coba lagi.";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!supabase || !user) { setLines([]); return; }
    setLoading(true);
    const { data } = await supabase.from("cart_items")
      .select("id,product_id,quantity,note,products(name,price,unit,stock,discount_percent,is_active,stores(id,name),product_images(url,is_primary))")
      .returns<CartLine[]>();
    setLines(data ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await p;
    if (error) return msg(error.message);
    await load();
    return null;
  };

  const value = useMemo<Ctx>(() => ({
    lines, loading, refresh: load,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal: lines.reduce((n, l) => n + (l.products ? finalPrice(l.products) * l.quantity : 0), 0),
    add: async (id, qty = 1) => (supabase ? run(supabase.rpc("add_to_cart", { p_product_id: id, p_qty: qty })) : "Database belum terhubung."),
    setQty: async (id, qty) => {
      const l = lines.find((x) => x.id === id);
      const max = l?.products?.stock ?? 1;
      const q = Math.max(1, Math.min(qty, max));
      return supabase ? run(supabase.from("cart_items").update({ quantity: q }).eq("id", id)) : "Database belum terhubung.";
    },
    setNote: async (id, note) => (supabase ? run(supabase.from("cart_items").update({ note: note.trim().slice(0, 200) || null }).eq("id", id)) : "Database belum terhubung."),
    remove: async (id) => (supabase ? run(supabase.from("cart_items").delete().eq("id", id)) : "Database belum terhubung.")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [lines, loading, load]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}
