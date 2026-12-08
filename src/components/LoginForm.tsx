"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Field } from "./AuthShell";
import { authMessage } from "@/lib/authErrors";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!supabase) return setError("Database belum terhubung.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Format email tidak valid.");
    if (!password) return setError("Password wajib diisi.");
    setBusy(true);
    const { data, error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (err || !data.user) { setBusy(false); return setError(authMessage(err, "login")); }
    // Tanpa tujuan khusus (?next=), arahkan penjual/driver ke dashboard masing-masing.
    let dest = next;
    if (next === "/") {
      await supabase.rpc("ensure_profile");
      const { data: prof } = await supabase.from("users").select("role").eq("id", data.user.id).maybeSingle<{ role: string }>();
      if (prof?.role === "seller") dest = "/seller"; else if (prof?.role === "driver") dest = "/driver";
    }
    setBusy(false);
    router.push(dest);
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Field label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3 font-bold text-white hover:bg-brand-dark disabled:opacity-60">
        {busy && <Loader2 size={18} className="animate-spin" />} Masuk
      </button>
      <p className="text-center text-sm">Belum punya akun? <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-semibold text-brand-dark underline">Daftar</Link></p>
    </form>
  );
}
