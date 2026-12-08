/** Ilustrasi garis Tugu Pahlawan (vektor orisinal, bentuk disederhanakan: tiang beralur menyempit ke atas di atas alas bertingkat). */
export function TuguPahlawan({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 360" className={className} fill="none" role="img" aria-label="Ilustrasi Tugu Pahlawan Surabaya">
      <g stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M80 10 L86 40 L86 70 L74 70 L74 40 Z" fill="currentColor" fillOpacity=".12" />
        <path d="M74 70 L68 250 M86 70 L92 250" />
        <path d="M60 250 H100 L106 262 H54 Z" fill="currentColor" fillOpacity=".12" />
        <path d="M50 262 H110 V276 H50 Z M42 276 H118 V292 H42 Z M32 292 H128 V312 H32 Z M20 312 H140 V334 H20 Z" fill="currentColor" fillOpacity=".08" />
        {/* alur tiang */}
        <path d="M77 74 L73 250 M80 70 V250 M83 74 L87 250" strokeWidth="1.2" opacity=".6" />
        {/* tangga depan */}
        <path d="M66 334 V350 M94 334 V350 M60 342 H100" opacity=".6" />
        <path d="M6 350 H154" />
      </g>
    </svg>
  );
}
