import { ProductForm } from "@/components/ProductForm";
import { isUuid } from "@/lib/types";

export default function Page({ params }: { params: { id: string } }) {
  return isUuid(params.id) ? <ProductForm productId={params.id} /> : <p className="py-10 font-semibold">Produk tidak ditemukan.</p>;
}
