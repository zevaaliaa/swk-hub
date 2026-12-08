import type { ProductRow } from "./types";
import catalog from "@/data/catalog.json";

const SLUGS = ["sayuran", "cabai-bumbu", "buah", "ayam", "daging-sapi", "ikan-seafood", "telur-susu", "beras-sembako", "makanan-tradisional", "rumah-tangga"];
type Item = (typeof catalog.products)[number];

/** Katalog CONTOH (120 produk bahan mentah, harga perkiraan pasar Surabaya) untuk pratinjau saat database belum terhubung/kosong. Tidak bisa dibeli. */
export const PREVIEW: ProductRow[] = catalog.products.map((o: Item) => {
  const s = catalog.stores[o.store];
  return {
    id: `demo-${o.n}`, name: o.name, description: o.descr, price: o.price, unit: o.unit, stock: o.stock,
    discount_percent: o.disc, rating_avg: o.rating, sold_count: o.sold, category_id: SLUGS.indexOf(o.cat) + 1,
    stores: { id: `demo-store-${o.store}`, name: s.name, market_name: s.market, is_open: true },
    product_images: [{ url: o.img, is_primary: true }]
  };
});
