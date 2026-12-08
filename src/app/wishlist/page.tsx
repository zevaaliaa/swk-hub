import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { WishlistClient } from "@/components/WishlistClient";

export const metadata = { title: "Wishlist | SWK-hub" };

export default function WishlistPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10">
        <h1 className="font-display text-3xl font-extrabold text-brand-deep">Wishlist</h1>
        <p className="mt-1 text-sm text-brand-deep/60">Disimpan di perangkat ini.</p>
        <WishlistClient />
      </main>
      <Footer />
    </>
  );
}
