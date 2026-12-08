"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart, LogOut, MapPin, Menu, Phone, ShoppingBasket, User, X } from "lucide-react";
import { Logo } from "./Logo";
import { SearchBox } from "./SearchBox";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useWishlist } from "@/lib/wishlist";

const links = [
  { href: "/products", label: "Semua Produk" },
  { href: "/promo", label: "Promo" },
  { href: "/tentang", label: "Tentang Kami" }
];

const badge = "absolute -right-1 -top-1 grid min-w-[18px] place-items-center rounded-full bg-promo px-1 text-[10px] font-bold leading-[18px] text-white";

/** Menu utama: tiap menu punya halaman sendiri (Home, Semua Produk, Promo, Tentang Kami). */
function NavLinks({ path }: { path: string }) {
  return (
    <ul className="mx-auto flex max-w-7xl gap-8 px-4 text-sm font-semibold">
      {links.map((l) => {
        const active = l.href === "/" ? path === "/" : path === l.href || path.startsWith(l.href + "/");
        return <li key={l.label}><Link href={l.href} aria-current={active ? "page" : undefined} className={`relative block py-2.5 transition hover:text-brand-dark ${active ? "text-brand-dark after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-brand" : "text-brand-deep/75"}`}>{l.label}</Link></li>;
      })}
    </ul>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, profile, loading, signOut } = useAuth();
  const { count } = useCart();
  const { ids } = useWishlist();
  const router = useRouter();
  const path = usePathname();
  const logout = async () => { await signOut(); setOpen(false); router.push("/"); router.refresh(); };
  const isSeller = profile?.role === "seller";
  const isDriver = profile?.role === "driver";
  const firstName = (profile?.full_name ?? user?.email ?? "").split(" ")[0];
  useEffect(() => { const f = () => setScrolled(window.scrollY > 4); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  useEffect(() => setOpen(false), [path]);

  return (
    <header className={`sticky top-0 z-50 border-b border-black/[0.06] bg-white transition-shadow ${scrolled ? "shadow-[0_6px_20px_-12px_rgba(23,37,29,0.25)]" : ""}`}>
      <div className="hidden border-b border-black/[0.05] text-[11px] text-brand-deep/70 sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5">
          <span className="flex items-center gap-1.5"><MapPin size={12} className="text-brand" />Dikirim ke <b className="font-semibold text-brand-deep">Surabaya, Jawa Timur</b></span>
          <span className="flex items-center gap-4">
            <Link href="/#bantuan" className="hover:text-brand-dark">Bantuan</Link>
            {!isSeller && !isDriver && <Link href={user ? "/seller/register" : "/register"} className="hover:text-brand-dark">Jual di SWK-hub</Link>}
            {!isSeller && !isDriver && <Link href={user ? "/driver/register" : "/register"} className="hover:text-brand-dark">Jadi driver</Link>}
            <span className="flex items-center gap-1.5"><Phone size={12} />Layanan pelanggan 07.00 - 21.00 WIB</span>
          </span>
        </div>
      </div>

      <nav className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 lg:gap-5" aria-label="Navigasi utama">
        <Link href="/" aria-label="SWK-hub beranda" className="shrink-0"><Logo /></Link>
        <SearchBox className="hidden flex-1 md:block" />
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Link href="/wishlist" aria-label={`Wishlist, ${ids.length} produk`} className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-brand-soft">
            <Heart size={20} />{ids.length > 0 && <span className={badge}>{ids.length}</span>}
          </Link>
          <Link href="/cart" aria-label={`Keranjang, ${count} barang`} className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-brand-soft">
            <ShoppingBasket size={20} />{count > 0 && <span className={badge}>{count > 99 ? "99+" : count}</span>}
          </Link>
          <div className="ml-1 hidden items-center gap-1 lg:flex">
            {loading ? null : user ? (
              <>
                <Link href="/orders" className="rounded-full px-3 py-2 text-sm font-semibold hover:bg-brand-soft">Pesanan</Link>
                {isDriver && <Link href="/driver" className="rounded-full px-3 py-2 text-sm font-semibold hover:bg-brand-soft">Dashboard driver</Link>}
                {isSeller && <Link href="/seller" className="rounded-full px-3 py-2 text-sm font-semibold hover:bg-brand-soft">Dashboard toko</Link>}
                <span className="flex items-center gap-2 rounded-full bg-brand-soft py-1 pl-1 pr-3 text-sm font-semibold"><span className="grid h-8 w-8 place-items-center rounded-full bg-brand-dark text-white"><User size={15} /></span><span className="max-w-[6rem] truncate">{firstName}</span></span>
                <button onClick={logout} aria-label="Keluar" className="grid h-10 w-10 place-items-center rounded-full hover:bg-brand-soft"><LogOut size={18} /></button>
              </>
            ) : (
              <>
                <Link href="/login" className="rounded-full px-4 py-2 text-sm font-semibold hover:bg-brand-soft">Masuk</Link>
                <Link href="/register" className="rounded-full bg-brand px-5 py-2 text-sm font-bold text-white transition hover:bg-brand-dark">Daftar</Link>
              </>
            )}
          </div>
          <button className="grid h-10 w-10 place-items-center lg:hidden" onClick={() => setOpen(!open)} aria-label="Buka menu" aria-expanded={open}>{open ? <X /> : <Menu />}</button>
        </div>
      </nav>

      <div className="hidden border-t border-black/[0.05] lg:block">
        <NavLinks path={path} />
      </div>

      {open && (
        <div className="max-h-[75vh] overflow-y-auto border-t border-black/[0.06] bg-white px-4 py-3 lg:hidden">
          <SearchBox className="mb-2 md:hidden" />
          {links.map((l) => <Link key={l.label} href={l.href} className="block border-b border-black/[0.04] py-3 text-sm font-semibold">{l.label}</Link>)}
          {user && (
            <>
              <Link href="/orders" className="block py-3 text-sm font-semibold">Pesanan saya</Link>
              {isDriver && <Link href="/driver" className="block py-3 text-sm font-semibold">Dashboard driver</Link>}
              {isSeller && <Link href="/seller" className="block py-3 text-sm font-semibold">Dashboard toko</Link>}
              {!isSeller && !isDriver && <Link href="/seller/register" className="block py-3 text-sm font-semibold">Jual di SWK-hub</Link>}
              {!isSeller && !isDriver && <Link href="/driver/register" className="block py-3 text-sm font-semibold">Jadi driver</Link>}
            </>
          )}
          <div className="mt-3 flex gap-2">
            {user ? <button onClick={logout} className="flex-1 rounded-full border border-brand/30 py-2.5 text-sm font-semibold">Keluar ({firstName})</button> : (
              <>
                <Link href="/login" className="flex-1 rounded-full border border-brand/30 py-2.5 text-center text-sm font-semibold">Masuk</Link>
                <Link href="/register" className="flex-1 rounded-full bg-brand py-2.5 text-center text-sm font-bold text-white">Daftar</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
