"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useSeller } from "@/lib/seller";
import { useToast } from "@/lib/toast";
import { rupiah } from "@/lib/format";
import { primaryImage } from "@/lib/types";
import { removeImageByUrl } from "@/lib/upload";
import { ConfirmModal } from "./ConfirmModal";
import { ProductImage } from "./ProductImage";

type Row = { id: string; name: string; price: number; unit: string; stock: number; discount_percent: number; is_active: boolean; product_images: { url: string; is_primary: boolean }[] };

export function SellerProducts() {
  const { store } = useSeller();
  const toast = useToast();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [del, setDel] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.from("products").select("id,name,price,unit,stock,discount_percent,is_active,product_images(url,is_primary)").eq("store_id", store.id).order("created_at", { ascending: false }).returns<Row[]>();
    setRows(data ?? []);
  }, [store.id]);
  useEffect(() => { load(); }, [load]);

  const patch = async (id: string, values: { stock?: number; is_active?: boolean }) => {
    if (!supabase) return;
    const { error } = await supabase.from("products").update(values).eq("id", id);
    if (error) toast("err", "Gagal menyimpan perubahan."); else load();
  };
  const remove = async () => {
    if (!supabase || !del) return;
    setBusy(true);
    const { error } = await supabase.from("products").delete().eq("id", del.id);
    setBusy(false);
    if (error) {
      // Produk yang pernah dipesan tidak bisa dihapus (riwayat pesanan); sarankan nonaktifkan.
      toast("err", "Produk ini ada di riwayat pesanan sehingga tidak bisa dihapus. Nonaktifkan saja."); setDel(null); return;
    }
    await Promise.all(del.product_images.map((i) => removeImageByUrl(i.url)));
    setDel(null); toast("ok", "Produk dihapus."); load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Produk</h1>
        <Link href="/seller/products/new" className="flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark"><Plus size={16} />Tambah produk</Link>
      </div>
      {rows === null ? <p className="flex items-center gap-2 text-brand-deep/70"><Loader2 className="animate-spin" size={18} />Memuat...</p>
        : rows.length === 0 ? <p className="rounded-2xl bg-cream/60 p-10 text-center font-semibold">Belum ada produk. Tambahkan produk pertama Anda.</p>
        : (
          <ul className="space-y-3">
            {rows.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-brand/10">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl"><ProductImage url={primaryImage(p.product_images)} alt={p.name} /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.name}</p>
                  <p className="text-sm text-brand-deep/70">{rupiah(p.price)} / {p.unit}{p.discount_percent > 0 && ` - diskon ${p.discount_percent}%`}</p>
                </div>
                <label className="text-xs font-semibold">Stok
                  <input type="number" min={0} max={100000} defaultValue={p.stock} key={p.id + p.stock}
                    onBlur={(e) => { const v = Math.floor(Number(e.target.value)); if (Number.isFinite(v) && v >= 0 && v !== p.stock) patch(p.id, { stock: v }); }}
                    className="ml-2 w-20 rounded-lg border border-brand/20 px-2 py-1 text-sm" />
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={p.is_active} onChange={(e) => patch(p.id, { is_active: e.target.checked })} className="accent-[#22A06B]" />Aktif</label>
                <Link href={`/seller/products/${p.id}`} aria-label={`Edit ${p.name}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-cream"><Pencil size={16} /></Link>
                <button onClick={() => setDel(p)} aria-label={`Hapus ${p.name}`} className="grid h-9 w-9 place-items-center rounded-full text-red-600 hover:bg-red-50"><Trash2 size={16} /></button>
              </li>
            ))}
          </ul>
        )}
      <ConfirmModal open={!!del} title="Hapus produk?" confirmLabel="Hapus" danger busy={busy} onConfirm={remove} onClose={() => setDel(null)}>
        <b>{del?.name}</b> akan dihapus permanen beserta fotonya.
      </ConfirmModal>
    </div>
  );
}
