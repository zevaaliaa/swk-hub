import { Navbar } from "@/components/Navbar";
import { TrackingClient } from "@/components/TrackingClient";
import { isUuid } from "@/lib/types";

export const metadata = { title: "Lacak pesanan | SWK-hub" };

export default function TrackPage({ params }: { params: { id: string } }) {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-6">
        {isUuid(params.id) ? <TrackingClient id={params.id} /> : <p className="py-16 text-center font-semibold">Pesanan tidak ditemukan.</p>}
      </main>
    </>
  );
}
