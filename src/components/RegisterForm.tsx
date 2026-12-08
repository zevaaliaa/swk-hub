"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MailCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Field } from "./AuthShell";
import { authMessage } from "@/lib/authErrors";

export function RegisterForm({ next }: { next: string }) {
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [checkMail, setCheckMail] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = "Nama minimal 2 karakter.";
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Format email tidak valid.";
    if (f.phone && !/^(\+?62|0)8\d{7,12}$/.test(f.phone)) e.phone = "Gunakan nomor HP Indonesia, contoh 081234567890.";
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = "Minimal 8 karakter, mengandung huruf dan angka.";
    if (f.confirm !== f.password) e.confirm = "Konfirmasi password tidak sama.";
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setFormErr(null);
    if (!supabase) return setFormErr("Database belum terhubung.");
    if (!validate()) return;
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: f.email.trim(), password: f.password,
      options: { data: { full_name: f.name.trim(), phone: f.phone || undefined } }
    });
    setBusy(false);
    if (error) return setFormErr(authMessage(error, "register"));
    // Email sudah terdaftar + konfirmasi email aktif: Supabase membalas "sukses" tanpa identitas baru.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) return setFormErr("Email sudah terdaftar. Silakan login.");
    if (data.session) { router.push(next); router.refresh(); } else setCheckMail(true);
  };

  if (checkMail) return (
    <div className="text-center">
      <MailCheck size={44} className="mx-auto text-brand" />
      <p className="mt-3 font-semibold">Cek email Anda</p>
      <p className="mt-1 text-sm text-brand-deep/70">Kami mengirim tautan konfirmasi ke {f.email}. Setelah dikonfirmasi, silakan login.</p>
      <Link href="/login" className="mt-5 inline-block rounded-full bg-brand px-6 py-2.5 font-semibold text-white">Ke halaman login</Link>
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Nama lengkap" autoComplete="name" value={f.name} onChange={set("name")} error={errs.name} />
      <Field label="Email" type="email" autoComplete="email" value={f.email} onChange={set("email")} error={errs.email} />
      <Field label="Nomor HP (opsional)" type="tel" autoComplete="tel" value={f.phone} onChange={set("phone")} error={errs.phone} />
      <Field label="Password" type="password" autoComplete="new-password" value={f.password} onChange={set("password")} error={errs.password} />
      <Field label="Ulangi password" type="password" autoComplete="new-password" value={f.confirm} onChange={set("confirm")} error={errs.confirm} />
      {formErr && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{formErr}</p>}
      <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3 font-bold text-white hover:bg-brand-dark disabled:opacity-60">
        {busy && <Loader2 size={18} className="animate-spin" />} Buat akun
      </button>
      <p className="text-center text-sm">Sudah punya akun? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-brand-dark underline">Login</Link></p>
    </form>
  );
}
