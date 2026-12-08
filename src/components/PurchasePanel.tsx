"use client";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { AddToCartButton } from "./AddToCartButton";

export function PurchasePanel({ productId, stock, disabled, reason }: { productId: string; stock: number; disabled: boolean; reason?: string }) {
  const [qty, setQty] = useState(1);
  const max = Math.max(1, Math.min(stock, 100));
  return (
    <div>
      <div className="flex items-center gap-4">
        <div className="inline-flex items-center rounded-full border border-brand/30">
          <button onClick={() => setQty(Math.max(1, qty - 1))} disabled={disabled || qty <= 1} aria-label="Kurangi" className="grid h-11 w-11 place-items-center disabled:opacity-40"><Minus size={16} /></button>
          <span className="w-10 text-center font-bold" aria-live="polite">{qty}</span>
          <button onClick={() => setQty(Math.min(max, qty + 1))} disabled={disabled || qty >= max} aria-label="Tambah" className="grid h-11 w-11 place-items-center disabled:opacity-40"><Plus size={16} /></button>
        </div>
        <AddToCartButton productId={productId} qty={qty} disabled={disabled} full />
      </div>
      {reason && <p className="mt-3 text-sm font-semibold text-red-600">{reason}</p>}
    </div>
  );
}
