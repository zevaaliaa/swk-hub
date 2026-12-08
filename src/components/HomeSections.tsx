import { supabase } from "@/lib/supabase";
import { PRODUCT_SELECT, type ProductRow } from "@/lib/types";
import { PREVIEW } from "@/lib/preview";
import { FinalCta, PhoneShowcase, WhatIsSwk } from "./LandingSections";
import { FeaturedVeg } from "./FeaturedVeg";
import { PromoStrip } from "./PromoStrip";
import { AboutSurabaya } from "./AboutSurabaya";
import { LandingHero } from "./LandingHero";

/** Urutkan: bahan yang punya foto asli lebih dulu, lalu urut sesuai daftar prioritas. */
const VEG = [/tomat/i, /terong/i, /jagung/i, /kembang kol/i, /kentang/i, /bawang merah/i, /bawang bombay/i, /jahe/i];
const PHOTO = /tomat|terong|kentang|jagung|kembang kol|bawang merah|bawang bombay|jahe|pisang|jeruk|apel|mangga|semangka|melon|nanas|anggur|alpukat/i;

function Landing({ rows, notice }: { rows: ProductRow[]; notice?: string }) {
  const promoAll = rows.filter((p) => p.discount_percent > 0).sort((a, b) => b.discount_percent - a.discount_percent);
  const promo = [...promoAll.filter((p) => PHOTO.test(p.name)), ...promoAll.filter((p) => !PHOTO.test(p.name))].slice(0, 6);
  const pick = (re: RegExp) => rows.find((p) => re.test(p.name));
  const veg = VEG.map(pick).filter(Boolean) as ProductRow[];
  const featured = veg.length >= 3 ? veg : [...veg, ...rows.filter((p) => !veg.includes(p))].slice(0, 6);
  const phone = [pick(/tomat/i), pick(/terong/i), pick(/jagung/i)].filter(Boolean) as ProductRow[];
  return (
    <>
      <LandingHero />
      {notice && <div className="mx-auto max-w-7xl px-4"><p className="rounded-xl border border-promo/40 bg-amber-50 px-4 py-3 text-xs text-brand-deep/80"><b>Contoh tampilan.</b> {notice} Produk di bawah hanya pratinjau (harga perkiraan pasar Surabaya) dan tidak bisa dibeli.</p></div>}
      <FeaturedVeg items={featured} />
      <WhatIsSwk />
      <PromoStrip rows={promo} />
      <PhoneShowcase items={phone.length ? phone : rows.slice(0, 3)} />
      <AboutSurabaya />
      <FinalCta />
    </>
  );
}

export async function HomeSections() {
  if (!supabase) return <Landing rows={PREVIEW} notice="Database belum terhubung. Buka /setup untuk panduan 3 langkah." />;
  const { data } = await supabase.from("products").select(PRODUCT_SELECT).eq("is_active", true).gt("stock", 0).order("sold_count", { ascending: false }).limit(150).returns<ProductRow[]>();
  if (!data || data.length === 0) return <Landing rows={PREVIEW} notice="Database terhubung, tetapi belum ada produk aktif dari toko terverifikasi. Jalankan supabase/02-produk-contoh.sql untuk mengisi 120 produk contoh." />;
  return <Landing rows={data} />;
}
