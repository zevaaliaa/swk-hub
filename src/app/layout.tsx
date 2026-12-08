import type { Metadata } from "next";
import { Manrope, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

const display = Manrope({ subsets: ["latin"], variable: "--font-display", weight: ["600", "700", "800"] });
const body = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "SWK-hub | Pasar Lokal, Pelayanan Digital",
  description: "Belanja kebutuhan pasar dari pedagang lokal Surabaya dengan layanan antar ke rumah."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${display.variable} ${body.variable}`}>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
