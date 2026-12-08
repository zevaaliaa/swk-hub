"use client";
import { useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useSeller } from "@/lib/seller";
import { useToast } from "@/lib/toast";
import { removeImageByUrl, uploadImage } from "@/lib/upload";
import type { LatLng } from "@/lib/maps";
import { LocationPicker } from "./LocationPicker";

const input = "mt-1 w-full rounded-xl border border-brand/20 bg-white px-3 py-2 text-sm font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

export function StoreSettings() {
  const { store, reload } = useSeller();
  const toast = useToast();
  const [f, setF] = useState({ name: store.name, market_name: store.market_name ?? "", address: store.address ?? "", is_open: store.is_open, cod_enabled: store.cod_enabled });
  const [pin, setPin] = useState<LatLng | null>(store.lat != null && store.lng != null ? { lat: store.lat, lng: store.lng } : null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (f.name.trim().length < 3) return toast("err", "Nama toko minimal 3 karakter.");
    if (f.address.trim().length < 8) return toast("err", "Alamat toko minimal 8 karakter.");
    if (!pin) return toast("err", "Tandai lokasi toko di peta.");
    setSaving(true);
    const { error } = await supabase.from("stores").update({ lat: pin.lat, lng: pin.lng, name: f.name.trim(), market_name: f.market_name.trim() || null, address: f.address.trim(), is_open: f.is_open, cod_enabled: f.cod_enabled }).eq("id", store.id);
    setSaving(false);
    if (error) return toast("err", "Gagal menyimpan profil toko.");
    toast("ok", "Profil toko disimpan."); reload();
  };
  const logo = async (file: File | undefined) => {
    if (!file || !supabase) return;
    setUploading(true);
    const r = await uploadImage(store.id, file);
    if (r.error || !r.url) { setUploading(false); return toast("err", r.error ?? "Gagal mengunggah."); }
    const { error } = await supabase.from("stores").update({ logo_url: r.url }).eq("id", store.id);
    if (!error && store.logo_url) await removeImageByUrl(store.logo_url);
    setUploading(false);
    if (error) return toast("err", "Gagal menyimpan logo.");
    toast("ok", "Logo diperbarui."); reload();
  };

  return (
    <form onSubmit={save} noValidate className="max-w-xl space-y-5">
      <h1 className="font-display text-3xl font-bold">Profil toko</h1>
      <div className="flex items-center gap-4">
        <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-2xl bg-brand-soft text-xs text-brand-dark/60">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {store.logo_url ? <img src={store.logo_url} alt="Logo toko" className="h-full w-full object-cover" /> : "Logo"}
        </div>
        <label className="flex cursor-pointer items-center gap-2 rounded-full border border-brand/30 px-4 py-2 text-sm font-semibold hover:bg-brand-soft">
          {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}Unggah logo
          <input type="file" hidden accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(e) => { logo(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </div>
      <label className="block text-sm font-semibold">Nama toko<input className={input} value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label className="block text-sm font-semibold">Nama pasar<input className={input} value={f.market_name} maxLength={80} onChange={(e) => setF({ ...f, market_name: e.target.value })} /></label>
      <label className="block text-sm font-semibold">Alamat<textarea className={input} rows={2} maxLength={250} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></label>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={f.is_open} onChange={(e) => setF({ ...f, is_open: e.target.checked })} className="accent-[#22A06B]" />Toko buka (menerima pesanan)</label>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={f.cod_enabled} onChange={(e) => setF({ ...f, cod_enabled: e.target.checked })} className="accent-[#22A06B]" />Terima pembayaran COD</label>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Lokasi toko di peta (wajib)</legend>
        <p className="text-xs text-brand-deep/70">Dipakai untuk ongkir berdasarkan jarak dan sebagai titik jemput driver. Tandai tepat di lapak Anda.</p>
        <LocationPicker value={pin} onChange={setPin} />
      </fieldset>
      <p className="text-xs text-brand-deep/60">Status verifikasi toko diatur admin dan tidak bisa diubah dari sini.</p>
      <button disabled={saving} className="flex items-center gap-2 rounded-full bg-brand px-6 py-2.5 font-bold text-white hover:bg-brand-dark disabled:opacity-60">{saving && <Loader2 size={16} className="animate-spin" />}Simpan</button>
    </form>
  );
}
