import { Check } from "lucide-react";

const steps = ["Keranjang", "Pengiriman", "Pembayaran", "Pesanan Berhasil"];

/** current: 0-3 (indeks langkah aktif). */
export function Stepper({ current }: { current: number }) {
  return (
    <ol className="mx-auto flex max-w-2xl items-center" aria-label="Tahapan pesanan">
      {steps.map((s, i) => {
        const done = i < current; const active = i === current;
        return (
          <li key={s} className="flex flex-1 items-center last:flex-none" aria-current={active ? "step" : undefined}>
            <span className="flex flex-col items-center gap-1.5">
              <span className={`grid h-8 w-8 place-items-center rounded-full text-xs font-bold transition ${done ? "bg-brand text-white" : active ? "bg-brand-dark text-white ring-4 ring-brand-soft" : "bg-[#ECEFEA] text-brand-deep/50"}`}>{done ? <Check size={15} /> : i + 1}</span>
              <span className={`hidden text-[11px] font-semibold sm:block ${active || done ? "text-brand-deep" : "text-brand-deep/45"}`}>{s}</span>
            </span>
            {i < steps.length - 1 && <span className={`mx-2 mb-5 h-0.5 flex-1 rounded sm:mb-6 ${i < current ? "bg-brand" : "bg-[#E3E8E1]"}`} />}
          </li>
        );
      })}
    </ol>
  );
}
