import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ProductRow } from "@/lib/types";
import { RoundProductCard } from "./RoundProductCard";
import { ScrollRow } from "./ScrollRow";

/** Perkenalan sayuran pilihan: kartu berfoto bundar yang bisa digeser (kiri) + teks pengantar (kanan), mengikuti referensi. */
export function FeaturedVeg({ items }: { items: ProductRow[] }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16">
      <div className="grid items-center gap-10 lg:grid-cols-[1.35fr_1fr]">
        <ScrollRow label="Sayuran pilihan">
          {items.map((p) => <RoundProductCard key={p.id} p={p} />)}
        </ScrollRow>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-dark">Sayuran pilihan</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-tight text-brand-deep sm:text-[2.4rem]">Kenali sayuran segar dari lapak langganan Anda</h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-brand-deep/65">Tomat merah, terong ungu, jagung manis, kembang kol, sampai bumbu dapur. Dipilih pedagang pasar sejak pagi, ditimbang langsung, lalu diantar ke rumah Anda.</p>
          <Link href="/products?category=sayuran" className="mt-6 inline-flex items-center gap-2 border-b-2 border-brand-deep pb-1 text-sm font-bold text-brand-deep transition hover:border-brand hover:text-brand-dark">Lihat semua sayuran <ArrowRight size={15} /></Link>
        </div>
      </div>
    </section>
  );
}
