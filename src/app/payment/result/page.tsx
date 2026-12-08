import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PaymentResult } from "@/components/PaymentResult";
import { isUuid } from "@/lib/types";

export const metadata = { title: "Status pembayaran | SWK-hub" };
export const dynamic = "force-dynamic";

export default function PaymentResultPage({ searchParams }: { searchParams: { order?: string } }) {
  const id = searchParams.order && isUuid(searchParams.order) ? searchParams.order : null;
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-12">
        {id ? <PaymentResult id={id} /> : <p className="py-16 text-center font-semibold">Pesanan tidak ditemukan.</p>}
      </main>
      <Footer />
    </>
  );
}
