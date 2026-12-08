"use client";
import { useEffect, useState } from "react";

/** Hitung mundur sampai 23:59:59 hari ini (waktu perangkat). */
export function Countdown() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => { const n = new Date(); const end = new Date(n); end.setHours(23, 59, 59, 999); setLeft(Math.max(0, end.getTime() - n.getTime())); };
    tick(); const t = setInterval(tick, 1000); return () => clearInterval(t);
  }, []);
  const s = left === null ? [0, 0, 0] : [Math.floor(left / 3600000), Math.floor((left % 3600000) / 60000), Math.floor((left % 60000) / 1000)];
  return (
    <div className="flex items-center gap-1.5" role="timer" aria-label="Sisa waktu promo hari ini">
      {s.map((v, idx) => (
        <span key={idx} className="flex items-center gap-1.5">
          <span className="grid h-7 min-w-7 place-items-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold tabular-nums text-white">{String(v).padStart(2, "0")}</span>
          {idx < 2 && <span className="text-xs font-bold text-red-500">:</span>}
        </span>
      ))}
    </div>
  );
}
