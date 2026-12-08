/**
 * Ilustrasi vektor piring/keranjang bahan segar (tampak atas), dipakai sebagai gambar bawaan beranda.
 * Tidak butuh internet. Jika Anda menaruh foto sendiri di public/images (hero.jpg, tentang.jpg), foto itu dipakai lebih dulu.
 */
type V = "veg" | "chili";

const LEAVES = [
  [200, 70, 0, 1], [300, 110, 60, 1], [335, 200, 100, 1], [300, 295, 140, 1], [200, 335, 180, 1], [100, 295, 220, 1], [65, 200, 260, 1], [100, 110, 300, 1],
  [200, 120, 20, 0.8], [270, 160, 80, 0.8], [270, 250, 130, 0.8], [200, 280, 190, 0.8], [130, 250, 240, 0.8], [130, 160, 300, 0.8]
] as const;

function Leaf({ x, y, r, s, tone }: { x: number; y: number; r: number; s: number; tone: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M0 -34 C 22 -22 22 18 0 36 C -22 18 -22 -22 0 -34 Z" fill={tone} />
      <path d="M0 -28 L0 32" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="2" />
    </g>
  );
}

function Tomato({ x, y, r = 30 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#E5392F" />
      <circle r={r} fill="url(#tm)" />
      <ellipse cx={-r * 0.35} cy={-r * 0.4} rx={r * 0.22} ry={r * 0.13} fill="#fff" fillOpacity="0.45" transform="rotate(-30)" />
      <path d="M0 -4 L-9 -12 L-3 -2 L-12 2 L-2 3 L0 12 L3 3 L12 2 L3 -2 L9 -12 Z" fill="#2E9E5B" transform={`translate(0 ${-r * 0.55}) scale(0.9)`} />
    </g>
  );
}

function HalfTomato({ x, y, r = 30, rot = 0 }: { x: number; y: number; r?: number; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <circle r={r} fill="#D92D24" />
      <circle r={r - 5} fill="#F26B5B" />
      {[0, 72, 144, 216, 288].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <ellipse cx="0" cy={-r * 0.45} rx={r * 0.17} ry={r * 0.26} fill="#FFD6A5" />
          <ellipse cx="0" cy={-r * 0.45} rx={r * 0.07} ry={r * 0.14} fill="#F9B572" />
        </g>
      ))}
      <circle r={r * 0.13} fill="#FBE3C8" />
    </g>
  );
}

function Cucumber({ x, y, r = 22 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#3F9E4B" />
      <circle r={r - 3.5} fill="#DDF2C4" />
      <circle r={r - 9} fill="#BFE39B" />
      {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="0" cy={-(r - 12)} rx="1.8" ry="3" fill="#F4FBE6" transform={`rotate(${a})`} />)}
    </g>
  );
}

function Onion({ x, y, r = 24 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="none">
      <circle r={r} stroke="#A8438A" strokeWidth="5" />
      <circle r={r - 8} stroke="#E7B3D6" strokeWidth="4" />
      <circle r={r - 15} stroke="#A8438A" strokeWidth="3" />
    </g>
  );
}

function Carrot({ x, y, r = 20 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#F28C28" />
      <circle r={r - 6} fill="#F8B25C" />
      <circle r={r - 12} fill="#F28C28" fillOpacity="0.7" />
    </g>
  );
}

function Chili({ x, y, rot, len = 70 }: { x: number; y: number; rot: number; len?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} strokeLinecap="round" fill="none">
      <path d={`M0 0 C ${len * 0.5} -${len * 0.25} ${len * 0.9} ${len * 0.15} ${len} ${len * 0.5}`} stroke="#C81E1E" strokeWidth="15" />
      <path d={`M0 -3 C ${len * 0.5} -${len * 0.28} ${len * 0.9} ${len * 0.1} ${len * 0.98} ${len * 0.44}`} stroke="#EF4444" strokeWidth="5" strokeOpacity="0.7" />
      <path d="M-2 0 C -10 -6 -12 -14 -8 -20" stroke="#2E9E5B" strokeWidth="6" />
    </g>
  );
}

export function ProducePlate({ variant = "veg", className = "" }: { variant?: V; className?: string }) {
  const tone = (i: number) => ["#2E9E5B", "#1E7A45", "#4CBB7A", "#86E0B4"][i % 4];
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label="Piring berisi sayur, tomat, dan cabai segar" className={className}>
      <defs>
        <radialGradient id="tm" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#fff" stopOpacity="0.28" /><stop offset="0.6" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#7A0F0A" stopOpacity="0.35" /></radialGradient>
        <radialGradient id="dish" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stopColor="#1F7A48" /><stop offset="1" stopColor="#14532D" /></radialGradient>
        <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#0b2a17" floodOpacity="0.35" /></filter>
      </defs>
      <circle cx="200" cy="200" r="196" fill="#FFFFFF" />
      <circle cx="200" cy="200" r="186" fill="#F1F3EE" />
      <circle cx="200" cy="200" r="166" fill="url(#dish)" />
      <circle cx="200" cy="200" r="150" fill="none" stroke="#fff" strokeOpacity="0.08" strokeWidth="2" />
      {LEAVES.map(([x, y, r, s], i) => <Leaf key={i} x={x} y={y} r={r} s={s} tone={tone(i)} />)}
      <g filter="url(#sh)">
        {variant === "veg" ? (
          <>
            <Cucumber x={140} y={128} /><Cucumber x={172} y={152} r={20} />
            <Onion x={268} y={132} /><Onion x={300} y={176} r={20} />
            <Carrot x={118} y={252} /><Carrot x={150} y={282} r={17} />
            <Chili x={196} y={238} rot={-18} /><Chili x={214} y={262} rot={8} len={62} />
            <HalfTomato x={252} y={252} r={32} rot={15} />
            <Tomato x={200} y={176} r={32} />
            <Tomato x={286} y={226} r={26} />
            <Tomato x={102} y={186} r={24} />
          </>
        ) : (
          <>
            <Chili x={110} y={150} rot={20} len={92} /><Chili x={130} y={200} rot={5} len={96} /><Chili x={118} y={252} rot={-12} len={90} />
            <Chili x={226} y={140} rot={40} len={84} /><Chili x={250} y={196} rot={22} len={86} />
            <Onion x={200} y={198} r={30} /><Onion x={168} y={140} r={22} />
            <Tomato x={284} y={268} r={30} /><HalfTomato x={186} y={284} r={30} />
            <Cucumber x={296} y={120} r={20} /><Carrot x={92} y={290} r={18} />
          </>
        )}
      </g>
    </svg>
  );
}

/** Daun hias untuk pojok hero (seperti daun basil pada referensi). */
export function LeafSprig({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 120 140" aria-hidden="true" className={className} style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M60 138 C 56 100 60 60 70 6" stroke="#14532D" strokeWidth="3" fill="none" strokeLinecap="round" />
      {[[62, 30, 28, 0], [60, 56, 34, 1], [58, 84, 38, 0], [58, 110, 30, 1]].map(([y, , rr, side], i) => {
        const ry = y as number;
        const dir = side ? -1 : 1;
        return <path key={i} transform={`translate(62 ${ry}) scale(${dir} 1)`} d={`M0 0 C ${rr * 0.9} -${rr * 0.5} ${rr * 1.3} ${rr * 0.3} ${rr * 0.1} ${rr * 0.9} C ${rr * 0.1} ${rr * 0.5} 0 ${rr * 0.25} 0 0 Z`} fill={i % 2 ? "#22A06B" : "#14532D"} />;
      })}
    </svg>
  );
}
