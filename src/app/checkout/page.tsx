import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CheckoutClient } from "@/components/CheckoutClient";
import { isUuid } from "@/lib/types";

export const metadata = { title: "Checkout | SWK-hub" };

export default function CheckoutPage({ searchParams }: { searchParams: { store?: string } }) {
  const store = searchParams.store && isUuid(searchParams.store) ? searchParams.store : null;
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="font-display text-3xl font-extrabold text-brand-deep">Checkout</h1>
        <CheckoutClient storeId={store} />
      </main>
      <Footer />
    </>
  );
}
