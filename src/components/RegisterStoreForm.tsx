"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { friendlyError } from "@/lib/orders";
import { Field } from "./AuthShell";

export function RegisterStoreForm() {
  const router = useRouter();
  const { refreshProfile } = useAuth();
  const [f, setF] = useState({ name: "", market: "", address: "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    if (!supabase) return setErr("Database belum terhubung.");
    if (f.name.trim().length < 3) return setErr("Nama toko minimal 3 karakter.");
    if (f.address.trim().length < 8) return setErr("Alamat toko minimal 8 karakter.");
    setBusy(true);
    const { error } = await supabase.rpc("register_store", { p_name: f.name, p_market: f.market, p_address: f.address });
    if (error) { setBusy(false); return setErr(friendlyError(error.message)); }
    await refreshProfile();
    router.replace("/seller"); router.refresh();
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="font-display text-3xl font-bold">Daftarkan toko Anda</h1>
      <p className="mt-2 text-sm text-brand-deep/70">Jual dagangan pasar Anda di SWK-hub. Toko akan ditinjau dan diverifikasi admin sebelum tampil di marketplace.</p>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4 rounded-3xl bg-white p-6 ring-1 ring-brand/10">
        <Field label="Nama toko" value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Field label="Nama pasar (opsional)" placeholder="mis. Pasar Keputran" value={f.market} maxLength={80} onChange={(e) => setF({ ...f, market: e.target.value })} />
        <Field label="Alamat toko / lapak" value={f.address} maxLength={250} onChange={(e) => setF({ ...f, address: e.target.value })} />
        {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3 font-bold text-white hover:bg-brand-dark disabled:opacity-60">{busy && <Loader2 size={18} className="animate-spin" />}Daftarkan toko</button>
      </form>
    </div>
  );
}
