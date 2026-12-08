"use client";
import { useState } from "react";
import { ProductImage } from "./ProductImage";

export function Gallery({ urls, alt }: { urls: string[]; alt: string }) {
  const [i, setI] = useState(0);
  return (
    <div>
      <div className="aspect-square overflow-hidden rounded-3xl bg-brand-soft"><ProductImage url={urls[i] ?? null} alt={alt} /></div>
      {urls.length > 1 && (
        <div className="mt-3 flex gap-2">
          {urls.map((u, k) => (
            <button key={u} onClick={() => setI(k)} aria-label={`Foto ${k + 1}`} aria-current={k === i} className={`h-16 w-16 overflow-hidden rounded-xl ring-2 ${k === i ? "ring-brand" : "ring-transparent"}`}><ProductImage url={u} alt="" /></button>
          ))}
        </div>
      )}
    </div>
  );
}
