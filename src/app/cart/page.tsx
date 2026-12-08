"use client";
import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, Loader2, Minus, Plus, ShoppingBasket, Store, Trash2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Stepper } from "@/components/Stepper";
import { ProductImage } from "@/components/ProductImage";
import { useAuth } from "@/lib/auth";
import { useCart, type CartLine } from "@/lib/cart";
import { useToast } from "@/lib/toast";
import { rupiah } from "@/lib/format";
import { finalPrice, primaryImage } from "@/lib/types";

function Line({ l }: { l: CartLine }) {
  const { setQty, setNote, remove } = useCart();
  const toast = useToast();
  const [note, setNoteText] = useState(l.note ?? "");
  const p = l.products;
  const act = async (fn: Promise<string | null>) => { const e = await fn; if (e) toast("err", e); };

  if (!p || !p.is_active) return (
    <li className="flex items-center justify-between gap-3 rounded-2xl bg-red-50 p-4 text-sm">
      <span className="flex items-center gap-2 text-red-700"><AlertTriangle size={16} />Produk ini sudah tidak tersedia.</span>
      <button onClick={() => act(remove(l.id))} className="font-semibold underline">Hapus</button>
    </li>
  );
  const over = l.quantity > p.stock;
  return (
    <li className="flex gap-4 rounded-2xl bg-white p-4 ring-1 ring-brand/10">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl"><ProductImage url={primaryImage(p.product_images)} alt={p.name} /></div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link href={`/products/${l.product_id}`} className="font-semibold hover:text-brand">{p.name}</Link>
            <p className="text-sm text-brand-deep/70">{rupiah(finalPrice(p))} / {p.unit}</p>
          </div>
          <button onClick={() => act(remove(l.id))} aria-label={`Hapus ${p.name}`} className="grid h-9 w-9 place-items-center rounded-full text-brand-deep/60 hover:bg-red-50 hover:text-red-600"><Trash2 size={17} /></button>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center rounded-full border border-brand/30">
            <button onClick={() => act(setQty(l.id, l.quantity - 1))} disabled={l.quantity <= 1} aria-label="Kurangi" className="grid h-9 w-9 place-items-center disabled:opacity-40"><Minus size={14} /></button>
            <span className="w-8 text-center text-sm font-bold">{l.quantity}</span>
            <button onClick={() => act(setQty(l.id, l.quantity + 1))} disabled={l.quantity >= p.stock} aria-label="Tambah" className="grid h-9 w-9 place-items-center disabled:opacity-40"><Plus size={14} /></button>
          </div>
          <p className="font-bold text-brand-dark">{rupiah(finalPrice(p) * l.quantity)}</p>
        </div>
        {over && <p className="mt-2 text-xs font-semibold text-red-600">Stok tersisa {p.stock}. Kurangi jumlah.</p>}
        <input value={note} onChange={(e) => setNoteText(e.target.value)} onBlur={() => note !== (l.note ?? "") && act(setNote(l.id, note))}
          maxLength={200} aria-label={`Catatan untuk penjual: ${p.name}`} placeholder="Catatan untuk penjual (mis. pilih yang matang)"
          className="mt-3 w-full rounded-xl border border-brand/15 bg-cream/40 px-3 py-2 text-sm outline-none focus:border-brand" />
      </div>
    </li>
  );
}

export default function CartPage() {
  const { user, loading: authLoading } = useAuth();
  const { lines, subtotal, count, loading } = useCart();

  const groups = new Map<string, { name: string; lines: CartLine[] }>();
  lines.forEach((l) => {
    const sid = l.products?.stores?.id ?? "x";
    if (!groups.has(sid)) groups.set(sid, { name: l.products?.stores?.name ?? "Toko lokal", lines: [] });
    groups.get(sid)!.lines.push(l);
  });
  const isBad = (l: CartLine) => !l.products || !l.products.is_active || l.quantity > l.products.stock;

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <Stepper current={0} />
        <h1 className="mt-8 font-display text-3xl font-extrabold text-brand-deep">Keranjang belanja</h1>
        {authLoading || (user && loading && lines.length === 0) ? (
          <p className="mt-10 flex items-center gap-2 text-brand-deep/70"><Loader2 className="animate-spin" size={18} />Memuat keranjang...</p>
        ) : !user ? (
          <div className="mt-10 rounded-2xl bg-cream/60 p-10 text-center">
            <p className="font-semibold">Login untuk melihat keranjang Anda.</p>
            <Link href="/login?next=/cart" className="mt-4 inline-block rounded-full bg-brand px-6 py-2.5 font-semibold text-white">Login</Link>
          </div>
        ) : lines.length === 0 ? (
          <div className="mt-10 grid place-items-center rounded-2xl bg-cream/60 py-16 text-center">
            <ShoppingBasket size={44} className="text-brand-dark/50" />
            <p className="mt-3 font-semibold">Keranjang masih kosong.</p>
            <Link href="/products" className="mt-4 rounded-full bg-promo px-6 py-2.5 font-bold text-white hover:bg-promo-dark">Mulai belanja</Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
            <div className="space-y-8">
              {[...groups.entries()].map(([sid, g]) => (
                <section key={sid}>
                  <h2 className="mb-3 flex items-center gap-2 font-bold"><Store size={18} className="text-brand" />{g.name}</h2>
                  <ul className="space-y-3">{g.lines.map((l) => <Line key={l.id} l={l} />)}</ul>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream/60 p-4">
                    <p className="text-sm">Subtotal toko: <b>{rupiah(g.lines.reduce((n, l) => n + (l.products ? finalPrice(l.products) * l.quantity : 0), 0))}</b></p>
                    {sid !== "x" && !g.lines.some(isBad) ? (
                      <Link href={`/checkout?store=${sid}`} className="rounded-full bg-promo px-6 py-2.5 text-sm font-bold text-white hover:bg-promo-dark">Checkout toko ini</Link>
                    ) : (
                      <span className="text-xs font-semibold text-red-600">Perbaiki item bermasalah terlebih dahulu.</span>
                    )}
                  </div>
                </section>
              ))}
            </div>
            <aside className="h-fit rounded-2xl bg-cream/60 p-5 lg:sticky lg:top-28">
              <h2 className="font-bold">Ringkasan</h2>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><dt>Subtotal ({count} barang)</dt><dd className="font-semibold">{rupiah(subtotal)}</dd></div>
                <div className="flex justify-between text-brand-deep/60"><dt>Ongkir &amp; voucher</dt><dd>Saat checkout</dd></div>
              </dl>
              <p className="mt-4 text-xs text-brand-deep/70">Checkout dilakukan per toko, karena tiap toko menyiapkan dan mengirim pesanannya sendiri.</p>
              <p className="mt-2 text-xs text-brand-deep/60">Ongkir dan voucher dihitung server di halaman checkout.</p>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
