"use client";
import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Baris kartu yang bisa digeser dengan tombol panah (seperti ‹ › pada referensi). */
export function ScrollRow({ children, label }: { children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const go = (d: number) => ref.current?.scrollBy({ left: d * Math.max(240, (ref.current.clientWidth ?? 0) * 0.8), behavior: "smooth" });
  return (
    <div className="min-w-0">
      <ul ref={ref} aria-label={label} className="-mx-1 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-1 pb-10 pt-16 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{children}</ul>
      <div className="flex items-center gap-2">
        <button onClick={() => go(-1)} aria-label="Sebelumnya" className="grid h-10 w-10 place-items-center rounded-full border border-black/10 bg-white text-brand-deep transition hover:border-brand hover:text-brand-dark"><ChevronLeft size={18} /></button>
        <button onClick={() => go(1)} aria-label="Berikutnya" className="grid h-10 w-10 place-items-center rounded-full border border-black/10 bg-white text-brand-deep transition hover:border-brand hover:text-brand-dark"><ChevronRight size={18} /></button>
      </div>
    </div>
  );
}
