import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SellerGate } from "@/lib/seller";

export const metadata = { title: "Dashboard Seller | SWK-hub" };

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main><SellerGate>{children}</SellerGate></main>
      <Footer />
    </>
  );
}
