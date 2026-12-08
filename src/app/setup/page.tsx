import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SetupCheck } from "@/components/SetupCheck";

export const metadata = { title: "Cek koneksi database | SWK-hub" };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-12">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-dark">Pengaturan</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">Cek koneksi database</h1>
        <p className="mt-2 text-sm text-brand-deep/65">Halaman ini memeriksa apakah situs sudah tersambung ke Supabase sehingga login dan data produk berfungsi.</p>
        <SetupCheck />
      </main>
      <Footer />
    </>
  );
}
