export type ProductRow = {
  id: string; name: string; description: string | null; price: number; unit: string; stock: number;
  discount_percent: number; rating_avg: number; sold_count: number; category_id: number;
  stores: { id: string; name: string; market_name: string | null; is_open: boolean } | null;
  product_images: { url: string; is_primary: boolean }[];
};

export const PRODUCT_SELECT =
  "id,name,description,price,unit,stock,discount_percent,rating_avg,sold_count,category_id,stores(id,name,market_name,is_open),product_images(url,is_primary)";

/** Harga setelah diskon (hanya untuk tampilan; total resmi dihitung server saat checkout). */
export const finalPrice = (p: { price: number; discount_percent: number }) =>
  Math.round((p.price * (100 - p.discount_percent)) / 100);

export const primaryImage = (imgs: { url: string; is_primary: boolean }[]) =>
  (imgs.find((i) => i.is_primary) ?? imgs[0])?.url ?? null;

/** Escape karakter khusus pola ilike agar input pengguna tidak jadi wildcard. */
export const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => "\\" + c);

export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

/** Cegah open-redirect: hanya path internal. */
export const safeNext = (n: string | null | undefined) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/");
