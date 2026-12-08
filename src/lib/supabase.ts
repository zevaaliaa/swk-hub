import { createClient } from "@supabase/supabase-js";

/** Rapikan URL dari salinan yang kurang pas (spasi, garis miring di akhir, atau akhiran /rest/v1). */
export const cleanUrl = (u?: string) => (u ?? "").trim().replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");

const url = cleanUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
const anon = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "").trim();

export const isSupabaseConfigured = /^https?:\/\//.test(url) && anon.length > 20;

/** Client publik (anon key). Dilindungi oleh Row Level Security. */
export const supabase = isSupabaseConfigured ? createClient(url, anon) : null;

export const integrations = {
  supabase: isSupabaseConfigured,
  // Peta selalu aktif: Mapbox bila token diisi, jika tidak OpenStreetMap (mode pengembangan).
  maps: true,
  mapbox: Boolean(process.env.NEXT_PUBLIC_MAPBOX_TOKEN),
  // Hanya akurat saat dibaca di server (kunci Midtrans & service role tidak ada di browser).
  payment: Boolean(process.env.MIDTRANS_SERVER_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY)
};
