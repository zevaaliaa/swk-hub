"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { friendlyError } from "@/lib/orders";
import { Field } from "./AuthShell";
import { LogoMark } from "./Logo";

const VEHICLES = [{ key: "motor", label: "Motor" }, { key: "mobil", label: "Mobil" }, { key: "sepeda", label: "Sepeda" }];

export function RegisterDriverForm() {
  const router = useRouter();
  const { refreshProfile } = useAuth();
  const [f, setF] = useState({ vehicle: "motor", plate: "", license: "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    if (!supabase) return setErr("Database belum terhubung.");
    setBusy(true);
    const { error } = await supabase.rpc("register_driver", { p_vehicle: f.vehicle, p_plate: f.plate, p_license: f.license });
    if (error) { setBusy(false); return setErr(friendlyError(error.message)); }
    await refreshProfile();
    router.replace("/driver"); router.refresh();
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <Link href="/" aria-label="SWK-hub"><LogoMark size={44} /></Link>
      <h1 className="mt-4 font-display text-3xl font-bold">Jadi driver SWK-hub</h1>
      <p className="mt-2 text-sm text-brand-deep/70">Antar pesanan dari pasar lokal Surabaya ke rumah pelanggan. Akun akan diverifikasi admin sebelum Anda bisa menerima pesanan.</p>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4 rounded-3xl bg-white p-6 ring-1 ring-brand/10">
        <fieldset>
          <legend className="text-sm font-semibold">Kendaraan</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {VEHICLES.map((v) => (
              <label key={v.key} className={`cursor-pointer rounded-xl py-3 text-center text-sm font-semibold ring-1 ${f.vehicle === v.key ? "bg-brand-soft ring-brand" : "ring-brand/15"}`}>
                <input type="radio" name="vehicle" className="sr-only" checked={f.vehicle === v.key} onChange={() => setF({ ...f, vehicle: v.key })} />{v.label}
              </label>
            ))}
          </div>
        </fieldset>
        {f.vehicle !== "sepeda" && (
          <>
            <Field label="Plat nomor" placeholder="L 1234 AB" value={f.plate} maxLength={12} onChange={(e) => setF({ ...f, plate: e.target.value })} />
            <Field label="Nomor SIM" inputMode="numeric" placeholder="12 digit angka" value={f.license} maxLength={16} onChange={(e) => setF({ ...f, license: e.target.value })} />
          </>
        )}
        {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3 font-bold text-white hover:bg-brand-dark disabled:opacity-60">{busy && <Loader2 size={18} className="animate-spin" />}Daftar sebagai driver</button>
      </form>
    </div>
  );
}
