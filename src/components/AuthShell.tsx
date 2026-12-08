import Link from "next/link";
import { Navbar } from "./Navbar";
import { LogoMark } from "./Logo";
import { isSupabaseConfigured } from "@/lib/supabase";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="mx-auto grid max-w-5xl overflow-hidden px-4 py-10 md:grid-cols-2 md:py-16">
        <aside className="hidden flex-col justify-between rounded-l-3xl bg-brand-dark p-10 text-cream md:flex">
          <LogoMark size={56} />
          <div>
            <p className="font-display text-3xl font-extrabold leading-tight">Pasar Lokal,<br />Pelayanan Digital.</p>
            <p className="mt-3 text-sm text-cream/70">Proudly serving Surabaya.</p>
          </div>
        </aside>
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-brand/10 md:rounded-l-none md:p-10">
          <h1 className="font-display text-3xl font-bold text-brand-deep">{title}</h1>
          <p className="mt-1 text-sm text-brand-deep/70">{subtitle}</p>
          {!isSupabaseConfigured && (
            <p className="mt-4 rounded-xl border border-promo/40 bg-cream p-3 text-sm">Database belum terhubung. Isi <code>.env.local</code> lalu restart server, atau buka <Link href="/setup" className="font-bold text-brand-dark underline">halaman /setup</Link> untuk panduan.</p>
          )}
          <div className="mt-6">{children}</div>
        </section>
      </main>
    </>
  );
}

export function Field({ label, error, ...props }: { label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input {...props} aria-invalid={!!error} className="mt-1 w-full rounded-xl border border-brand/20 bg-white px-4 py-2.5 font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" />
      {error && <span className="mt-1 block text-xs font-normal text-red-600">{error}</span>}
    </label>
  );
}
