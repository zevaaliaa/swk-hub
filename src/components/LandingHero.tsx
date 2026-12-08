"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Beef, Fish, Flame, Leaf, Truck } from "lucide-react";
import { ChainImg } from "./ChainImg";
import { LeafSprig, ProducePlate } from "./ProduceArt";

const phrases = ["Belanja Segar Setiap Hari.", "Produk Pasar Langsung ke Rumah.", "Dukung Pedagang Lokal Surabaya.", "Belanja Mudah, Harga Bersahabat."];
const quick = [{ icon: Leaf, label: "Sayuran", slug: "sayuran" }, { icon: Flame, label: "Cabai & Bumbu", slug: "cabai-bumbu" }, { icon: Beef, label: "Daging & Ayam", slug: "ayam" }, { icon: Fish, label: "Ikan & Seafood", slug: "ikan-seafood" }];

export function LandingHero() {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((v) => (v + 1) % phrases.length), 3200); return () => clearInterval(t); }, []);
  return (
    <section className="relative mx-auto max-w-7xl overflow-hidden px-4 pb-10 pt-8 md:pt-14">
      <div className="grid items-center gap-10 md:grid-cols-[1fr_1.05fr]">
        <div className="relative z-10">
          <p className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-dark"><Truck size={13} />Pasar lokal Surabaya, antar ke rumah</p>
          <h1 className="mt-5 font-display text-[2.7rem] font-extrabold leading-[1.04] tracking-tight text-brand-deep sm:text-6xl lg:text-[4.4rem]">Bahan Segar<br />Dari Pasar<br /><span className="text-brand">Menunggu Anda</span></h1>
          <div className="mt-5 h-7 overflow-hidden text-base font-bold text-brand-dark" aria-live="polite">
            <AnimatePresence mode="wait"><motion.p key={i} initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -22, opacity: 0 }} transition={{ duration: 0.35 }}>{phrases[i]}</motion.p></AnimatePresence>
          </div>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-brand-deep/65">Pesan sayur, bumbu, daging, ikan, dan sembako langsung dari pedagang pasar tradisional Surabaya. Pilih, bayar, lalu pantau driver sampai di depan pintu.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/products" className="group inline-flex items-center gap-4 rounded-full bg-brand-deep py-3 pl-8 pr-3 text-sm font-bold text-white transition hover:bg-brand-dark">Lihat Produk <span className="grid h-9 w-9 place-items-center rounded-full bg-white/15 transition group-hover:translate-x-0.5"><ArrowRight size={16} /></span></Link>
            <Link href="/tentang" className="rounded-full border border-brand-deep/20 px-7 py-3.5 text-sm font-bold text-brand-deep transition hover:border-brand-deep">Tentang SWK-hub</Link>
          </div>
          <ul className="mt-9 flex gap-3">
            {quick.map(({ icon: I, label, slug }) => (
              <li key={slug}><Link href={`/products?category=${slug}`} aria-label={label} title={label} className="grid h-12 w-12 place-items-center rounded-full border border-black/10 bg-white text-brand-deep shadow-sm transition hover:-translate-y-0.5 hover:border-brand hover:text-brand-dark hover:shadow-md"><I size={20} strokeWidth={1.7} /></Link></li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-[600px] md:max-w-none lg:translate-x-[2%] lg:scale-[1.04]">
          <LeafSprig className="absolute -left-2 top-[6%] z-20 h-24 w-20 -rotate-12 sm:h-32 sm:w-28" />
          <LeafSprig flip className="absolute -bottom-2 right-[4%] z-20 h-20 w-16 rotate-12 sm:h-28 sm:w-24" />
          <motion.div animate={{ y: [0, -10, 0], rotate: [0, 1.5, 0] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }} className="absolute inset-[3%] overflow-hidden rounded-full shadow-[0_40px_70px_-30px_rgba(20,83,45,0.55)]">
            <ChainImg priority srcs={["/images/hero.jpg"]} alt="Sayur dan bahan pasar segar" className="h-full w-full rounded-full object-cover ring-[10px] ring-white" fallback={<ProducePlate variant="veg" className="h-full w-full" />} />
          </motion.div>
          <div className="absolute bottom-[9%] left-[1%] z-30 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-xl ring-1 ring-black/5">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-brand text-white"><Truck size={18} /></span>
            <span className="text-xs"><b className="block text-sm">Diantar driver lokal</b><span className="text-brand-deep/55">Pantau di peta</span></span>
          </div>
        </div>
      </div>
    </section>
  );
}
