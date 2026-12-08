import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { OrdersList } from "@/components/OrdersList";

export const metadata = { title: "Pesanan saya | SWK-hub" };

export default function OrdersPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="font-display text-3xl font-bold text-brand-deep">Pesanan saya</h1>
        <OrdersList />
      </main>
      <Footer />
    </>
  );
}
