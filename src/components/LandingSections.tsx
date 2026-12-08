import Link from "next/link";
import { ArrowRight, BadgeCheck, Check, HeartHandshake, ShoppingBasket, Store, Truck, UserPlus, Wallet } from "lucide-react";
import { rupiah } from "@/lib/format";
import { finalPrice, primaryImage, type ProductRow } from "@/lib/types";
import { ChainImg } from "./ChainImg";
import { ProducePlate } from "./ProduceArt";
import { ProductImage } from "./ProductImage";
import { AddToCartButton } from "./AddToCartButton";

const uses = [
  { icon: Store, t: "Langsung dari pedagang pasar", d: "Sayur, cabai, daging, ikan, telur, dan sembako dari lapak pasar tradisional Surabaya." },
  { icon: Truck, t: "Diantar driver lokal", d: "Pesanan diambil driver dan diantar ke alamat Anda. Posisi driver terlihat di peta." },
  { icon: Wallet, t: "Bayar dengan cara yang Anda mau", d: "QRIS, e-wallet, transfer bank, kartu, gerai retail, atau tunai ke driver (COD)." },
  { icon: HeartHandshake, t: "Mendukung ekonomi lokal", d: "Setiap pesanan membantu pedagang dan driver dari kota yang sama tetap berpenghasilan." }
];

/** Tim pedagang + driver: judul dan teks di kiri, piring besar dengan label diskon merah di kanan (mengikuti referensi). */
export function WhatIsSwk() {
  return (
    <section className="bg-[#F6F8F4] py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-dark">Apa itu SWK-hub?</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-tight text-brand-deep sm:text-[2.4rem]">Pedagang pasar terpercaya dan driver lokal siap melayani Anda</h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-brand-deep/65">SWK-hub mempertemukan warga Surabaya dengan lapak pasar tradisional langganan mereka. Tidak perlu berangkat pagi, tidak perlu antre.</p>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2">
            {uses.map(({ icon: I, t, d }) => (
              <li key={t} className="flex gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-brand-dark shadow-sm ring-1 ring-black/5"><I size={19} strokeWidth={1.7} /></span><div><h3 className="text-sm font-extrabold">{t}</h3><p className="mt-0.5 text-[13px] leading-relaxed text-brand-deep/65">{d}</p></div></li>
            ))}
          </ul>
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-[480px]">
          <div className="absolute inset-0 overflow-hidden rounded-full shadow-[0_30px_60px_-25px_rgba(20,83,45,0.4)]">
            <ChainImg srcs={["/images/tentang.jpg"]} alt="Suasana pasar tradisional" className="h-full w-full rounded-full object-cover ring-[10px] ring-white" fallback={<ProducePlate variant="chili" className="h-full w-full" />} />
          </div>
          <div className="absolute -right-2 top-[4%] grid h-28 w-28 place-items-center rounded-full bg-red-600 text-center text-white shadow-xl ring-4 ring-white"><span><span className="block text-[10px] font-bold uppercase tracking-wider">Diskon s.d.</span><span className="block font-display text-3xl font-extrabold leading-none">30%</span></span></div>
        </div>
      </div>
    </section>
  );
}

const steps = [["Pesanan diterima toko", true], ["Pesanan sedang disiapkan", true], ["Driver menuju alamat Anda", false], ["Pesanan sampai", false]] as const;

/** Mockup dua layar ponsel (ilustrasi alur pesan dan pantau). */
export function PhoneShowcase({ items }: { items: ProductRow[] }) {
  const rows = items.slice(0, 3);
  return (
    <section className="mx-auto max-w-7xl px-4 py-20">
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_1fr]">
        <div className="flex justify-center gap-3 sm:gap-5">
          <div className="w-[150px] rounded-[30px] border-[6px] border-brand-deep bg-white p-3 shadow-2xl sm:w-[210px]">
            <p className="text-[11px] font-extrabold">Keranjang</p>
            <ul className="mt-3 space-y-2.5">
              {rows.map((p) => (
                <li key={p.id} className="flex items-center gap-2 rounded-xl bg-[#F6F8F4] p-2">
                  <span className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-white"><ProductImage url={primaryImage(p.product_images)} alt={p.name} /></span>
                  <span className="min-w-0 text-[10px] leading-tight"><b className="block truncate">{p.name}</b><span className="text-brand-deep/55">{rupiah(finalPrice(p))}</span></span>
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-full bg-brand-deep py-2 text-center text-[10px] font-bold text-white">Bayar Sekarang</div>
          </div>
          <div className="mt-10 w-[150px] rounded-[30px] border-[6px] border-brand-deep bg-white p-3 shadow-2xl sm:w-[210px]">
            <p className="text-[11px] font-extrabold">Lacak pesanan</p>
            <div className="mt-3 grid h-20 place-items-center rounded-xl bg-brand-soft text-brand-dark"><Truck size={26} strokeWidth={1.5} /></div>
            <ol className="mt-3 space-y-2">
              {steps.map(([s, done]) => (
                <li key={s} className="flex items-center gap-2 text-[10px] font-semibold"><span className={`grid h-4 w-4 place-items-center rounded-full ${done ? "bg-brand text-white" : "bg-[#E3E8E1]"}`}>{done && <Check size={10} />}</span><span className={done ? "" : "text-brand-deep/45"}>{s}</span></li>
              ))}
            </ol>
          </div>
        </div>
        <div>
          <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-brand-deep sm:text-[2.4rem]">Belanja dari ponsel, pantau sampai depan pintu</h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-brand-deep/65">Pilih bahan, bayar lewat Midtrans, lalu lihat status pesanan dan posisi driver langsung di peta. Semua dari browser di ponsel Anda, tanpa perlu memasang aplikasi.</p>
          <ul className="mt-6 space-y-2 text-sm font-semibold">
            {["Toko terverifikasi", "Ongkir dihitung dari jarak toko ke alamat Anda", "Status pembayaran dikonfirmasi server, bukan sekadar halaman sukses"].map((t) => <li key={t} className="flex items-center gap-2"><BadgeCheck size={16} className="text-brand" />{t}</li>)}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/products" className="flex items-center gap-3 rounded-xl bg-brand-deep px-5 py-2.5 text-white ring-1 ring-black transition hover:bg-brand-dark"><ShoppingBasket size={24} /><span className="leading-tight"><span className="block text-[10px] font-medium text-white/70">Mulai dari sini</span><span className="block text-sm font-bold">Belanja Sekarang</span></span></Link>
            <Link href="/register" className="flex items-center gap-3 rounded-xl bg-brand-deep px-5 py-2.5 text-white ring-1 ring-black transition hover:bg-brand-dark"><UserPlus size={24} /><span className="leading-tight"><span className="block text-[10px] font-medium text-white/70">Belum punya akun?</span><span className="block text-sm font-bold">Daftar Gratis</span></span></Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-16 pt-6">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-deep/55">Ayo mulai</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-5">
        <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-brand-deep sm:text-5xl">Siap belanja kebutuhan dapur hari ini?</h2>
        <span aria-hidden="true" className="hidden h-px min-w-[60px] flex-1 bg-brand-deep/20 lg:block" />
        <Link href="/products" className="inline-flex items-center gap-2 rounded-full bg-brand-deep px-8 py-3.5 text-sm font-bold text-white transition hover:bg-brand-dark">Belanja sekarang <ArrowRight size={16} /></Link>
      </div>
      <p className="mt-5 max-w-xl text-sm leading-relaxed text-brand-deep/60">Punya lapak di pasar? <Link href="/seller/register" className="font-bold text-brand-dark underline underline-offset-4">Jual di SWK-hub</Link>. Ingin menambah penghasilan? <Link href="/driver/register" className="font-bold text-brand-dark underline underline-offset-4">Jadi driver</Link>.</p>
    </section>
  );
}
