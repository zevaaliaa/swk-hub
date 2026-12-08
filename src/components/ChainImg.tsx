"use client";
import { useEffect, useRef, useState } from "react";

/** Coba sumber gambar satu per satu; bila semua gagal, tampilkan fallback. Menangani error yang terjadi sebelum hidrasi. */
export function ChainImg({ srcs, alt, className = "", fallback, priority = false }: { srcs: string[]; alt: string; className?: string; fallback?: React.ReactNode; priority?: boolean }) {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => { const el = ref.current; if (el && el.complete && el.naturalWidth === 0) setI((x) => x + 1); }, [i]);
  if (i >= srcs.length) return <>{fallback ?? null}</>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} key={srcs[i]} src={srcs[i]} alt={alt} loading={priority ? "eager" : "lazy"} referrerPolicy="no-referrer" onError={() => setI((x) => x + 1)} className={className} />;
}
