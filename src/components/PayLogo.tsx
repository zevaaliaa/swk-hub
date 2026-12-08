"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Logo penyedia pembayaran. Pakai berkas RESMI dari brand/Midtrans di public/payments/<kode>.svg
 * (unduh dari press kit / aset resmi tiap penyedia). Bila berkas belum ada, tampil nama teks netral,
 * bukan logo tiruan.
 */
export const PAY_BRANDS: Record<string, string> = {
  qris: "QRIS", gopay: "GoPay", shopeepay: "ShopeePay", dana: "DANA", ovo: "OVO", linkaja: "LinkAja",
  bca: "BCA", bni: "BNI", bri: "BRI", mandiri: "Mandiri", permata: "Permata",
  visa: "Visa", mastercard: "Mastercard", alfamart: "Alfamart", indomaret: "Indomaret"
};

export function PayLogo({ code }: { code: string }) {
  const [ok, setOk] = useState(true);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => { const el = ref.current; if (el && el.complete && el.naturalWidth === 0) setOk(false); }, []);
  const name = PAY_BRANDS[code] ?? code;
  return (
    <span className="grid h-8 min-w-[3.25rem] place-items-center rounded-md border border-black/[0.07] bg-white px-2">
      {ok
        // eslint-disable-next-line @next/next/no-img-element
        ? <img ref={ref} src={`/payments/${code}.svg`} alt={name} height={18} className="h-[18px] w-auto max-w-[56px] object-contain" onError={() => setOk(false)} />
        : <span className="text-[10px] font-extrabold tracking-wide text-brand-deep/70">{name}</span>}
    </span>
  );
}
