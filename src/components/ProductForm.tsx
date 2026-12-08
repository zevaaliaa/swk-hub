"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Star, Trash2, Upload } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useSeller } from "@/lib/seller";
import { useToast } from "@/lib/toast";
import { removeImageByUrl, uploadImage } from "@/lib/upload";

const UNITS = ["kg", "gram", "ikat", "pcs", "liter", "pack"] as const;
type Img = { id?: string; url: string; is_primary: boolean };
const input = "mt-1 w-full rounded-xl border border-brand/20 bg-white px-3 py-2 text-sm font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";
const MAX_IMAGES = 5;

export function ProductForm({ productId }: { productId: string | null }) {
  const { store } = useSeller();
  const router = useRouter();
  const toast = useToast();
  const [cats, setCats] = useState<{ id: number; name: string }[]>([]);
  const [loaded, setLoaded] = useState(!productId);
  const [f, setF] = useState({ name: "", description: "", category_id: 0, price: "", unit: "kg", stock: "0", discount_percent: "0", is_active: true });
  const [images, setImages] = useState<Img[]>([]);
  const [removed, setRemoved] = useState<Img[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    const sb = supabase;
    sb.from("categories").select("id,name").order("sort_order").returns<{ id: number; name: string }[]>().then(({ data }) => {
      setCats(data ?? []);
      setF((v) => (v.category_id || !data?.[0] ? v : { ...v, category_id: data[0].id }));
    });
    if (productId) {
      sb.from("products").select("name,description,category_id,price,unit,stock,discount_percent,is_active,store_id,product_images(id,url,is_primary)").eq("id", productId).maybeSingle<{
        name: string; description: string | null; category_id: number; price: number; unit: string; stock: number; discount_percent: number; is_active: boolean; store_id: string; product_images: Img[];
      }>().then(({ data }) => {
        if (!data || data.store_id !== store.id) { setErr("Produk tidak ditemukan."); setLoaded(true); return; }
        setF({ name: data.name, description: data.description ?? "", category_id: data.category_id, price: String(data.price), unit: data.unit, stock: String(data.stock), discount_percent: String(data.discount_percent), is_active: data.is_active });
        setImages(data.product_images); setLoaded(true);
      });
    }
  }, [productId, store.id]);

  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    setUploading(true);
    for (const file of Array.from(files)) {
      if (images.length + 1 > MAX_IMAGES) { toast("err", `Maksimal ${MAX_IMAGES} foto.`); break; }
      const r = await uploadImage(store.id, file);
      if (r.error || !r.url) { toast("err", r.error ?? "Gagal mengunggah."); continue; }
      setImages((v) => [...v, { url: r.url!, is_primary: v.length === 0 }]);
    }
    setUploading(false);
  };
  const setPrimary = (url: string) => setImages((v) => v.map((i) => ({ ...i, is_primary: i.url === url })));
  const dropImage = (img: Img) => {
    setImages((v) => { const rest = v.filter((i) => i.url !== img.url); if (img.is_primary && rest[0]) rest[0] = { ...rest[0], is_primary: true }; return rest; });
    setRemoved((v) => [...v, img]);
  };

  const validate = () => {
    const price = Number(f.price), stock = Number(f.stock), disc = Number(f.discount_percent);
    if (f.name.trim().length < 3) return "Nama produk minimal 3 karakter.";
    if (!f.category_id) return "Pilih kategori.";
    if (!Number.isInteger(price) || price < 0 || price > 100_000_000) return "Harga harus bilangan bulat rupiah (0 - 100.000.000).";
    if (!Number.isInteger(stock) || stock < 0 || stock > 100000) return "Stok harus bilangan bulat 0 - 100.000.";
    if (!Number.isInteger(disc) || disc < 0 || disc > 90) return "Diskon 0 - 90 persen.";
    return null;
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    const v = validate(); if (v) return setErr(v);
    if (!supabase) return;
    setSaving(true);
    const row = { store_id: store.id, category_id: f.category_id, name: f.name.trim(), description: f.description.trim() || null, price: Number(f.price), unit: f.unit, stock: Number(f.stock), discount_percent: Number(f.discount_percent), is_active: f.is_active };
    let id = productId;
    if (id) {
      const { error } = await supabase.from("products").update(row).eq("id", id);
      if (error) { setSaving(false); return setErr("Gagal menyimpan produk."); }
    } else {
      const { data, error } = await supabase.from("products").insert(row).select("id").single<{ id: string }>();
      if (error || !data) { setSaving(false); return setErr("Gagal menyimpan produk."); }
      id = data.id;
    }
    // Sinkronkan foto: hapus yang dibuang, tambah yang baru, atur foto utama.
    const gone = removed.filter((i) => i.id);
    if (gone.length) await supabase.from("product_images").delete().in("id", gone.map((i) => i.id!));
    await Promise.all(removed.map((i) => removeImageByUrl(i.url)));
    const fresh = images.filter((i) => !i.id).map((i) => ({ product_id: id!, url: i.url, is_primary: i.is_primary }));
    if (fresh.length) await supabase.from("product_images").insert(fresh);
    for (const i of images.filter((x) => x.id)) await supabase.from("product_images").update({ is_primary: i.is_primary }).eq("id", i.id!);
    setSaving(false);
    toast("ok", "Produk disimpan.");
    router.push("/seller/products"); router.refresh();
  };

  if (!loaded) return <p className="flex items-center gap-2 text-brand-deep/70"><Loader2 className="animate-spin" size={18} />Memuat...</p>;
  return (
    <form onSubmit={save} noValidate className="max-w-2xl space-y-5">
      <h1 className="font-display text-3xl font-bold">{productId ? "Edit produk" : "Tambah produk"}</h1>
      <label className="block text-sm font-semibold">Nama produk<input className={input} value={f.name} maxLength={100} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label className="block text-sm font-semibold">Deskripsi<textarea className={input} rows={3} maxLength={1000} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Kategori
          <select className={input} value={f.category_id} onChange={(e) => setF({ ...f, category_id: Number(e.target.value) })}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </label>
        <label className="block text-sm font-semibold">Satuan
          <select className={input} value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select>
        </label>
        <label className="block text-sm font-semibold">Harga per satuan (Rp)<input className={input} inputMode="numeric" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value.replace(/\D/g, "") })} /></label>
        <label className="block text-sm font-semibold">Stok<input className={input} inputMode="numeric" value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value.replace(/\D/g, "") })} /></label>
        <label className="block text-sm font-semibold">Diskon (%)<input className={input} inputMode="numeric" value={f.discount_percent} onChange={(e) => setF({ ...f, discount_percent: e.target.value.replace(/\D/g, "") })} /></label>
        <label className="flex items-center gap-2 pt-6 text-sm font-semibold"><input type="checkbox" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} className="accent-[#22A06B]" />Tampilkan di marketplace</label>
      </div>

      <section>
        <p className="text-sm font-semibold">Foto produk (maks. {MAX_IMAGES}, JPG/PNG/WebP, 2 MB)</p>
        <ul className="mt-2 flex flex-wrap gap-3">
          {images.map((i) => (
            <li key={i.url} className={`relative h-24 w-24 overflow-hidden rounded-xl ring-2 ${i.is_primary ? "ring-brand" : "ring-transparent"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.url} alt="Foto produk" className="h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-white/90 p-1">
                <button type="button" onClick={() => setPrimary(i.url)} aria-label="Jadikan foto utama" className={i.is_primary ? "text-promo" : "text-brand-deep/50"}><Star size={16} fill={i.is_primary ? "currentColor" : "none"} /></button>
                <button type="button" onClick={() => dropImage(i)} aria-label="Hapus foto" className="text-red-600"><Trash2 size={16} /></button>
              </div>
            </li>
          ))}
          {images.length < MAX_IMAGES && (
            <li><label className="grid h-24 w-24 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-brand/40 text-xs font-semibold text-brand-dark hover:bg-brand-soft">
              {uploading ? <Loader2 className="animate-spin" size={20} /> : <span className="grid place-items-center gap-1"><Upload size={18} />Unggah</span>}
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden disabled={uploading} onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
            </label></li>
          )}
        </ul>
      </section>

      {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
      <div className="flex gap-3">
        <button disabled={saving || uploading} className="flex items-center gap-2 rounded-full bg-brand px-6 py-2.5 font-bold text-white hover:bg-brand-dark disabled:opacity-60">{saving && <Loader2 size={16} className="animate-spin" />}Simpan</button>
        <Link href="/seller/products" className="rounded-full border border-brand/30 px-6 py-2.5 font-semibold">Batal</Link>
      </div>
    </form>
  );
}
