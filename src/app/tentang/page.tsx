import Link from "next/link";
import { ArrowRight, BadgeCheck, HeartHandshake, MapPinned, Search, ShoppingBasket, Store, Truck, Users, Wallet } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SurabayaEmblem } from "@/components/Logo";
import { TuguPahlawan } from "@/components/TuguPahlawan";

export const metadata = { title: "Tentang Kami | SWK-hub", description: "SWK-hub menghubungkan pedagang pasar tradisional Surabaya dengan warga yang ingin belanja bahan mentah segar secara digital." };

const steps = [
  { icon: Search, t: "Pilih bahan", d: "Cari sayur, daging, ikan, bumbu, dan sembako dari lapak pasar di sekitar Anda." },
  { icon: Store, t: "Pedagang menyiapkan", d: "Pedagang pasar menerima pesanan, menimbang, dan mengemas bahan segar." },
  { icon: Truck, t: "Driver mengantar", d: "Driver lokal mengambil pesanan dan mengantar. Anda bisa memantau di peta." },
  { icon: Wallet, t: "Bayar aman", d: "Bayar lewat QRIS, e-wallet, transfer bank, kartu, gerai retail, atau tunai ke driver." }
];
const values = [
  { icon: HeartHandshake, t: "Berpihak pada pedagang lokal", d: "Pedagang pasar tetap berjualan dengan harga pasar dan menjangkau pembeli yang tidak sempat datang ke pasar." },
  { icon: BadgeCheck, t: "Toko terverifikasi", d: "Setiap toko diperiksa sebelum tampil, supaya Anda belanja dari penjual yang jelas." },
  { icon: MapPinned, t: "Dekat dan transparan", d: "Ongkir dihitung dari jarak toko ke alamat Anda, dan posisi driver tampil langsung dari perangkat driver." },
  { icon: Users, t: "Tumbuh bersama warga", d: "Driver, penjual, dan pembeli berasal dari kota yang sama, sehingga manfaatnya berputar di Surabaya." }
];
const faq = [
  ["Apakah harga sama dengan di pasar?", "Harga ditetapkan masing-masing pedagang dan mengikuti harga pasar. Ongkos kirim dan voucher dihitung saat checkout."],
  ["Bagaimana jika bahan yang datang tidak segar?", "Hubungi penjual atau driver lewat halaman pesanan. Ketentuan pengembalian dana ada di Pusat Bantuan."],
  ["Apakah semua metode pembayaran tersedia?", "Metode online diproses Midtrans dan tampil sesuai yang aktif untuk toko. COD tersedia bila penjual mengizinkan."],
  ["Bagaimana cara berjualan atau menjadi driver?", "Daftar akun, lalu pilih Jual di SWK-hub atau Jadi driver. Tim akan memverifikasi sebelum Anda aktif."]
];

export default function TentangPage() {
  return (
    <>
      <Navbar />
      <main>
        <section className="mx-auto max-w-7xl px-4 pt-8">
          <div className="grid items-center gap-8 overflow-hidden rounded-[24px] bg-[#F1F3EE] p-8 sm:p-12 md:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-dark">Tentang SWK-hub</p>
              <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-brand-deep sm:text-5xl">Pasar tradisional, <span className="text-brand">kini di ujung jari.</span></h1>
              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-brand-deep/70">SWK-hub adalah marketplace bahan mentah yang menghubungkan pedagang pasar tradisional Surabaya dengan warga kota. Kami percaya belanja ke pasar tetap penting, dan teknologi cukup menjadi jembatannya.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/products" className="inline-flex items-center gap-2 rounded-md bg-brand px-7 py-3.5 text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:bg-brand-dark">Mulai Belanja <ArrowRight size={15} /></Link>
                <Link href="/seller/register" className="rounded-md border border-brand-deep/20 bg-white px-7 py-3.5 text-xs font-bold uppercase tracking-[0.12em] text-brand-deep transition hover:border-brand-dark">Jual di SWK-hub</Link>
              </div>
            </div>
            <div className="hidden justify-center md:flex"><TuguPahlawan className="h-72 w-auto text-brand-dark/70" /></div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-brand-deep md:text-3xl">Kenapa kami ada</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-brand-deep/70">Banyak warga Surabaya tidak sempat ke pasar pagi, sementara pedagang pasar sulit menjangkau pembeli yang beralih ke belanja digital. SWK-hub hadir untuk menutup jarak itu: bahan segar dari lapak yang sama, dipesan lewat ponsel, diantar driver dari kota yang sama.</p>
            <p className="mt-4 text-[15px] leading-relaxed text-brand-deep/70">Kami sengaja berfokus pada bahan mentah seperti sayur, bumbu, daging, ikan, telur, dan sembako, yaitu kebutuhan dapur yang paling dicari dari pasar.</p>
          </div>
          <dl className="grid grid-cols-2 gap-4 self-start">
            {[["10", "kategori bahan mentah"], ["120+", "produk dari pasar"], ["8", "pasar tradisional"], ["1", "kota: Surabaya"]].map(([n, l]) => (
              <div key={l} className="rounded-2xl bg-[#F6F8F4] p-5"><dt className="font-display text-3xl font-extrabold text-brand-dark">{n}</dt><dd className="mt-1 text-xs font-semibold text-brand-deep/60">{l}</dd></div>
            ))}
          </dl>
        </section>

        <section className="bg-[#F6F8F4] py-16">
          <div className="mx-auto max-w-7xl px-4">
            <h2 className="font-display text-2xl font-extrabold text-brand-deep md:text-3xl">Cara kerja</h2>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map(({ icon: I, t, d }, i) => (
                <li key={t} className="rounded-2xl bg-white p-6 ring-1 ring-black/[0.06]">
                  <span className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-brand-dark"><I size={20} strokeWidth={1.7} /></span><span className="text-xs font-bold text-brand-deep/40">0{i + 1}</span></span>
                  <h3 className="mt-4 text-base font-extrabold">{t}</h3><p className="mt-1.5 text-sm leading-relaxed text-brand-deep/65">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16">
          <h2 className="font-display text-2xl font-extrabold text-brand-deep md:text-3xl">Nilai yang kami pegang</h2>
          <ul className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {values.map(({ icon: I, t, d }) => (
              <li key={t} className="flex gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-dark"><I size={22} strokeWidth={1.7} /></span><div><h3 className="font-extrabold">{t}</h3><p className="mt-1 text-sm leading-relaxed text-brand-deep/65">{d}</p></div></li>
            ))}
          </ul>
        </section>

        <section className="px-4 pb-16">
          <div className="mx-auto grid max-w-7xl items-center gap-6 overflow-hidden rounded-[24px] bg-brand-dark p-8 text-white sm:p-12 md:grid-cols-[1.6fr_1fr]">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#86E0B4]">Proudly Serving Surabaya</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight">Pasar Lokal, Pelayanan Digital.</h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/75">Dibangun untuk warga dan pedagang Kota Pahlawan.</p>
            </div>
            <div className="flex items-center gap-4 md:justify-end"><SurabayaEmblem height={72} light /><ShoppingBasket size={0} className="hidden" /></div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-20">
          <h2 className="font-display text-2xl font-extrabold text-brand-deep md:text-3xl">Pertanyaan umum</h2>
          <div className="mt-6 divide-y divide-black/[0.07] rounded-2xl ring-1 ring-black/[0.07]">
            {faq.map(([q, a]) => (
              <details key={q} className="group px-5 py-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold">{q}<span className="text-brand transition group-open:rotate-45">+</span></summary><p className="mt-2 text-sm leading-relaxed text-brand-deep/65">{a}</p></details>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
