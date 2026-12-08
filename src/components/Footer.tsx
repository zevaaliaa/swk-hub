import Link from "next/link";
import { Clock, Facebook, Instagram, Mail, MapPin, Phone, Youtube } from "lucide-react";
import { Logo, SurabayaEmblem } from "./Logo";

const cols = [
  { title: "SWK-hub", links: [["Tentang SWK-hub", "/tentang"], ["Cara Belanja", "/#bantuan"], ["Cara Menjadi Penjual", "/seller/register"], ["Cara Menjadi Driver", "/driver/register"]] },
  { title: "Bantuan", links: [["Pusat Bantuan", "/#bantuan"], ["FAQ", "/#bantuan"], ["Kebijakan Privasi", "/#bantuan"], ["Syarat dan Ketentuan", "/#bantuan"], ["Pengembalian Dana", "/#bantuan"]] }
] as const;

export function Footer() {
  return (
    <footer id="bantuan" className="border-t border-black/[0.06] bg-[#F6F8F4] text-brand-deep">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-brand-deep/65">Marketplace kebutuhan pasar dari pedagang lokal Surabaya, diantar langsung ke rumah.</p>
          <div className="mt-6 flex items-center gap-3">
            <SurabayaEmblem height={44} />
            <p className="text-[10px] font-bold uppercase leading-tight tracking-[0.18em] text-brand-deep/55">Proudly serving<br />Surabaya</p>
          </div>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h3 className="text-sm font-extrabold">{c.title}</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-brand-deep/65">
              {c.links.map(([l, h]) => <li key={l}><Link href={h} className="transition hover:text-brand-dark">{l}</Link></li>)}
            </ul>
          </div>
        ))}
        <div>
          <h3 className="text-sm font-extrabold">Kontak &amp; Layanan</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-brand-deep/65">
            <li className="flex items-start gap-2"><MapPin size={15} className="mt-0.5 shrink-0 text-brand" />Area layanan: Kota Surabaya, Jawa Timur</li>
            <li className="flex items-start gap-2"><Clock size={15} className="mt-0.5 shrink-0 text-brand" />Setiap hari, 07.00 - 21.00 WIB</li>
            {/* Ganti dengan kontak resmi SWK-hub */}
            <li className="flex items-start gap-2"><Phone size={15} className="mt-0.5 shrink-0 text-brand" />Nomor layanan: isi di Footer.tsx</li>
            <li className="flex items-start gap-2"><Mail size={15} className="mt-0.5 shrink-0 text-brand" />Email: isi di Footer.tsx</li>
          </ul>
          <div className="mt-5 flex gap-2">
            {[[Instagram, "Instagram"], [Facebook, "Facebook"], [Youtube, "YouTube"]].map(([Icon, n]) => {
              const I = Icon as typeof Instagram;
              return <a key={n as string} href="#" aria-label={n as string} className="grid h-9 w-9 place-items-center rounded-full border border-black/10 bg-white transition hover:border-brand hover:text-brand-dark"><I size={16} /></a>;
            })}
          </div>
        </div>
      </div>
      <div className="border-t border-black/[0.06] py-5 text-center text-xs text-brand-deep/55">&copy; 2026 SWK-hub. Pasar Lokal, Pelayanan Digital.</div>
    </footer>
  );
}
