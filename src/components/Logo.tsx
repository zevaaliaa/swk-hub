"use client";
import { useEffect, useRef, useState } from "react";
/**
 * Logo SWK-hub: tanda keranjang belanja dengan huruf G (berkas logo dari pemilik, divektorkan agar tajam di semua ukuran).
 * Lambang resmi Kota Surabaya dipasang terpisah lewat <SurabayaEmblem />.
 */
type Variant = "color" | "light" | "dark";
const D = "M42.4 1.3 L38.6 3.1 L35.5 5.4 L33.0 7.9 L30.2 11.8 L27.2 18.4 L26.2 25.7 L25.3 27.1 L6.3 27.6 L3.1 28.8 L1.5 30.7 L0.6 32.8 L0.0 36.0 L0.1 40.4 L0.9 45.1 L2.6 70.7 L4.5 89.1 L5.8 107.9 L6.3 110.2 L7.5 112.5 L9.3 114.7 L12.4 116.5 L15.3 117.4 L83.0 117.9 L87.3 117.0 L91.6 114.4 L93.5 111.4 L94.1 109.5 L95.7 86.6 L97.4 70.7 L97.1 69.3 L96.1 68.5 L35.3 68.5 L34.3 69.4 L34.2 70.9 L35.0 80.6 L35.8 82.3 L38.1 82.8 L74.1 83.1 L75.3 84.0 L75.6 84.7 L74.9 92.7 L74.2 93.5 L73.2 93.7 L27.2 93.7 L25.9 93.4 L25.3 92.6 L23.8 73.9 L22.3 61.5 L22.3 59.5 L23.4 58.5 L96.6 58.5 L97.9 58.1 L98.7 56.4 L100.0 37.1 L98.5 31.8 L96.2 28.9 L92.0 27.3 L74.7 27.1 L73.9 26.1 L72.7 17.8 L71.1 14.0 L67.5 8.5 L63.8 4.9 L57.8 1.3 L53.3 0.1 L48.2 0.0ZM33.7 24.6 L35.2 18.8 L36.7 16.0 L39.7 12.5 L43.2 10.0 L45.7 9.0 L52.1 8.6 L56.8 10.0 L60.0 12.3 L62.3 14.7 L65.0 19.4 L66.2 23.3 L66.4 26.1 L65.8 26.9 L65.0 27.2 L35.0 27.2 L33.7 26.1Z";

export function LogoMark({ size = 40, variant = "color" }: { size?: number; variant?: Variant }) {
  const tile = variant === "light" ? "#FFFFFF" : variant === "dark" ? "#17251D" : "#226923";
  const ink = variant === "light" ? "#226923" : "#FFFFFF";
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect width="48" height="48" rx="12" fill={tile} />
      <g transform="translate(9 6.3) scale(0.3)"><path fill={ink} fillRule="evenodd" d={D} /></g>
    </svg>
  );
}

/** Logo horizontal (navbar/footer). */
export function Logo({ light = false, size = 42 }: { light?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} variant={light ? "light" : "color"} />
      <span className="leading-none">
        <span className={`block font-display text-[1.35rem] font-extrabold tracking-tight ${light ? "text-white" : "text-brand-dark"}`}>
          SWK<span className={light ? "text-[#86E0B4]" : "text-brand"}>-hub</span>
        </span>
        <span className={`mt-1 block text-[9px] font-bold uppercase tracking-[0.22em] ${light ? "text-white/60" : "text-brand-deep/50"}`}>Surabaya Market</span>
      </span>
    </span>
  );
}

/** Logo vertikal / utama. */
export function LogoStacked({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex flex-col items-center gap-2">
      <LogoMark size={64} variant={light ? "light" : "color"} />
      <span className={`font-display text-2xl font-extrabold tracking-tight ${light ? "text-white" : "text-brand-dark"}`}>SWK<span className={light ? "text-[#86E0B4]" : "text-brand"}>-hub</span></span>
    </span>
  );
}

/**
 * Lambang resmi Kota Surabaya. TIDAK digambar ulang.
 * Taruh berkas resmi di public/images/lambang-surabaya.png (dari surabaya.go.id).
 */
export function SurabayaEmblem({ height = 64, light = false }: { height?: number; light?: boolean }) {
  const [ok, setOk] = useState(true);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => { const el = ref.current; if (el && el.complete && el.naturalWidth === 0) setOk(false); }, []);
  if (!ok) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={ref} src="/images/lambang-surabaya.png" alt="Lambang Kota Surabaya" style={{ height, width: "auto" }}
      className={light ? "drop-shadow-sm" : ""} onError={() => setOk(false)} />
  );
}
