import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PromoContent } from "@/components/PromoContent";

export const metadata = { title: "Promo hari ini | SWK-hub", description: "Diskon bahan dapur segar dari pasar tradisional Surabaya." };
export const dynamic = "force-dynamic";

export default function PromoPage() {
  return (
    <>
      <Navbar />
      <PromoContent />
      <Footer />
    </>
  );
}
