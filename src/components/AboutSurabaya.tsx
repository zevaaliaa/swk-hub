import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SurabayaEmblem } from "./Logo";
import { TuguPahlawan } from "./TuguPahlawan";

export function AboutSurabaya() {
  return (
    <section id="tentang" className="scroll-mt-32 px-4 pb-14 pt-4">
      <div className="mx-auto grid max-w-7xl overflow-hidden rounded-[28px] bg-brand-dark text-white md:grid-cols-[1.3fr_1fr]">
        <div className="p-8 sm:p-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#86E0B4]">Proudly Serving Surabaya</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-4xl">Pasar Lokal, Pelayanan Digital.</h2>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/75">SWK-hub menghubungkan pedagang pasar tradisional Surabaya dengan warga yang ingin belanja praktis. Setiap pesanan membantu pedagang lokal tetap berjualan, dan diantar oleh driver dari kota yang sama.</p>
          <div className="mt-7 flex flex-wrap items-center gap-6">
            <Link href="/tentang" className="inline-flex items-center gap-2 rounded-md bg-white px-6 py-3 text-xs font-bold uppercase tracking-wider text-brand-dark transition hover:bg-brand-soft">Kenali SWK-hub <ArrowRight size={14} /></Link>
            <div className="flex items-center gap-3 border-l border-white/20 pl-6">
              <SurabayaEmblem height={52} light />
              <p className="text-[11px] leading-snug text-white/60">Melayani<br />Kota Surabaya</p>
            </div>
          </div>
        </div>
        <div className="relative hidden items-end justify-center bg-[#0F4524] md:flex">
          <TuguPahlawan className="h-[320px] w-auto translate-y-4 text-[#86E0B4]/80" />
        </div>
      </div>
    </section>
  );
}
