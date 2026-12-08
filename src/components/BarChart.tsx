import { rupiah } from "@/lib/format";

export type Bar = { label: string; value: number; sub?: string };

/** Grafik batang SVG sederhana (tanpa dependensi). Nilai dalam rupiah. */
export function BarChart({ data, height = 180 }: { data: Bar[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 100 / Math.max(1, data.length);
  const empty = data.every((d) => d.value === 0);
  return (
    <figure>
      <svg viewBox={`0 0 100 ${height / 4}`} preserveAspectRatio="none" role="img" aria-label="Grafik nilai pesanan per hari" className="w-full" style={{ height }}>
        {data.map((d, i) => {
          const h = (d.value / max) * (height / 4 - 2);
          return (
            <g key={i}>
              <title>{`${d.label}: ${rupiah(d.value)}${d.sub ? ` (${d.sub})` : ""}`}</title>
              <rect x={i * w + w * 0.15} y={height / 4 - h} width={w * 0.7} height={Math.max(h, d.value > 0 ? 0.5 : 0)} rx={0.8} fill="#22A06B" />
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex text-[10px] text-brand-deep/60">
        {data.map((d, i) => <span key={i} className="flex-1 truncate text-center">{data.length > 14 && i % Math.ceil(data.length / 10) !== 0 ? "" : d.label}</span>)}
      </div>
      {empty && <figcaption className="mt-2 text-center text-xs text-brand-deep/60">Belum ada pesanan pada periode ini.</figcaption>}
    </figure>
  );
}
