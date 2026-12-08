"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/** Wishlist disimpan di perangkat (localStorage). Tidak butuh tabel baru; tidak ikut berpindah antar perangkat. */
const KEY = "swk_wishlist";
type Ctx = { ids: string[]; has: (id: string) => boolean; toggle: (id: string) => boolean };
const WishCtx = createContext<Ctx>({ ids: [], has: () => false, toggle: () => false });
export const useWishlist = () => useContext(WishCtx);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); if (Array.isArray(v)) setIds(v.filter((x) => typeof x === "string")); } catch { /* abaikan */ } }, []);
  const toggle = useCallback((id: string) => {
    let added = false;
    setIds((cur) => {
      added = !cur.includes(id);
      const next = added ? [...cur, id] : cur.filter((x) => x !== id);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* abaikan */ }
      return next;
    });
    return added;
  }, []);
  const value = useMemo(() => ({ ids, has: (id: string) => ids.includes(id), toggle }), [ids, toggle]);
  return <WishCtx.Provider value={value}>{children}</WishCtx.Provider>;
}
